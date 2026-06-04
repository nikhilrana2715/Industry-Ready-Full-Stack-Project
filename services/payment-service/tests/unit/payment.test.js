const mongoose = require('mongoose');

/**
 * Payment Model Unit Tests
 *
 * Tests the Mongoose Payment schema validation, defaults, and pre-save hooks.
 */

// Mock the shared package
jest.mock('../../../../packages/shared', () => ({
  PAYMENT_STATUS: {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    FAILED: 'failed',
    REFUNDED: 'refunded',
  },
}));

const Payment = require('../../src/models/Payment');

describe('Payment Model', () => {
  beforeAll(async () => {
    const mongoUri = process.env.MONGO_URI_TEST || 'mongodb://localhost:27017/shopverse_payments_test';
    try {
      await mongoose.connect(mongoUri);
    } catch (err) {
      console.warn('MongoDB not available, some tests may be skipped');
    }
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.db.dropDatabase();
      await mongoose.connection.close();
    }
  });

  afterEach(async () => {
    if (mongoose.connection.readyState === 1) {
      await Payment.deleteMany({});
    }
  });

  const validPaymentData = {
    orderId: '507f1f77bcf86cd799439011',
    userId: '507f1f77bcf86cd799439022',
    amount: 1179.98,
    currency: 'INR',
    method: 'card',
  };

  describe('Schema Validation', () => {
    it('should create a payment with valid data', () => {
      const payment = new Payment(validPaymentData);
      const error = payment.validateSync();
      expect(error).toBeUndefined();
    });

    it('should require orderId', () => {
      const data = { ...validPaymentData };
      delete data.orderId;
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.orderId).toBeDefined();
    });

    it('should require userId', () => {
      const data = { ...validPaymentData };
      delete data.userId;
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.userId).toBeDefined();
    });

    it('should require amount', () => {
      const data = { ...validPaymentData };
      delete data.amount;
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.amount).toBeDefined();
    });

    it('should not allow negative amount', () => {
      const data = { ...validPaymentData, amount: -50 };
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.amount).toBeDefined();
    });

    it('should allow zero amount', () => {
      const data = { ...validPaymentData, amount: 0 };
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeUndefined();
    });

    it('should require method', () => {
      const data = { ...validPaymentData };
      delete data.method;
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.method).toBeDefined();
    });

    it('should reject invalid method', () => {
      const data = { ...validPaymentData, method: 'bitcoin' };
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.method).toBeDefined();
    });
  });

  describe('Default Values', () => {
    it('should default currency to INR', () => {
      const data = { ...validPaymentData };
      delete data.currency;
      const payment = new Payment(data);
      expect(payment.currency).toBe('INR');
    });

    it('should default status to pending', () => {
      const payment = new Payment(validPaymentData);
      expect(payment.status).toBe('pending');
    });

    it('should default cardLast4 to null', () => {
      const payment = new Payment(validPaymentData);
      expect(payment.cardLast4).toBeNull();
    });

    it('should default failureReason to null', () => {
      const payment = new Payment(validPaymentData);
      expect(payment.failureReason).toBeNull();
    });

    it('should default refunds to empty array', () => {
      const payment = new Payment(validPaymentData);
      expect(payment.refunds).toEqual([]);
    });

    it('should default totalRefunded to 0', () => {
      const payment = new Payment(validPaymentData);
      expect(payment.totalRefunded).toBe(0);
    });
  });

  describe('Enum Validation', () => {
    it('should reject invalid status', () => {
      const data = { ...validPaymentData, status: 'invalid' };
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.status).toBeDefined();
    });

    it('should accept all valid status values', () => {
      const validStatuses = ['pending', 'processing', 'completed', 'failed', 'refunded'];
      validStatuses.forEach((status) => {
        const data = { ...validPaymentData, status };
        const payment = new Payment(data);
        const error = payment.validateSync();
        expect(error).toBeUndefined();
      });
    });

    it('should accept all valid method values', () => {
      const validMethods = ['card', 'upi', 'netbanking', 'wallet', 'cod'];
      validMethods.forEach((method) => {
        const data = { ...validPaymentData, method };
        const payment = new Payment(data);
        const error = payment.validateSync();
        expect(error).toBeUndefined();
      });
    });
  });

  describe('cardLast4 Validation', () => {
    it('should accept valid 4-digit cardLast4', () => {
      const data = { ...validPaymentData, cardLast4: '1234' };
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeUndefined();
    });

    it('should reject cardLast4 with less than 4 digits', () => {
      const data = { ...validPaymentData, cardLast4: '123' };
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.cardLast4).toBeDefined();
    });

    it('should reject cardLast4 with more than 4 digits', () => {
      const data = { ...validPaymentData, cardLast4: '12345' };
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.cardLast4).toBeDefined();
    });

    it('should reject cardLast4 with non-digit characters', () => {
      const data = { ...validPaymentData, cardLast4: 'abcd' };
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.cardLast4).toBeDefined();
    });

    it('should accept null cardLast4', () => {
      const data = { ...validPaymentData, cardLast4: null };
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeUndefined();
    });
  });

  describe('Refunds Sub-Schema', () => {
    it('should add a refund entry', () => {
      const payment = new Payment({
        ...validPaymentData,
        refunds: [
          {
            amount: 500,
            reason: 'Partial refund',
            status: 'completed',
          },
        ],
      });
      expect(payment.refunds).toHaveLength(1);
      expect(payment.refunds[0].amount).toBe(500);
      expect(payment.refunds[0].reason).toBe('Partial refund');
      expect(payment.refunds[0].status).toBe('completed');
    });

    it('should default refund status to pending', () => {
      const payment = new Payment({
        ...validPaymentData,
        refunds: [
          {
            amount: 500,
            reason: 'Test refund',
          },
        ],
      });
      expect(payment.refunds[0].status).toBe('pending');
    });

    it('should add createdAt to refund', () => {
      const payment = new Payment({
        ...validPaymentData,
        refunds: [
          {
            amount: 500,
            reason: 'Test refund',
          },
        ],
      });
      expect(payment.refunds[0].createdAt).toBeDefined();
    });

    it('should require refund amount', () => {
      const payment = new Payment({
        ...validPaymentData,
        refunds: [
          {
            reason: 'Missing amount',
          },
        ],
      });
      const error = payment.validateSync();
      expect(error).toBeDefined();
    });

    it('should require refund reason', () => {
      const payment = new Payment({
        ...validPaymentData,
        refunds: [
          {
            amount: 500,
          },
        ],
      });
      const error = payment.validateSync();
      expect(error).toBeDefined();
    });

    it('should not allow negative refund amount', () => {
      const payment = new Payment({
        ...validPaymentData,
        refunds: [
          {
            amount: -100,
            reason: 'Negative refund',
          },
        ],
      });
      const error = payment.validateSync();
      expect(error).toBeDefined();
    });
  });

  describe('Currency Handling', () => {
    it('should uppercase the currency', () => {
      const data = { ...validPaymentData, currency: 'inr' };
      const payment = new Payment(data);
      expect(payment.currency).toBe('INR');
    });

    it('should trim the currency', () => {
      const data = { ...validPaymentData, currency: '  USD  ' };
      const payment = new Payment(data);
      expect(payment.currency).toBe('USD');
    });
  });

  describe('Pre-save Hook', () => {
    it('should auto-generate transactionId on save', async () => {
      if (mongoose.connection.readyState !== 1) {
        return;
      }
      const payment = new Payment(validPaymentData);
      await payment.save();
      expect(payment.transactionId).toBeDefined();
      expect(payment.transactionId).toMatch(/^TXN-[A-F0-9]+-[A-F0-9]+$/);
    });

    it('should generate unique transaction IDs', async () => {
      if (mongoose.connection.readyState !== 1) {
        return;
      }
      const payment1 = new Payment(validPaymentData);
      const payment2 = new Payment(validPaymentData);
      await payment1.save();
      await payment2.save();
      expect(payment1.transactionId).not.toBe(payment2.transactionId);
    });
  });

  describe('Timestamps', () => {
    it('should have timestamps enabled', async () => {
      if (mongoose.connection.readyState !== 1) {
        return;
      }
      const payment = new Payment(validPaymentData);
      await payment.save();
      expect(payment.createdAt).toBeDefined();
      expect(payment.updatedAt).toBeDefined();
    });
  });

  describe('totalRefunded Validation', () => {
    it('should not allow negative totalRefunded', () => {
      const data = { ...validPaymentData, totalRefunded: -100 };
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.totalRefunded).toBeDefined();
    });

    it('should allow 0 totalRefunded', () => {
      const data = { ...validPaymentData, totalRefunded: 0 };
      const payment = new Payment(data);
      const error = payment.validateSync();
      expect(error).toBeUndefined();
    });
  });
});
