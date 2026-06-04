const Redis = require('ioredis');
const { logger, EVENT_TYPES, PAYMENT_STATUS } = require('../../../../packages/shared');
const Payment = require('../models/Payment');
const { publish } = require('./publisher');

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
let subscriber = null;

/**
 * Simulate payment processing with 90% success rate
 * @param {object} paymentData - Payment data containing orderId, userId, amount, method
 * @returns {Promise<{success: boolean, reason?: string}>}
 */
const simulatePayment = async (_paymentData) => {
  // Simulate processing delay (100-500ms)
  await new Promise((resolve) => setTimeout(resolve, Math.random() * 400 + 100));

  // 90% success rate
  const isSuccess = Math.random() < 0.9;

  if (!isSuccess) {
    const failureReasons = [
      'Insufficient funds',
      'Card declined',
      'Network timeout',
      'Bank server unavailable',
      'Transaction limit exceeded',
    ];
    const reason = failureReasons[Math.floor(Math.random() * failureReasons.length)];
    return { success: false, reason };
  }

  return { success: true };
};

/**
 * Handle 'order.created' events — auto-initiate payment processing
 * @param {object} data - Event payload from order service
 */
const handleOrderCreated = async (data) => {
  try {
    const { orderId, userId, totalAmount, currency } = data;
    logger.info(`Processing order.created event for order: ${orderId}`);

    // Check if payment already exists for this order
    const existingPayment = await Payment.findOne({ orderId });
    if (existingPayment) {
      logger.warn(`Payment already exists for order: ${orderId}`);
      return;
    }

    // Create a pending payment
    const payment = await Payment.create({
      orderId,
      userId,
      amount: totalAmount,
      currency: currency || 'INR',
      method: 'cod', // Default method; in production, the user would choose
      status: PAYMENT_STATUS.PROCESSING,
    });

    logger.info(`Payment ${payment.transactionId} created for order ${orderId}`);

    // Simulate payment processing
    const result = await simulatePayment({ orderId, userId, amount: totalAmount });

    if (result.success) {
      payment.status = PAYMENT_STATUS.COMPLETED;
      await payment.save();

      // Publish payment.processed event
      await publish(EVENT_TYPES.PAYMENT_PROCESSED, {
        paymentId: payment._id.toString(),
        transactionId: payment.transactionId,
        orderId,
        userId,
        amount: payment.amount,
        status: PAYMENT_STATUS.COMPLETED,
      });

      logger.info(`Payment ${payment.transactionId} completed for order ${orderId}`);
    } else {
      payment.status = PAYMENT_STATUS.FAILED;
      payment.failureReason = result.reason;
      await payment.save();

      // Publish payment.failed event
      await publish(EVENT_TYPES.PAYMENT_FAILED, {
        paymentId: payment._id.toString(),
        transactionId: payment.transactionId,
        orderId,
        userId,
        amount: payment.amount,
        reason: result.reason,
        status: PAYMENT_STATUS.FAILED,
      });

      logger.info(`Payment ${payment.transactionId} failed for order ${orderId}: ${result.reason}`);
    }
  } catch (error) {
    logger.error('Error handling order.created event:', { error: error.message, stack: error.stack });
  }
};

/**
 * Handle 'order.cancelled' events — process refund if payment was completed
 * @param {object} data - Event payload from order service
 */
const handleOrderCancelled = async (data) => {
  try {
    const { orderId, reason } = data;
    logger.info(`Processing order.cancelled event for order: ${orderId}`);

    const payment = await Payment.findOne({ orderId });
    if (!payment) {
      logger.warn(`No payment found for cancelled order: ${orderId}`);
      return;
    }

    // Only process refund if payment was completed
    if (payment.status !== PAYMENT_STATUS.COMPLETED) {
      logger.info(`Payment ${payment.transactionId} status is ${payment.status}, no refund needed`);

      // If payment was still processing, mark it as failed
      if (payment.status === PAYMENT_STATUS.PROCESSING || payment.status === PAYMENT_STATUS.PENDING) {
        payment.status = PAYMENT_STATUS.FAILED;
        payment.failureReason = 'Order cancelled before payment completed';
        await payment.save();
      }
      return;
    }

    // Process refund
    const refundAmount = payment.amount - payment.totalRefunded;
    if (refundAmount <= 0) {
      logger.warn(`Payment ${payment.transactionId} has already been fully refunded`);
      return;
    }

    payment.refunds.push({
      amount: refundAmount,
      reason: reason || 'Order cancelled',
      status: 'completed',
      createdAt: new Date(),
    });
    payment.totalRefunded += refundAmount;
    payment.status = PAYMENT_STATUS.REFUNDED;
    await payment.save();

    // Publish payment.refunded event
    await publish(EVENT_TYPES.PAYMENT_REFUNDED, {
      paymentId: payment._id.toString(),
      transactionId: payment.transactionId,
      orderId,
      userId: payment.userId,
      refundAmount,
      totalRefunded: payment.totalRefunded,
      status: PAYMENT_STATUS.REFUNDED,
    });

    logger.info(`Refund of ${refundAmount} processed for payment ${payment.transactionId}`);
  } catch (error) {
    logger.error('Error handling order.cancelled event:', { error: error.message, stack: error.stack });
  }
};

/**
 * Initialize the Redis subscriber and listen for order events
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
    logger.info('Redis subscriber connected (payment-service)');
  });

  subscriber.on('error', (err) => {
    logger.error('Redis subscriber error (payment-service):', { error: err.message });
  });

  // Subscribe to order channels
  subscriber.subscribe(
    EVENT_TYPES.ORDER_CREATED,
    EVENT_TYPES.ORDER_CANCELLED,
    (err) => {
      if (err) {
        logger.error('Failed to subscribe to order channels:', { error: err.message });
        return;
      }
      logger.info('Subscribed to channels: order.created, order.cancelled');
    }
  );

  // Handle incoming messages
  subscriber.on('message', async (channel, message) => {
    try {
      const parsed = JSON.parse(message);
      const eventData = parsed.data || parsed;

      logger.info(`Received event on channel: ${channel}`);

      switch (channel) {
        case EVENT_TYPES.ORDER_CREATED:
          await handleOrderCreated(eventData);
          break;
        case EVENT_TYPES.ORDER_CANCELLED:
          await handleOrderCancelled(eventData);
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
