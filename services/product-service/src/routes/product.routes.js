const express = require('express');
const { body, param } = require('express-validator');

const {
  getAllProducts,
  getProductById,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  getFeaturedProducts,
  getProductsByCategory,
} = require('../controllers/productController');

const { authenticate, authorize } = require('../middleware/auth');
const { validateRequest } = require('../../../../packages/shared');

const router = express.Router();

// --------------- Validation Rules ---------------

const createProductValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Product name is required')
    .isLength({ max: 200 })
    .withMessage('Product name cannot exceed 200 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Product description is required')
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),
  body('shortDescription')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Short description cannot exceed 500 characters'),
  body('price')
    .notEmpty()
    .withMessage('Price is required')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('compareAtPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Compare-at price must be a positive number'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required'),
  body('subcategory')
    .optional()
    .trim(),
  body('brand')
    .optional()
    .trim(),
  body('images')
    .optional()
    .isArray()
    .withMessage('Images must be an array'),
  body('images.*.url')
    .optional()
    .isURL()
    .withMessage('Each image must have a valid URL'),
  body('stock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Stock must be a non-negative integer'),
  body('lowStockThreshold')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Low stock threshold must be a non-negative integer'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('status')
    .optional()
    .isIn(['draft', 'active', 'archived'])
    .withMessage('Status must be draft, active, or archived'),
];

const updateProductValidation = [
  param('id')
    .isMongoId()
    .withMessage('Invalid product ID'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Product name cannot be empty')
    .isLength({ max: 200 })
    .withMessage('Product name cannot exceed 200 characters'),
  body('description')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Description cannot be empty')
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('compareAtPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Compare-at price must be a positive number'),
  body('category')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Category cannot be empty'),
  body('stock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Stock must be a non-negative integer'),
  body('status')
    .optional()
    .isIn(['draft', 'active', 'archived'])
    .withMessage('Status must be draft, active, or archived'),
];

const idParamValidation = [
  param('id')
    .isMongoId()
    .withMessage('Invalid product ID'),
];

const slugParamValidation = [
  param('slug')
    .trim()
    .notEmpty()
    .withMessage('Slug is required'),
];

const categoryIdParamValidation = [
  param('categoryId')
    .trim()
    .notEmpty()
    .withMessage('Category ID is required'),
];

// --------------- Public Routes ---------------

// GET /api/products - List all products with search/filter/sort/pagination
router.get('/', getAllProducts);

// GET /api/products/featured - Featured (top-rated) products
router.get('/featured', getFeaturedProducts);

// GET /api/products/category/:categoryId - Products by category
router.get(
  '/category/:categoryId',
  categoryIdParamValidation,
  validateRequest,
  getProductsByCategory
);

// GET /api/products/slug/:slug - Get product by slug
router.get(
  '/slug/:slug',
  slugParamValidation,
  validateRequest,
  getProductBySlug
);

// GET /api/products/:id - Get product by ID
router.get(
  '/:id',
  idParamValidation,
  validateRequest,
  getProductById
);

// --------------- Protected Routes ---------------

// POST /api/products - Create a product (seller or admin)
router.post(
  '/',
  authenticate,
  authorize('seller', 'admin'),
  createProductValidation,
  validateRequest,
  createProduct
);

// PUT /api/products/:id - Update a product (seller owns or admin)
router.put(
  '/:id',
  authenticate,
  authorize('seller', 'admin'),
  updateProductValidation,
  validateRequest,
  updateProduct
);

// DELETE /api/products/:id - Delete/archive a product (seller owns or admin)
router.delete(
  '/:id',
  authenticate,
  authorize('seller', 'admin'),
  idParamValidation,
  validateRequest,
  deleteProduct
);

module.exports = router;
