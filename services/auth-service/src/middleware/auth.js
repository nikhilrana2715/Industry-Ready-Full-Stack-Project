/**
 * Authentication & Authorization Middleware
 *
 * - authenticate: Extracts and verifies the JWT from the Authorization header,
 *   then attaches the full user document to req.user.
 * - authorize: Higher-order middleware that restricts access to specific roles.
 */
const { AuthenticationError, AuthorizationError, catchAsync } = require('../../../../packages/shared');
const { verifyAccessToken } = require('../utils/jwt');
const User = require('../models/User');

/**
 * Middleware: verify JWT bearer token and attach user to request
 */
const authenticate = catchAsync(async (req, _res, next) => {
  // 1) Extract token from Authorization header
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new AuthenticationError('You are not logged in. Please provide a valid token.');
  }

  // 2) Verify the token
  const decoded = verifyAccessToken(token);

  // 3) Check if user still exists and is active
  const user = await User.findById(decoded.id);

  if (!user) {
    throw new AuthenticationError('The user belonging to this token no longer exists.');
  }

  if (!user.isActive) {
    throw new AuthenticationError('Your account has been deactivated. Please contact support.');
  }

  // 4) Attach user to request
  req.user = user;
  next();
});

/**
 * Middleware factory: restrict route to specified roles
 * @param  {...string} roles - Allowed roles (e.g. 'admin', 'seller')
 * @returns {Function} Express middleware
 */
const authorize = (...roles) => {
  return (req, _res, next) => {
    if (!req.user) {
      throw new AuthenticationError('You must be logged in to access this resource.');
    }

    if (!roles.includes(req.user.role)) {
      throw new AuthorizationError('You do not have permission to perform this action.');
    }

    next();
  };
};

module.exports = { authenticate, authorize };
