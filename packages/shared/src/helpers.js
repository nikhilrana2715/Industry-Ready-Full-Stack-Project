const { validationResult } = require('express-validator');
const { ValidationError } = require('./errors');

/**
 * Wraps async route handlers to catch errors and pass to error middleware
 * @param {Function} fn - Async route handler
 * @returns {Function} Express middleware
 */
const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};

/**
 * Creates a standardized API response
 * @param {boolean} success - Whether the request was successful
 * @param {string} message - Response message
 * @param {*} data - Response data
 * @param {object} meta - Additional metadata (pagination, etc.)
 * @returns {object} Formatted response
 */
const createResponse = (success, message, data = null, meta = null) => {
  const response = { success, message };
  if (data !== null) response.data = data;
  if (meta !== null) response.meta = meta;
  return response;
};

/**
 * Middleware to validate request using express-validator rules
 * Use after validation rules in route definition
 * @param {Request} req
 * @param {Response} res
 * @param {Function} next
 */
const validateRequest = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((err) => err.msg).join(', ');
    throw new ValidationError(errorMessages);
  }
  next();
};

/**
 * Global error handling middleware
 * @param {Error} err
 * @param {Request} req
 * @param {Response} res
 * @param {Function} _next
 */
const errorHandler = (err, req, res, _next) => {
  const { logger } = require('./logger');

  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Log the error
  if (err.statusCode >= 500) {
    logger.error(`${err.message}`, {
      stack: err.stack,
      url: req.originalUrl,
      method: req.method,
      correlationId: req.correlationId,
    });
  } else {
    logger.warn(`${err.message}`, {
      url: req.originalUrl,
      method: req.method,
      statusCode: err.statusCode,
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError' && err.errors) {
    err.statusCode = 400;
    err.message = Object.values(err.errors).map((e) => e.message).join(', ');
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    err.statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    err.message = `Duplicate value for ${field}. Please use another value.`;
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    err.statusCode = 400;
    err.message = `Invalid ${err.path}: ${err.value}`;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    err.statusCode = 401;
    err.message = 'Invalid token. Please log in again.';
  }

  if (err.name === 'TokenExpiredError') {
    err.statusCode = 401;
    err.message = 'Token has expired. Please log in again.';
  }

  const response = {
    success: false,
    status: err.status,
    message: err.message,
  };

  // Include stack trace in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(err.statusCode).json(response);
};

module.exports = {
  catchAsync,
  createResponse,
  validateRequest,
  errorHandler,
};
