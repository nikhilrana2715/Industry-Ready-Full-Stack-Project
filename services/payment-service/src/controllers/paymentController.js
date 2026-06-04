const Payment = require('../models/Payment');
const { publish } = require('../events/publisher');
const {
  catchAsync,
  createResponse,
  AppError,
  NotFoundError,
  EVENT_TYPES,
  PAYMENT_STATUS,
  ROLES,
  PAGINATION,
  logger,
} = require('../../../../packages/shared');

/**
 * Simulate payment processing with a configurable success rate (90% default)
 * @param {object} paymentData - { method, amount }
 * @returns {{success: boolean, reason?: string, cardLast4?: string}}
 */
const simulatePaymentProcessing = (paymentData) => {
  const { method } = paymentData;

  // 90% success rate
  const isSuccess = Math.random() < 0.9;

  const result = { success: isSuccess };

  // Simulate card last 4 digits for card payments
  if (method === 'card') {
    result.cardLast4 = String(Math.floor(1000 + Math.random() * 9000));
  }

  if (!isSuccess) {
    const failureReasons = [
      'Insufficient funds',
      'Card declined by issuer',
      'Network timeout during processing',
      'Bank server unavailable',
      'Transaction limit exceeded',
      'Suspected fraud detected',
    ];
    result.reason = failureReasons[Math.floor(Math.random() * failureReasons.length)];
  }

  return result;
};

/**
 * @desc    Process a payment
 * @route   POST /api/payments/process
 * @access  Authenticated
 */
const processPayment = catchAsync(async (req, res) => {
  const { orderId, amount, currency, method } = req.body;

  // Check if payment already exists for this order
  const existingPayment = await Payment.findOne({ orderId, status: { $in: [PAYMENT_STATUS.COMPLETED, PAYMENT_STATUS.PROCESSING] } });
  if (existingPayment) {
    throw new AppError('A payment has already been processed or is processing for this order', 409);
  }

  // Create payment record in processing state
  const payment = new Payment({
    orderId,
    userId: req.user.id,
    amount,
    currency: currency || 'INR',
    method,
    status: PAYMENT_STATUS.PROCESSING,
  });

  // Simulate payment processing
  const result = simulatePaymentProcessing({ method, amount });

  if (result.success) {
    payment.status = PAYMENT_STATUS.COMPLETED;
    if (result.cardLast4) {
      payment.cardLast4 = result.cardLast4;
    }
  } else {
    payment.status = PAYMENT_STATUS.FAILED;
    payment.failureReason = result.reason;
  }

  await payment.save();

  // Publish event based on outcome
  if (payment.status === PAYMENT_STATUS.COMPLETED) {
    await publish(EVENT_TYPES.PAYMENT_PROCESSED, {
      paymentId: payment._id.toString(),
      transactionId: payment.transactionId,
      orderId: payment.orderId,
      userId: payment.userId,
      amount: payment.amount,
      method: payment.method,
      status: payment.status,
    });
    logger.info(`Payment ${payment.transactionId} completed for order ${orderId}`);
  } else {
    await publish(EVENT_TYPES.PAYMENT_FAILED, {
      paymentId: payment._id.toString(),
      transactionId: payment.transactionId,
      orderId: payment.orderId,
      userId: payment.userId,
      amount: payment.amount,
      reason: payment.failureReason,
      status: payment.status,
    });
    logger.info(`Payment ${payment.transactionId} failed for order ${orderId}: ${payment.failureReason}`);
  }

  const statusCode = payment.status === PAYMENT_STATUS.COMPLETED ? 201 : 200;
  const message = payment.status === PAYMENT_STATUS.COMPLETED
    ? 'Payment processed successfully'
    : `Payment failed: ${payment.failureReason}`;

  res.status(statusCode).json(createResponse(
    payment.status === PAYMENT_STATUS.COMPLETED,
    message,
    payment
  ));
});

/**
 * @desc    Get a payment by ID
 * @route   GET /api/payments/:id
 * @access  Authenticated (own payment or admin)
 */
const getPaymentById = catchAsync(async (req, res) => {
  const payment = await Payment.findById(req.params.id).lean();

  if (!payment) {
    throw new NotFoundError('Payment');
  }

  // Users can only view their own payments unless admin
  if (payment.userId !== req.user.id && req.user.role !== ROLES.ADMIN) {
    throw new AppError('You do not have permission to view this payment', 403);
  }

  res.status(200).json(createResponse(true, 'Payment retrieved successfully', payment));
});

