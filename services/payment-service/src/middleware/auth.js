const jwt = require('jsonwebtoken');
const { AppError, AuthenticationError, AuthorizationError } = require('../../../../packages/shared');

/**
 * Middleware to authenticate requests using JWT
 * Extracts user info from token and attaches to req.user
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const authenticate = (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Access denied. No token provided.');
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      throw new AuthenticationError('Access denied. No token provided.');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    if (error.name === 'JsonWebTokenError') {
      return next(new AuthenticationError('Invalid token. Please log in again.'));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new AuthenticationError('Token has expired. Please log in again.'));
    }
    next(new AuthenticationError('Authentication failed.'));
  }
};

/**
 * Middleware to authorize requests based on user roles
 * @param  {...string} roles - Allowed roles
 * @returns {Function} Express middleware
 */
const authorize = (...roles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AuthenticationError('Authentication required.'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new AuthorizationError('You do not have permission to perform this action')
      );
    }

    next();
  };
};

module.exports = { authenticate, authorize };
