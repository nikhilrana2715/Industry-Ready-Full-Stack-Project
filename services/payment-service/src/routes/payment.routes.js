const { Router } = require('express');
const { body, param, query } = require('express-validator');
const { validateRequest, ROLES } = require('../../../../packages/shared');
const { authenticate, authorize } = require('../middleware/auth');
const {
  processPayment,
  getPaymentById,
  getPaymentByOrderId,
  getMyPayments,
  processRefund,
  getAllPayments,
} = require('../controllers/paymentController');

const router = Router();

// ─── Validation Rules ────────────────────────────────────────────────────────
const processPaymentValidation = [
  body('orderId')
    .notEmpty()
    .withMessage('Order ID is required'),
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be greater than 0'),
  body('currency')
    .optional()
    .isLength({ min: 3, max: 3 })
    .withMessage('Currency must be a 3-letter code'),
  body('method')
    .notEmpty()
    .isIn(['card', 'upi', 'netbanking', 'wallet', 'cod'])
    .withMessage('Payment method must be one of: card, upi, netbanking, wallet, cod'),
];

const processRefundValidation = [
  param('id').isMongoId().withMessage('Invalid payment ID'),
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Refund amount must be greater than 0'),
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Reason must be at most 500 characters'),
];

const getByIdValidation = [
  param('id').isMongoId().withMessage('Invalid payment ID'),
];

const getByOrderIdValidation = [
  param('orderId')
    .notEmpty()
    .withMessage('Order ID is required'),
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

// GET /api/payments/my-payments - Get current user's payments (must be BEFORE /:id)
router.get(
  '/my-payments',
  authenticate,
  paginationValidation,
  validateRequest,
  getMyPayments
);

// GET /api/payments/order/:orderId - Get payment by order ID (must be BEFORE /:id)
router.get(
  '/order/:orderId',
  authenticate,
  getByOrderIdValidation,
  validateRequest,
  getPaymentByOrderId
);

// POST /api/payments/process - Process a payment
router.post(
  '/process',
  authenticate,
  processPaymentValidation,
  validateRequest,
  processPayment
);

// GET /api/payments/:id - Get payment by ID
router.get(
  '/:id',
  authenticate,
  getByIdValidation,
  validateRequest,
  getPaymentById
);

// POST /api/payments/:id/refund - Process a refund (admin only)
router.post(
  '/:id/refund',
  authenticate,
  authorize(ROLES.ADMIN),
  processRefundValidation,
  validateRequest,
  processRefund
);

// GET /api/payments - Get all payments (admin only)
router.get(
  '/',
  authenticate,
  authorize(ROLES.ADMIN),
  paginationValidation,
  validateRequest,
  getAllPayments
);

module.exports = router;
