const { Router } = require('express');
const { body, param, query } = require('express-validator');
const { validateRequest, ROLES, ORDER_STATUS } = require('../../../../packages/shared');
const { authenticate, authorize } = require('../middleware/auth');
const {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
  getAllOrders,
} = require('../controllers/orderController');

const router = Router();

// ─── Validation Rules ────────────────────────────────────────────────────────
const createOrderValidation = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Items must be a non-empty array'),
  body('items.*.productId')
    .notEmpty()
    .withMessage('Each item must have a productId'),
  body('items.*.name')
    .notEmpty()
    .trim()
    .withMessage('Each item must have a name'),
  body('items.*.price')
    .isFloat({ min: 0 })
    .withMessage('Each item price must be a non-negative number'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Each item quantity must be at least 1'),
  body('shippingAddress.street')
    .notEmpty()
    .trim()
    .withMessage('Street is required'),
  body('shippingAddress.city')
    .notEmpty()
    .trim()
    .withMessage('City is required'),
  body('shippingAddress.state')
    .notEmpty()
    .trim()
    .withMessage('State is required'),
  body('shippingAddress.zipCode')
    .notEmpty()
    .trim()
    .withMessage('Zip code is required'),
  body('shippingAddress.country')
    .notEmpty()
    .trim()
    .withMessage('Country is required'),
  body('discount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Discount must be a non-negative number'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must be at most 500 characters'),
];

const updateStatusValidation = [
  param('id').isMongoId().withMessage('Invalid order ID'),
  body('status')
    .notEmpty()
    .isIn(Object.values(ORDER_STATUS))
    .withMessage(`Status must be one of: ${Object.values(ORDER_STATUS).join(', ')}`),
  body('trackingNumber')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Tracking number cannot be empty if provided'),
  body('estimatedDelivery')
    .optional()
    .isISO8601()
    .withMessage('Estimated delivery must be a valid date'),
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Reason must be at most 500 characters'),
];

const cancelOrderValidation = [
  param('id').isMongoId().withMessage('Invalid order ID'),
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Reason must be at most 500 characters'),
];

const getByIdValidation = [
  param('id').isMongoId().withMessage('Invalid order ID'),
];

const paginationValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
];

// ─── Routes ──────────────────────────────────────────────────────────────────

// GET /api/orders/my-orders - Get current user's orders (must be BEFORE /:id)
router.get(
  '/my-orders',
  authenticate,
  paginationValidation,
  validateRequest,
  getMyOrders
);

// POST /api/orders - Create a new order
router.post(
  '/',
  authenticate,
  createOrderValidation,
  validateRequest,
  createOrder
);

// GET /api/orders/:id - Get order by ID
router.get(
  '/:id',
  authenticate,
  getByIdValidation,
  validateRequest,
  getOrderById
);

// PUT /api/orders/:id/status - Update order status (admin only)
router.put(
  '/:id/status',
  authenticate,
  authorize(ROLES.ADMIN),
  updateStatusValidation,
  validateRequest,
  updateOrderStatus
);

// PUT /api/orders/:id/cancel - Cancel an order
router.put(
  '/:id/cancel',
  authenticate,
  cancelOrderValidation,
  validateRequest,
  cancelOrder
);

// GET /api/orders - Get all orders (admin only)
router.get(
  '/',
  authenticate,
  authorize(ROLES.ADMIN),
  paginationValidation,
  validateRequest,
  getAllOrders
);

module.exports = router;
