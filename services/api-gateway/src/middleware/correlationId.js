const crypto = require('crypto');
const { logger } = require('../../../../packages/shared');

/**
 * Correlation ID Middleware
 * Generates a unique correlation ID for each request, or forwards
 * the one provided by an upstream proxy. Attaches it to both the
 * request object and the response header for distributed tracing.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const correlationId = (req, res, next) => {
  // Use existing correlation ID from upstream or generate a new one
  const id = req.headers['x-correlation-id'] || crypto.randomUUID();

  // Attach to request for downstream usage
  req.correlationId = id;

  // Set response header so the client can reference it
  res.setHeader('X-Correlation-ID', id);

  // Add to logger context
  logger.defaultMeta = {
    ...logger.defaultMeta,
    correlationId: id,
  };

  next();
};

module.exports = { correlationId };
