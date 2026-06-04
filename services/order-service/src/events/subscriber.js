const Redis = require('ioredis');
const { logger, EVENT_TYPES, PAYMENT_STATUS, ORDER_STATUS } = require('../../../../packages/shared');
const Order = require('../models/Order');

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
let subscriber = null;

/**
 * Handle 'payment.processed' events — update order payment status to completed
 * and confirm the order
 * @param {object} data - Event payload containing orderId, paymentId
 */
const handlePaymentProcessed = async (data) => {
  try {
    const { orderId, paymentId } = data;
    logger.info(`Processing payment.processed event for order: ${orderId}`);

    const order = await Order.findById(orderId);
    if (!order) {
      logger.warn(`Order not found for payment.processed event: ${orderId}`);
      return;
    }

    order.paymentStatus = PAYMENT_STATUS.COMPLETED;
    order.paymentId = paymentId;
    order.orderStatus = ORDER_STATUS.CONFIRMED;
    await order.save();

    logger.info(`Order ${orderId} payment status updated to completed, order confirmed`);
  } catch (error) {
    logger.error('Error handling payment.processed event:', { error: error.message });
  }
};

/**
 * Handle 'payment.failed' events — update order payment status to failed
 * @param {object} data - Event payload containing orderId, reason
 */
const handlePaymentFailed = async (data) => {
  try {
    const { orderId } = data;
    logger.info(`Processing payment.failed event for order: ${orderId}`);

    const order = await Order.findById(orderId);
    if (!order) {
      logger.warn(`Order not found for payment.failed event: ${orderId}`);
      return;
    }

    order.paymentStatus = PAYMENT_STATUS.FAILED;
    await order.save();

    logger.info(`Order ${orderId} payment status updated to failed`);
  } catch (error) {
    logger.error('Error handling payment.failed event:', { error: error.message });
  }
};

/**
 * Handle 'payment.refunded' events — update order payment status to refunded
 * @param {object} data - Event payload containing orderId
 */
const handlePaymentRefunded = async (data) => {
  try {
    const { orderId } = data;
    logger.info(`Processing payment.refunded event for order: ${orderId}`);

    const order = await Order.findById(orderId);
    if (!order) {
      logger.warn(`Order not found for payment.refunded event: ${orderId}`);
      return;
    }

    order.paymentStatus = PAYMENT_STATUS.REFUNDED;
    order.orderStatus = ORDER_STATUS.REFUNDED;
    await order.save();

    logger.info(`Order ${orderId} payment/order status updated to refunded`);
  } catch (error) {
    logger.error('Error handling payment.refunded event:', { error: error.message });
  }
};

/**
 * Initialize the Redis subscriber and listen for payment events
 */
const initSubscriber = () => {
  subscriber = new Redis(redisUrl, {
    retryStrategy: (times) => {
      const delay = Math.min(times * 100, 3000);
      logger.warn(`Redis subscriber reconnecting... attempt ${times}`);
      return delay;
    },
  });

  subscriber.on('connect', () => {
    logger.info('Redis subscriber connected (order-service)');
  });

  subscriber.on('error', (err) => {
    logger.error('Redis subscriber error (order-service):', { error: err.message });
  });

  // Subscribe to payment channels
  subscriber.subscribe(
    EVENT_TYPES.PAYMENT_PROCESSED,
    EVENT_TYPES.PAYMENT_FAILED,
    EVENT_TYPES.PAYMENT_REFUNDED,
    (err) => {
      if (err) {
        logger.error('Failed to subscribe to payment channels:', { error: err.message });
        return;
      }
      logger.info('Subscribed to channels: payment.processed, payment.failed, payment.refunded');
    }
  );

  // Handle incoming messages
  subscriber.on('message', async (channel, message) => {
    try {
      const parsed = JSON.parse(message);
      const eventData = parsed.data || parsed;

      logger.info(`Received event on channel: ${channel}`);

      switch (channel) {
        case EVENT_TYPES.PAYMENT_PROCESSED:
          await handlePaymentProcessed(eventData);
          break;
        case EVENT_TYPES.PAYMENT_FAILED:
          await handlePaymentFailed(eventData);
          break;
        case EVENT_TYPES.PAYMENT_REFUNDED:
          await handlePaymentRefunded(eventData);
          break;
        default:
          logger.warn(`Unhandled event channel: ${channel}`);
      }
    } catch (error) {
      logger.error(`Error processing message from channel ${channel}:`, { error: error.message });
    }
  });
};

module.exports = { initSubscriber };
