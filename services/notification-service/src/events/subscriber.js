const Redis = require('ioredis');
const Notification = require('../models/Notification');
const { sendTemplatedEmail } = require('../services/emailService');
const { logger, EVENT_TYPES, NOTIFICATION_TYPES } = require('../../../../packages/shared');

let subscriber = null;

/**
 * Initialize Redis subscriber and bind event handlers
 * @returns {object} Redis subscriber instance
 */
const initializeSubscriber = () => {
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

  subscriber = new Redis(redisUrl, {
    retryStrategy: (times) => {
      const delay = Math.min(times * 500, 5000);
      logger.warn(`Redis subscriber reconnecting, attempt ${times}`, { delay });
      return delay;
    },
    maxRetriesPerRequest: null,
    lazyConnect: true,
  });

  subscriber.on('connect', () => {
    logger.info('Redis subscriber connected');
  });

  subscriber.on('error', (err) => {
    logger.error('Redis subscriber error', { error: err.message });
  });

  subscriber.on('close', () => {
    logger.warn('Redis subscriber connection closed');
  });

  return subscriber;
};

/**
 * Create an in-app notification document
 * @param {object} params
 * @param {string} params.userId - Target user ID
 * @param {string} params.type - Notification type from NOTIFICATION_TYPES
 * @param {string} params.title - Notification title
 * @param {string} params.message - Notification body
 * @param {object} [params.data] - Extra payload
 * @param {string} [params.channel] - Delivery channel
 * @returns {Promise<object>} Created notification document
 */
const createNotification = async ({ userId, type, title, message, data = null, channel = 'both' }) => {
  try {
    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      data,
      channel,
    });
    logger.info('In-app notification created', { notificationId: notification._id, userId, type });
    return notification;
  } catch (error) {
    logger.error('Failed to create in-app notification', {
      userId,
      type,
      error: error.message,
    });
    return null;
  }
};

// ──────────────────────────────────────────────
// Event Handlers
// ──────────────────────────────────────────────

/**
 * Handle user.registered event
 * Send welcome email and create welcome in-app notification
 * @param {object} data - { userId, name, email }
 */
const handleUserRegistered = async (data) => {
  logger.info('Processing user.registered event', { userId: data.userId });

  // Send welcome email
  if (data.email) {
    await sendTemplatedEmail(data.email, 'welcome', {
      name: data.name,
      email: data.email,
    });
  }

  // Create in-app notification
  await createNotification({
    userId: data.userId,
    type: NOTIFICATION_TYPES.WELCOME,
    title: 'Welcome to ShopVerse!',
    message: `Hi ${data.name || 'there'}! Welcome to ShopVerse. Start exploring our amazing products today.`,
    data: { email: data.email },
  });
};

/**
 * Handle order.created event
 * Send order confirmation email and create in-app notification
 * @param {object} data - { userId, email, orderId, totalAmount, items, shippingAddress, itemCount }
 */
const handleOrderCreated = async (data) => {
  logger.info('Processing order.created event', { orderId: data.orderId, userId: data.userId });

  // Send order confirmation email
  if (data.email) {
    await sendTemplatedEmail(data.email, 'orderConfirmation', {
      orderId: data.orderId,
      totalAmount: data.totalAmount,
      items: data.items,
      itemCount: data.itemCount,
      shippingAddress: data.shippingAddress,
    });
  }

  // Create in-app notification
  await createNotification({
    userId: data.userId,
    type: NOTIFICATION_TYPES.ORDER_PLACED,
    title: 'Order Placed Successfully',
    message: `Your order #${data.orderId} has been placed. Total: $${(data.totalAmount || 0).toFixed(2)}`,
    data: { orderId: data.orderId, totalAmount: data.totalAmount },
  });
};

/**
 * Handle order.updated event
 * Determines notification type by status and sends appropriate email + in-app notification
 * @param {object} data - { userId, email, orderId, status, trackingNumber, estimatedDelivery }
 */
const handleOrderUpdated = async (data) => {
  logger.info('Processing order.updated event', { orderId: data.orderId, status: data.status });

  // Map status to notification type and template
  const statusMap = {
    confirmed: {
      type: NOTIFICATION_TYPES.ORDER_CONFIRMED,
      title: 'Order Confirmed',
      message: `Your order #${data.orderId} has been confirmed and is being prepared.`,
      template: 'orderConfirmation',
    },
    shipped: {
      type: NOTIFICATION_TYPES.ORDER_SHIPPED,
      title: 'Order Shipped',
      message: `Your order #${data.orderId} has been shipped!${data.trackingNumber ? ` Tracking: ${data.trackingNumber}` : ''}`,
      template: 'orderShipped',
    },
    delivered: {
      type: NOTIFICATION_TYPES.ORDER_DELIVERED,
      title: 'Order Delivered',
      message: `Your order #${data.orderId} has been delivered. Enjoy your purchase!`,
      template: 'orderShipped',
    },
  };

  const mapping = statusMap[data.status] || {
    type: NOTIFICATION_TYPES.ORDER_CONFIRMED,
    title: `Order Update - ${data.status}`,
    message: `Your order #${data.orderId} status has been updated to: ${data.status}`,
    template: 'orderConfirmation',
  };

  // Send email
  if (data.email) {
    await sendTemplatedEmail(data.email, mapping.template, {
      orderId: data.orderId,
      status: data.status,
      trackingNumber: data.trackingNumber,
      estimatedDelivery: data.estimatedDelivery,
    });
  }

  // Create in-app notification
  await createNotification({
    userId: data.userId,
    type: mapping.type,
    title: mapping.title,
    message: mapping.message,
    data: { orderId: data.orderId, status: data.status },
  });
};

/**
 * Handle order.cancelled event
 * @param {object} data - { userId, email, orderId, reason, refundAmount }
 */
