const winston = require('winston');

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Custom log format
const logFormat = printf(({ level, message, timestamp, service, correlationId, stack, ...meta }) => {
  let log = `${timestamp} [${service || 'shopverse'}] ${level}: ${message}`;
  if (correlationId) {
    log = `${timestamp} [${service || 'shopverse'}] [${correlationId}] ${level}: ${message}`;
  }
  if (stack) {
    log += `\n${stack}`;
  }
  if (Object.keys(meta).length > 0) {
    log += ` ${JSON.stringify(meta)}`;
  }
  return log;
});

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' })
  ),
  defaultMeta: {
    service: process.env.SERVICE_NAME || 'shopverse',
  },
  transports: [
    // Console transport
    new winston.transports.Console({
      format: combine(
        colorize(),
        logFormat
      ),
    }),
    // File transport for errors
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      format: combine(
        winston.format.json()
      ),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    // File transport for all logs
    new winston.transports.File({
      filename: 'logs/combined.log',
      format: combine(
        winston.format.json()
      ),
      maxsize: 5242880,
      maxFiles: 5,
    }),
  ],
});

// Create child logger with correlation ID
const createChildLogger = (correlationId) => {
  return logger.child({ correlationId });
};

module.exports = { logger, createChildLogger };
