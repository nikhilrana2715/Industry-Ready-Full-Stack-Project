const jwt = require('jsonwebtoken');
const {
  AuthenticationError,
  AuthorizationError,
} = require('../../../../packages/shared');

/**
 * Authentication middleware
 * Verifies JWT token from Authorization header and attaches user to request
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const authenticate = (req, _res, next) => {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Access denied. No token provided.');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new AuthenticationError('Access denied. Invalid token format.');
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user info to request
    req.user = {
      id: decoded.id || decoded.userId,
      email: decoded.email,
      role: decoded.role,
      name: decoded.name,
    };

    next();
  } catch (err) {
    if (err instanceof AuthenticationError) {
      return next(err);
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new AuthenticationError('Invalid token. Please log in again.'));
    }
    if (err.name === 'TokenExpiredError') {
      return next(new AuthenticationError('Token has expired. Please log in again.'));
    }
    next(err);
  }
};

/**
 * Authorization middleware factory
 * Restricts access to users with specified roles
 *
 * @param {...string} roles - Allowed roles (e.g., 'admin', 'seller')
 * @returns {import('express').RequestHandler}
 */
const authorize = (...roles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AuthenticationError('Authentication required.'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new AuthorizationError(
          `Role '${req.user.role}' is not authorized to access this resource`
        )
      );
    }

    next();
  };
};

module.exports = { authenticate, authorize };
