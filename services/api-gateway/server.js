require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { logger } = require('../../packages/shared');
const { correlationId } = require('./src/middleware/correlationId');
const { helmetConfig, corsConfig, globalLimiter, authLimiter } = require('./src/middleware/security');
const healthRouter = require('./src/routes/health');

const app = express();
const PORT = process.env.PORT || 3000;

// ──────────────────────────────────────────────
// Service URLs
// ──────────────────────────────────────────────
const SERVICE_URLS = {
  AUTH: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
  PRODUCT: process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002',
  ORDER: process.env.ORDER_SERVICE_URL || 'http://localhost:3003',
  PAYMENT: process.env.PAYMENT_SERVICE_URL || 'http://localhost:3004',
  NOTIFICATION: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3005',
};

// ──────────────────────────────────────────────
// Global Middleware
// ──────────────────────────────────────────────

// Security headers
app.use(helmetConfig);

// CORS
app.use(corsConfig());

// Correlation ID (before logging so it appears in logs)
app.use(correlationId);

// Body parsing with size limit (only for non-proxied routes)
app.use(express.json({ limit: '10kb' }));

// HTTP request logging
const morganFormat = process.env.NODE_ENV === 'production' ? 'combined' : 'dev';
app.use(morgan(morganFormat, {
  stream: { write: (message) => logger.info(message.trim()) },
}));

// Global rate limiting
app.use(globalLimiter);

// ──────────────────────────────────────────────
// Proxy Configuration Helper
// ──────────────────────────────────────────────

/**
 * Create a proxy middleware for a downstream service
 * @param {string} target - Target service URL
 * @param {string} serviceName - Human-readable service name for logging
 * @returns {Function} http-proxy-middleware instance
 */
const createProxy = (target, serviceName) => {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    timeout: 30000,
    proxyTimeout: 30000,
    // Forward correlation ID and other headers
    onProxyReq: (proxyReq, req) => {
      // Forward correlation ID
      if (req.correlationId) {
        proxyReq.setHeader('X-Correlation-ID', req.correlationId);
      }

      // If body was already parsed by express.json(), re-stream it
      if (req.body && Object.keys(req.body).length > 0 && !req.readable) {
        const bodyData = JSON.stringify(req.body);
        proxyReq.setHeader('Content-Type', 'application/json');
        proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
        proxyReq.write(bodyData);
      }
    },
    onProxyRes: (proxyRes, req) => {
      // Add correlation ID to proxied response
      if (req.correlationId) {
        proxyRes.headers['x-correlation-id'] = req.correlationId;
      }
      logger.info(`Proxied ${req.method} ${req.originalUrl} → ${serviceName}`, {
        statusCode: proxyRes.statusCode,
        correlationId: req.correlationId,
      });
    },
    onError: (err, req, res) => {
      logger.error(`Proxy error for ${serviceName}`, {
        error: err.message,
        url: req.originalUrl,
        correlationId: req.correlationId,
      });

      if (!res.headersSent) {
        res.status(502).json({
          success: false,
          message: `Service Unavailable: ${serviceName} is currently unreachable.`,
          correlationId: req.correlationId,
        });
      }
    },
  });
};

// ──────────────────────────────────────────────
// Health Check (gateway's own)
// ──────────────────────────────────────────────
app.use('/health', healthRouter);

// ──────────────────────────────────────────────
// Proxy Routes
// ──────────────────────────────────────────────

// Auth Service routes (stricter rate limiting)
app.use('/api/auth', authLimiter, createProxy(SERVICE_URLS.AUTH, 'auth-service'));
app.use('/api/users', createProxy(SERVICE_URLS.AUTH, 'auth-service'));

// Product Service routes
app.use('/api/products', createProxy(SERVICE_URLS.PRODUCT, 'product-service'));
app.use('/api/categories', createProxy(SERVICE_URLS.PRODUCT, 'product-service'));
app.use('/api/reviews', createProxy(SERVICE_URLS.PRODUCT, 'product-service'));

// Order Service routes
app.use('/api/orders', createProxy(SERVICE_URLS.ORDER, 'order-service'));

// Payment Service routes
app.use('/api/payments', createProxy(SERVICE_URLS.PAYMENT, 'payment-service'));

// Notification Service routes
app.use('/api/notifications', createProxy(SERVICE_URLS.NOTIFICATION, 'notification-service'));

// ──────────────────────────────────────────────
// 404 & Error Handling
// ──────────────────────────────────────────────

// Catch-all 404 for unmatched routes
app.all('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found on the gateway`,
    correlationId: req.correlationId,
  });
});

// Global error handler
app.use((err, req, res, _next) => {
  logger.error('Gateway error', {
    error: err.message,
    stack: err.stack,
    url: req.originalUrl,
    correlationId: req.correlationId,
  });

  // CORS origin rejection
  if (err.message && err.message.includes('not allowed by CORS')) {
    return res.status(403).json({
      success: false,
      message: 'CORS: Origin not allowed',
      correlationId: req.correlationId,
    });
  }

  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Gateway Error',
    correlationId: req.correlationId,
  });
});

// ──────────────────────────────────────────────
// Server Startup
// ──────────────────────────────────────────────

const startServer = () => {
  const server = app.listen(PORT, () => {
    logger.info(`API Gateway running on port ${PORT}`, {
      port: PORT,
      environment: process.env.NODE_ENV || 'development',
      services: SERVICE_URLS,
    });
  });

  // Graceful shutdown
  const gracefulShutdown = (signal) => {
    logger.info(`${signal} received. Shutting down API Gateway...`);
    server.close(() => {
      logger.info('API Gateway shut down gracefully');
      process.exit(0);
    });

    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  process.on('unhandledRejection', (err) => {
    logger.error('Unhandled Rejection in Gateway', { error: err.message, stack: err.stack });
    gracefulShutdown('UNHANDLED_REJECTION');
  });

  return server;
};

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
