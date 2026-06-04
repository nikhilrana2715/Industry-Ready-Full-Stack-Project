const Redis = require('ioredis');
const { logger } = require('../../../../packages/shared');

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
let publisher = null;

/**
 * Get or create the Redis publisher client (singleton)
 * @returns {import('ioredis').Redis} Redis client instance
 */
const getPublisher = () => {
  if (!publisher) {
    publisher = new Redis(redisUrl, {
      retryStrategy: (times) => {
        const delay = Math.min(times * 100, 3000);
        logger.warn(`Redis publisher reconnecting... attempt ${times}`);
        return delay;
      },
      maxRetriesPerRequest: 3,
    });

    publisher.on('connect', () => {
      logger.info('Redis publisher connected (order-service)');
    });

    publisher.on('error', (err) => {
      logger.error('Redis publisher error (order-service):', { error: err.message });
    });
  }
  return publisher;
};

/**
 * Publish an event to a Redis channel
 * @param {string} channel - The event channel name
 * @param {object} data - The event payload
 * @returns {Promise<void>}
 */
const publish = async (channel, data) => {
  try {
    const client = getPublisher();
    const message = JSON.stringify({
      channel,
      data,
      timestamp: new Date().toISOString(),
      source: 'order-service',
    });

    await client.publish(channel, message);
    logger.info(`Event published to channel: ${channel}`, { orderId: data.orderId || data._id });
  } catch (error) {
    logger.error(`Failed to publish event to channel: ${channel}`, { error: error.message });
    // Don't throw — publishing failures shouldn't break the request
  }
};

module.exports = { publish, getPublisher };