const handleOrderCancelled = async (data) => {
  logger.info('Processing order.cancelled event', { orderId: data.orderId });

  if (data.email) {
    await sendTemplatedEmail(data.email, 'orderCancelled', {
      orderId: data.orderId,
      reason: data.reason,
      refundAmount: data.refundAmount,
    });
  }

  await createNotification({
    userId: data.userId,
    type: NOTIFICATION_TYPES.ORDER_CANCELLED,
    title: 'Order Cancelled',
    message: `Your order #${data.orderId} has been cancelled.${data.reason ? ` Reason: ${data.reason}` : ''}`,
    data: { orderId: data.orderId, reason: data.reason, refundAmount: data.refundAmount },
  });
};

/**
 * Handle payment.processed event
 * @param {object} data - { userId, email, orderId, amount, paymentMethod, transactionId }
 */
const handlePaymentProcessed = async (data) => {
  logger.info('Processing payment.processed event', { orderId: data.orderId });

  if (data.email) {
    await sendTemplatedEmail(data.email, 'paymentSuccess', {
      orderId: data.orderId,
      amount: data.amount,
      paymentMethod: data.paymentMethod,
      transactionId: data.transactionId,
    });
  }

  await createNotification({
    userId: data.userId,
    type: NOTIFICATION_TYPES.PAYMENT_SUCCESS,
    title: 'Payment Successful',
    message: `Payment of $${(data.amount || 0).toFixed(2)} for order #${data.orderId} was successful.`,
    data: { orderId: data.orderId, amount: data.amount, transactionId: data.transactionId },
  });
};

/**
 * Handle payment.failed event
 * @param {object} data - { userId, email, orderId, amount, reason }
 */
const handlePaymentFailed = async (data) => {
  logger.info('Processing payment.failed event', { orderId: data.orderId });

  if (data.email) {
    await sendTemplatedEmail(data.email, 'paymentFailed', {
      orderId: data.orderId,
      amount: data.amount,
      reason: data.reason,
    });
  }

  await createNotification({
    userId: data.userId,
    type: NOTIFICATION_TYPES.PAYMENT_FAILED,
    title: 'Payment Failed',
    message: `Payment for order #${data.orderId} has failed.${data.reason ? ` Reason: ${data.reason}` : ''} Please try again.`,
    data: { orderId: data.orderId, amount: data.amount, reason: data.reason },
  });
};

/**
 * Handle payment.refunded event
 * @param {object} data - { userId, email, orderId, refundAmount, transactionId }
 */
const handlePaymentRefunded = async (data) => {
  logger.info('Processing payment.refunded event', { orderId: data.orderId });

  if (data.email) {
    await sendTemplatedEmail(data.email, 'paymentRefunded', {
      orderId: data.orderId,
      refundAmount: data.refundAmount,
      transactionId: data.transactionId,
    });
  }

  await createNotification({
    userId: data.userId,
    type: NOTIFICATION_TYPES.PAYMENT_REFUNDED,
    title: 'Refund Processed',
    message: `A refund of $${(data.refundAmount || 0).toFixed(2)} for order #${data.orderId} has been processed.`,
    data: { orderId: data.orderId, refundAmount: data.refundAmount, transactionId: data.transactionId },
  });
};

// ──────────────────────────────────────────────
// Event Router
// ──────────────────────────────────────────────

const eventHandlers = {
  [EVENT_TYPES.USER_REGISTERED]: handleUserRegistered,
  [EVENT_TYPES.ORDER_CREATED]: handleOrderCreated,
  [EVENT_TYPES.ORDER_UPDATED]: handleOrderUpdated,
  [EVENT_TYPES.ORDER_CANCELLED]: handleOrderCancelled,
  [EVENT_TYPES.PAYMENT_PROCESSED]: handlePaymentProcessed,
  [EVENT_TYPES.PAYMENT_FAILED]: handlePaymentFailed,
  [EVENT_TYPES.PAYMENT_REFUNDED]: handlePaymentRefunded,
};

/**
 * Start subscribing to all events on Redis pub/sub
 * @returns {Promise<void>}
 */
const startSubscriber = async () => {
  if (!subscriber) {
    initializeSubscriber();
  }

  try {
    await subscriber.connect();

    // Subscribe to all event channels
    const channels = Object.keys(eventHandlers);
    await subscriber.subscribe(...channels);
    logger.info('Redis subscriber listening on channels', { channels });

    // Handle incoming messages
    subscriber.on('message', async (channel, message) => {
      logger.info('Received event', { channel });

      const handler = eventHandlers[channel];
      if (!handler) {
        logger.warn('No handler for event channel', { channel });
        return;
      }

      try {
        const data = JSON.parse(message);
        await handler(data);
        logger.info('Event processed successfully', { channel });
      } catch (error) {
        logger.error('Failed to process event', {
          channel,
          error: error.message,
          stack: error.stack,
        });
      }
    });
  } catch (error) {
    logger.error('Failed to start Redis subscriber', { error: error.message });
  }
};

/**
 * Gracefully stop the subscriber
 * @returns {Promise<void>}
 */
const stopSubscriber = async () => {
  if (subscriber) {
    try {
      await subscriber.unsubscribe();
      await subscriber.quit();
      logger.info('Redis subscriber stopped');
    } catch (error) {
      logger.error('Error stopping Redis subscriber', { error: error.message });
    }
  }
};

module.exports = {
  initializeSubscriber,
  startSubscriber,
  stopSubscriber,
  // Exported for testing
  handleUserRegistered,
  handleOrderCreated,
  handleOrderUpdated,
  handleOrderCancelled,
  handlePaymentProcessed,
  handlePaymentFailed,
  handlePaymentRefunded,
  createNotification,
};
