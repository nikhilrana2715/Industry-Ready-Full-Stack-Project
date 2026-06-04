const express = require('express');
const { body, param } = require('express-validator');

const {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');

const { authenticate, authorize } = require('../middleware/auth');
const { validateRequest } = require('../../../../packages/shared');

const router = express.Router();

// --------------- Validation Rules ---------------

const createCategoryValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Category name is required')
    .isLength({ max: 100 })
    .withMessage('Category name cannot exceed 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('image')
    .optional()
    .isURL()
    .withMessage('Image must be a valid URL'),
  body('parentCategory')
    .optional()
    .isMongoId()
    .withMessage('Invalid parent category ID'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
];

const updateCategoryValidation = [
  param('id')
    .isMongoId()
    .withMessage('Invalid category ID'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Category name cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Category name cannot exceed 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('image')
    .optional()
    .isURL()
    .withMessage('Image must be a valid URL'),
  body('parentCategory')
    .optional()
    .isMongoId()
    .withMessage('Invalid parent category ID'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
];

const idParamValidation = [
  param('id')
    .isMongoId()
    .withMessage('Invalid category ID'),
];

// --------------- Public Routes ---------------

// GET /api/categories - List all categories
router.get('/', getAllCategories);

// GET /api/categories/:id - Get a single category
router.get(
  '/:id',
  idParamValidation,
  validateRequest,
  getCategoryById
);

// --------------- Admin Routes ---------------

// POST /api/categories - Create a category (admin only)
router.post(
  '/',
  authenticate,
  authorize('admin'),
  createCategoryValidation,
  validateRequest,
  createCategory
);

// PUT /api/categories/:id - Update a category (admin only)
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  updateCategoryValidation,
  validateRequest,
  updateCategory
);

// DELETE /api/categories/:id - Delete a category (admin only)
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  idParamValidation,
  validateRequest,
  deleteCategory
);

module.exports = router;
