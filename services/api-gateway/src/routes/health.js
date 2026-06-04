const express = require('express');
const axios = require('axios');
const { logger } = require('../../../../packages/shared');

const router = express.Router();

/**
 * Service registry with display names and health check URLs
 */
const services = [
  {
    name: 'auth-service',
    url: () => `${process.env.AUTH_SERVICE_URL || 'http://localhost:3001'}/health`,
  },
  {
    name: 'product-service',
    url: () => `${process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002'}/health`,
  },
  {
    name: 'order-service',
    url: () => `${process.env.ORDER_SERVICE_URL || 'http://localhost:3003'}/health`,
  },
  {
    name: 'payment-service',
    url: () => `${process.env.PAYMENT_SERVICE_URL || 'http://localhost:3004'}/health`,
  },
  {
    name: 'notification-service',
    url: () => `${process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3005'}/health`,
  },
];

/**
 * Check health of a single downstream service
 * @param {object} service - { name, url }
 * @returns {Promise<object>} Health check result
 */
const checkServiceHealth = async (service) => {
  try {
    const response = await axios.get(service.url(), { timeout: 5000 });
    return {
      name: service.name,
      status: 'healthy',
      responseTime: response.headers['x-response-time'] || null,
      details: response.data,
    };
  } catch (error) {
    logger.warn(`Health check failed for ${service.name}`, {
      error: error.message,
      url: service.url(),
    });
    return {
      name: service.name,
      status: 'unhealthy',
      error: error.code === 'ECONNREFUSED'
        ? 'Service is not reachable'
        : error.message,
    };
  }
};

/**
 * @route   GET /health
 * @desc    Aggregated health check - pings all downstream services
 * @access  Public
 */
router.get('/', async (_req, res) => {
  const startTime = Date.now();

  // Check all services in parallel
  const results = await Promise.all(services.map(checkServiceHealth));

  const allHealthy = results.every((r) => r.status === 'healthy');
  const healthyCount = results.filter((r) => r.status === 'healthy').length;
  const totalCount = results.length;

  const healthReport = {
    success: true,
    service: 'api-gateway',
    status: allHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    responseTime: `${Date.now() - startTime}ms`,
    summary: `${healthyCount}/${totalCount} services healthy`,
    services: results,
  };

  const statusCode = allHealthy ? 200 : 503;
  res.status(statusCode).json(healthReport);
});

module.exports = router;
