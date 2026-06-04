const { logger, createChildLogger } = require('./src/logger');
const {
  AppError,
  NotFoundError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  RateLimitError,
} = require('./src/errors');
const {
  catchAsync,
  createResponse,
  validateRequest,
  errorHandler,
} = require('./src/helpers');
const {
  ROLES,
  ORDER_STATUS,
  PAYMENT_STATUS,
  NOTIFICATION_TYPES,
  EVENT_TYPES,
  PRODUCT_STATUS,
  PAGINATION,
} = require('./src/constants');

module.exports = {
  // Logger
  logger,
  createChildLogger,
  // Errors
  AppError,
  NotFoundError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  RateLimitError,
  // Helpers
  catchAsync,
  createResponse,
  validateRequest,
  errorHandler,
  // Constants
  ROLES,
  ORDER_STATUS,
  PAYMENT_STATUS,
  NOTIFICATION_TYPES,
  EVENT_TYPES,
  PRODUCT_STATUS,
  PAGINATION,
};
