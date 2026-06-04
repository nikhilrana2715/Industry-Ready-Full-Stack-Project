const express = require('express');
const { body, param } = require('express-validator');

const {
  getProductReviews,
  addReview,
  updateReview,
  deleteReview,
} = require('../controllers/reviewController');

const { authenticate } = require('../middleware/auth');
const { validateRequest } = require('../../../../packages/shared');

const router = express.Router();

// --------------- Validation Rules ---------------

const productIdParamValidation = [
  param('productId')
    .isMongoId()
    .withMessage('Invalid product ID'),
];

const reviewIdParamValidation = [
  param('id')
    .isMongoId()
    .withMessage('Invalid review ID'),
];

const addReviewValidation = [
  param('productId')
    .isMongoId()
    .withMessage('Invalid product ID'),
  body('rating')
    .notEmpty()
    .withMessage('Rating is required')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('title')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Review title cannot exceed 200 characters'),
  body('comment')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Review comment cannot exceed 2000 characters'),
];

const updateReviewValidation = [
  param('id')
    .isMongoId()
    .withMessage('Invalid review ID'),
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('title')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Review title cannot exceed 200 characters'),
  body('comment')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Review comment cannot exceed 2000 characters'),
];

// --------------- Public Routes ---------------

// GET /api/reviews/product/:productId - Get reviews for a product
router.get(
  '/product/:productId',
  productIdParamValidation,
  validateRequest,
  getProductReviews
);

// --------------- Authenticated Routes ---------------

// POST /api/reviews/product/:productId - Add a review
router.post(
  '/product/:productId',
  authenticate,
  addReviewValidation,
  validateRequest,
  addReview
);

// PUT /api/reviews/:id - Update own review
router.put(
  '/:id',
  authenticate,
  updateReviewValidation,
  validateRequest,
  updateReview
);

// DELETE /api/reviews/:id - Delete own review or admin
router.delete(
  '/:id',
  authenticate,
  reviewIdParamValidation,
  validateRequest,
  deleteReview
);

module.exports = router;
