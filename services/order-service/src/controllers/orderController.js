const Order = require('../models/Order');
const { publish } = require('../events/publisher');
const {
  catchAsync,
  createResponse,
  AppError,
  NotFoundError,
  EVENT_TYPES,
  ORDER_STATUS,
  ROLES,
  PAGINATION,
  logger,
} = require('../../../../packages/shared');

/**
 * @desc    Create a new order
 * @route   POST /api/orders
 * @access  Authenticated
 */
const createOrder = catchAsync(async (req, res) => {
  const { items, shippingAddress, notes } = req.body;

  // Validate and calculate item subtotals
  let subtotal = 0;
  const processedItems = items.map((item) => {
    const itemSubtotal = parseFloat((item.price * item.quantity).toFixed(2));
    subtotal += itemSubtotal;
    return {
      productId: item.productId,
      name: item.name,
      image: item.image || '',
      price: item.price,
      quantity: item.quantity,
      subtotal: itemSubtotal,
    };
  });

  // Calculate totals
  const tax = parseFloat((subtotal * 0.18).toFixed(2)); // 18% GST
  const shippingCost = subtotal >= 500 ? 0 : 50; // Free shipping above ₹500
  const discount = req.body.discount || 0;
  const totalAmount = parseFloat((subtotal + tax + shippingCost - discount).toFixed(2));

  const order = await Order.create({
    userId: req.user.id,
    items: processedItems,
    shippingAddress,
    subtotal,
    tax,
    shippingCost,
    discount,
    totalAmount,
    notes: notes || null,
  });

  // Publish order.created event
  await publish(EVENT_TYPES.ORDER_CREATED, {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    userId: order.userId,
    totalAmount: order.totalAmount,
    items: order.items,
    currency: 'INR',
  });

  logger.info(`Order created: ${order.orderNumber} by user ${req.user.id}`);

  res.status(201).json(createResponse(true, 'Order created successfully', order));
});

/**
 * @desc    Get current user's orders with pagination
 * @route   GET /api/orders/my-orders
 * @access  Authenticated
 */
const getMyOrders = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page, 10) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(
    parseInt(req.query.limit, 10) || PAGINATION.DEFAULT_LIMIT,
    PAGINATION.MAX_LIMIT
  );
  const skip = (page - 1) * limit;

  const filter = { userId: req.user.id };

  // Optional status filter
  if (req.query.status) {
    filter.orderStatus = req.query.status;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);

  res.status(200).json(
    createResponse(true, 'Orders retrieved successfully', orders, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    })
  );
});

/**
 * @desc    Get a single order by ID
 * @route   GET /api/orders/:id
 * @access  Authenticated (own order or admin)
 */
const getOrderById = catchAsync(async (req, res) => {
  const order = await Order.findById(req.params.id).lean();

  if (!order) {
    throw new NotFoundError('Order');
  }

  // Users can only view their own orders unless they are admin
  if (order.userId !== req.user.id && req.user.role !== ROLES.ADMIN) {
    throw new AppError('You do not have permission to view this order', 403);
  }

  res.status(200).json(createResponse(true, 'Order retrieved successfully', order));
});

/**
 * @desc    Update order status (admin only)
 * @route   PUT /api/orders/:id/status
 * @access  Admin
 */
const updateOrderStatus = catchAsync(async (req, res) => {
  const { status, trackingNumber, estimatedDelivery } = req.body;

  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new NotFoundError('Order');
  }

  // Validate status transition logic
  const validTransitions = {
    [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.PROCESSING]: [ORDER_STATUS.SHIPPED, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.DELIVERED],
    [ORDER_STATUS.DELIVERED]: [],
    [ORDER_STATUS.CANCELLED]: [],
    [ORDER_STATUS.REFUNDED]: [],
  };

  const allowed = validTransitions[order.orderStatus] || [];
  if (!allowed.includes(status)) {
    throw new AppError(
      `Cannot transition order from '${order.orderStatus}' to '${status}'`,
      400
    );
  }

  order.orderStatus = status;

  if (trackingNumber) {
    order.trackingNumber = trackingNumber;
  }
  if (estimatedDelivery) {
    order.estimatedDelivery = new Date(estimatedDelivery);
  }
  if (status === ORDER_STATUS.DELIVERED) {
    order.deliveredAt = new Date();
  }
  if (status === ORDER_STATUS.CANCELLED) {
    order.cancelledAt = new Date();
    order.cancellationReason = req.body.reason || 'Cancelled by admin';
  }

  await order.save();

  // Publish order.updated event
  await publish(EVENT_TYPES.ORDER_UPDATED, {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    userId: order.userId,
    status: order.orderStatus,
    trackingNumber: order.trackingNumber,
    estimatedDelivery: order.estimatedDelivery,
  });

  logger.info(`Order ${order.orderNumber} status updated to ${status} by admin ${req.user.id}`);

  res.status(200).json(createResponse(true, 'Order status updated successfully', order));
});

/**
 * @desc    Cancel an order (user can cancel pending/confirmed orders)
 * @route   PUT /api/orders/:id/cancel
 * @access  Authenticated
 */
const cancelOrder = catchAsync(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new NotFoundError('Order');
  }

  // Users can only cancel their own orders
  if (order.userId !== req.user.id && req.user.role !== ROLES.ADMIN) {
    throw new AppError('You do not have permission to cancel this order', 403);
  }

  // Only pending and confirmed orders can be cancelled
  const cancellableStatuses = [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED];
  if (!cancellableStatuses.includes(order.orderStatus)) {
    throw new AppError(
      `Cannot cancel order with status '${order.orderStatus}'. Only pending or confirmed orders can be cancelled.`,
      400
    );
  }

  order.orderStatus = ORDER_STATUS.CANCELLED;
  order.cancelledAt = new Date();
  order.cancellationReason = req.body.reason || 'Cancelled by user';

  await order.save();

  // Publish order.cancelled event
  await publish(EVENT_TYPES.ORDER_CANCELLED, {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    userId: order.userId,
    totalAmount: order.totalAmount,
    paymentId: order.paymentId,
    reason: order.cancellationReason,
  });

  logger.info(`Order ${order.orderNumber} cancelled by user ${req.user.id}`);

  res.status(200).json(createResponse(true, 'Order cancelled successfully', order));
});

/**
 * @desc    Get all orders (admin) with pagination & filters
 * @route   GET /api/orders
 * @access  Admin
 */
const getAllOrders = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page, 10) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(
    parseInt(req.query.limit, 10) || PAGINATION.DEFAULT_LIMIT,
    PAGINATION.MAX_LIMIT
  );
  const skip = (page - 1) * limit;

  const filter = {};

  // Apply filters
  if (req.query.status) {
    filter.orderStatus = req.query.status;
  }
  if (req.query.paymentStatus) {
    filter.paymentStatus = req.query.paymentStatus;
  }
  if (req.query.userId) {
    filter.userId = req.query.userId;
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

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.status(200).json(
    createResponse(true, 'Orders retrieved successfully', orders, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    })
  );
});

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
  getAllOrders,
};