/**
 * @desc    Get payment by order ID
 * @route   GET /api/payments/order/:orderId
 * @access  Authenticated (own or admin)
 */
const getPaymentByOrderId = catchAsync(async (req, res) => {
  const payment = await Payment.findOne({ orderId: req.params.orderId }).lean();

  if (!payment) {
    throw new NotFoundError('Payment');
  }

  // Users can only view their own payments unless admin
  if (payment.userId !== req.user.id && req.user.role !== ROLES.ADMIN) {
    throw new AppError('You do not have permission to view this payment', 403);
  }

  res.status(200).json(createResponse(true, 'Payment retrieved successfully', payment));
});

/**
 * @desc    Get current user's payment history with pagination
 * @route   GET /api/payments/my-payments
 * @access  Authenticated
 */
const getMyPayments = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page, 10) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(
    parseInt(req.query.limit, 10) || PAGINATION.DEFAULT_LIMIT,
    PAGINATION.MAX_LIMIT
  );
  const skip = (page - 1) * limit;

  const filter = { userId: req.user.id };

  // Optional status filter
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const [payments, total] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Payment.countDocuments(filter),
  ]);

  res.status(200).json(
    createResponse(true, 'Payments retrieved successfully', payments, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    })
  );
});

/**
 * @desc    Process a refund (admin only)
 * @route   POST /api/payments/:id/refund
 * @access  Admin
 */
const processRefund = catchAsync(async (req, res) => {
  const { amount, reason } = req.body;

  const payment = await Payment.findById(req.params.id);

  if (!payment) {
    throw new NotFoundError('Payment');
  }

  // Only completed payments can be refunded
  if (payment.status !== PAYMENT_STATUS.COMPLETED && payment.status !== PAYMENT_STATUS.REFUNDED) {
    throw new AppError(
      `Cannot refund a payment with status '${payment.status}'. Only completed or partially refunded payments can be refunded.`,
      400
    );
  }

  // Validate refund amount
  const availableForRefund = payment.amount - payment.totalRefunded;
  if (amount > availableForRefund) {
    throw new AppError(
      `Refund amount (${amount}) exceeds available amount for refund (${availableForRefund})`,
      400
    );
  }

  // Add refund record
  payment.refunds.push({
    amount,
    reason: reason || 'Refund requested by admin',
    status: 'completed',
    createdAt: new Date(),
  });
  payment.totalRefunded += amount;

  // If fully refunded, update status
  if (payment.totalRefunded >= payment.amount) {
    payment.status = PAYMENT_STATUS.REFUNDED;
  }

  await payment.save();

  // Publish payment.refunded event
  await publish(EVENT_TYPES.PAYMENT_REFUNDED, {
    paymentId: payment._id.toString(),
    transactionId: payment.transactionId,
    orderId: payment.orderId,
    userId: payment.userId,
    refundAmount: amount,
    totalRefunded: payment.totalRefunded,
    isFullRefund: payment.totalRefunded >= payment.amount,
    status: payment.status,
  });

  logger.info(`Refund of ${amount} processed for payment ${payment.transactionId} by admin ${req.user.id}`);

  res.status(200).json(createResponse(true, 'Refund processed successfully', payment));
});

/**
 * @desc    Get all payments (admin) with pagination & filters
 * @route   GET /api/payments
 * @access  Admin
 */
const getAllPayments = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page, 10) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(
    parseInt(req.query.limit, 10) || PAGINATION.DEFAULT_LIMIT,
    PAGINATION.MAX_LIMIT
  );
  const skip = (page - 1) * limit;

  const filter = {};

  // Apply filters
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.method) {
    filter.method = req.query.method;
  }
  if (req.query.userId) {
    filter.userId = req.query.userId;
  }
  if (req.query.orderId) {
    filter.orderId = req.query.orderId;
  }
  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) {
      filter.createdAt.$gte = new Date(req.query.startDate);
    }
    if (req.query.endDate) {
      filter.createdAt.$lte = new Date(req.query.endDate);
    }
  }

  const sortField = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter),
  ]);

  res.status(200).json(
    createResponse(true, 'Payments retrieved successfully', payments, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    })
  );
});

module.exports = {
  processPayment,
  getPaymentById,
  getPaymentByOrderId,
  getMyPayments,
  processRefund,
  getAllPayments,
};
