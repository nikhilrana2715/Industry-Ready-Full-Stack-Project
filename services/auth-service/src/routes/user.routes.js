/**
 * User Routes - Profile & Admin User Management
 *
 * All routes require authentication.
 * Admin-only routes additionally require the 'admin' role.
 *
 * GET    /profile           – Get current user profile
 * PUT    /profile           – Update current user profile
 * PUT    /change-password   – Change current user password
 * GET    /                  – List all users (admin)
 * GET    /:id               – Get user by ID (admin)
 * DELETE /:id               – Soft-delete user (admin)
 */
const { Router } = require('express');
const { body, param } = require('express-validator');
const { validateRequest, ROLES } = require('../../../../packages/shared');
const { authenticate, authorize } = require('../middleware/auth');
const userController = require('../controllers/userController');

const router = Router();

// All routes in this file require authentication
router.use(authenticate);

// --------------- Validation Rules ---------------

const updateProfileValidation = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('First name must be between 2 and 50 characters'),
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('Last name must be between 2 and 50 characters'),
  body('phone')
    .optional()
    .trim()
    .isMobilePhone('any').withMessage('Please provide a valid phone number'),
  body('avatar')
    .optional()
    .trim()
    .isURL().withMessage('Avatar must be a valid URL'),
];

const changePasswordValidation = [
  body('currentPassword')
    .notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
    .matches(/\d/).withMessage('New password must contain at least one number')
    .matches(/[a-zA-Z]/).withMessage('New password must contain at least one letter'),
];

const mongoIdValidation = [
  param('id')
    .isMongoId().withMessage('Invalid user ID format'),
];

// --------------- Profile Routes (authenticated users) ---------------

router.get('/profile', userController.getProfile);
router.put('/profile', updateProfileValidation, validateRequest, userController.updateProfile);
router.put('/change-password', changePasswordValidation, validateRequest, userController.updatePassword);

// --------------- Admin Routes ---------------

router.get(
  '/',
  authorize(ROLES.ADMIN),
  userController.getAllUsers
);

router.get(
  '/:id',
  authorize(ROLES.ADMIN),
  mongoIdValidation,
  validateRequest,
  userController.getUserById
);

router.delete(
  '/:id',
  authorize(ROLES.ADMIN),
  mongoIdValidation,
  validateRequest,
  userController.deleteUser
);

module.exports = router;
