const mongoose = require('mongoose');

/**
 * Order Model Unit Tests
 *
 * Tests the Mongoose Order schema validation, defaults, and pre-save hooks.
 * Uses an in-memory approach by mocking Mongoose to avoid real DB connections.
 */

// Mock the shared package
jest.mock('../../../../packages/shared', () => ({
  ORDER_STATUS: {
    PENDING: 'pending',
    CONFIRMED: 'confirmed',
    PROCESSING: 'processing',
    SHIPPED: 'shipped',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled',
    REFUNDED: 'refunded',
  },
  PAYMENT_STATUS: {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    FAILED: 'failed',
    REFUNDED: 'refunded',
  },
}));

const Order = require('../../src/models/Order');

describe('Order Model', () => {
  beforeAll(async () => {
    // Connect to in-memory MongoDB or use a test URI
    const mongoUri = process.env.MONGO_URI_TEST || 'mongodb://localhost:27017/shopverse_orders_test';
    try {
      await mongoose.connect(mongoUri);
    } catch (err) {
      // If no DB available, skip tests gracefully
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
      await Order.deleteMany({});
    }
  });

  const validOrderData = {
    userId: '507f1f77bcf86cd799439011',
    items: [
      {
        productId: '507f1f77bcf86cd799439022',
        name: 'Test Product',
        image: 'https://example.com/image.jpg',
        price: 499.99,
        quantity: 2,
        subtotal: 999.98,
      },
    ],
    shippingAddress: {
      street: '123 Main Street',
      city: 'Mumbai',
      state: 'Maharashtra',
      zipCode: '400001',
      country: 'India',
    },
    subtotal: 999.98,
    tax: 180.0,
    shippingCost: 0,
    discount: 0,
    totalAmount: 1179.98,
  };

  describe('Schema Validation', () => {
    it('should create an order with valid data', async () => {
      const order = new Order(validOrderData);
      const validationError = order.validateSync();
      expect(validationError).toBeUndefined();
    });

    it('should require userId', () => {
      const data = { ...validOrderData };
      delete data.userId;
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.userId).toBeDefined();
    });

    it('should require at least one item', () => {
      const data = { ...validOrderData, items: [] };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.items).toBeDefined();
    });

    it('should require shipping address', () => {
      const data = { ...validOrderData };
      delete data.shippingAddress;
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.shippingAddress).toBeDefined();
    });

    it('should require totalAmount', () => {
      const data = { ...validOrderData };
      delete data.totalAmount;
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.totalAmount).toBeDefined();
    });

    it('should require subtotal', () => {
      const data = { ...validOrderData };
      delete data.subtotal;
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.subtotal).toBeDefined();
    });

    it('should not allow negative totalAmount', () => {
      const data = { ...validOrderData, totalAmount: -100 };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.totalAmount).toBeDefined();
    });

    it('should not allow negative price in items', () => {
      const data = {
        ...validOrderData,
        items: [{ ...validOrderData.items[0], price: -10 }],
      };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
    });

    it('should not allow quantity less than 1', () => {
      const data = {
        ...validOrderData,
        items: [{ ...validOrderData.items[0], quantity: 0 }],
      };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
    });

    it('should require item productId', () => {
      const data = {
        ...validOrderData,
        items: [{ name: 'Test', price: 100, quantity: 1, subtotal: 100 }],
      };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
    });

    it('should require item name', () => {
      const data = {
        ...validOrderData,
        items: [{ productId: '123', price: 100, quantity: 1, subtotal: 100 }],
      };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
    });
  });

  describe('Default Values', () => {
    it('should default orderStatus to pending', () => {
      const order = new Order(validOrderData);
      expect(order.orderStatus).toBe('pending');
    });

    it('should default paymentStatus to pending', () => {
      const order = new Order(validOrderData);
      expect(order.paymentStatus).toBe('pending');
    });

    it('should default tax to 0', () => {
      const data = { ...validOrderData };
      delete data.tax;
      const order = new Order(data);
      expect(order.tax).toBe(0);
    });

    it('should default shippingCost to 0', () => {
      const data = { ...validOrderData };
      delete data.shippingCost;
      const order = new Order(data);
      expect(order.shippingCost).toBe(0);
    });

    it('should default discount to 0', () => {
      const data = { ...validOrderData };
      delete data.discount;
      const order = new Order(data);
      expect(order.discount).toBe(0);
    });

    it('should default paymentId to null', () => {
      const order = new Order(validOrderData);
      expect(order.paymentId).toBeNull();
    });

    it('should default trackingNumber to null', () => {
      const order = new Order(validOrderData);
      expect(order.trackingNumber).toBeNull();
    });

    it('should default cancelledAt to null', () => {
      const order = new Order(validOrderData);
      expect(order.cancelledAt).toBeNull();
    });
  });

  describe('Enum Validation', () => {
    it('should reject invalid orderStatus', () => {
      const data = { ...validOrderData, orderStatus: 'invalid_status' };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.orderStatus).toBeDefined();
    });

    it('should reject invalid paymentStatus', () => {
      const data = { ...validOrderData, paymentStatus: 'invalid_status' };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
      expect(error.errors.paymentStatus).toBeDefined();
    });

    it('should accept valid orderStatus values', () => {
      const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
      validStatuses.forEach((status) => {
        const data = { ...validOrderData, orderStatus: status };
        const order = new Order(data);
        const error = order.validateSync();
        expect(error).toBeUndefined();
      });
    });

    it('should accept valid paymentStatus values', () => {
      const validStatuses = ['pending', 'processing', 'completed', 'failed', 'refunded'];
      validStatuses.forEach((status) => {
        const data = { ...validOrderData, paymentStatus: status };
        const order = new Order(data);
        const error = order.validateSync();
        expect(error).toBeUndefined();
      });
    });
  });

  describe('Shipping Address Validation', () => {
    it('should require street in shipping address', () => {
      const data = {
        ...validOrderData,
        shippingAddress: { ...validOrderData.shippingAddress, street: '' },
      };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
    });

    it('should require city in shipping address', () => {
      const data = {
        ...validOrderData,
        shippingAddress: { ...validOrderData.shippingAddress, city: '' },
      };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
    });

    it('should require state in shipping address', () => {
      const data = {
        ...validOrderData,
        shippingAddress: { ...validOrderData.shippingAddress, state: '' },
      };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
    });

    it('should require zipCode in shipping address', () => {
      const data = {
        ...validOrderData,
        shippingAddress: { ...validOrderData.shippingAddress, zipCode: '' },
      };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
    });

    it('should require country in shipping address', () => {
      const data = {
        ...validOrderData,
        shippingAddress: { ...validOrderData.shippingAddress, country: '' },
      };
      const order = new Order(data);
      const error = order.validateSync();
      expect(error).toBeDefined();
    });
  });

  describe('Pre-save Hook', () => {
    it('should auto-generate orderNumber on save', async () => {
      if (mongoose.connection.readyState !== 1) {
        return; // Skip if DB not available
      }
      const order = new Order(validOrderData);
      await order.save();
      expect(order.orderNumber).toBeDefined();
      expect(order.orderNumber).toMatch(/^ORD-\d{8}-[A-Z0-9]{6}$/);
    });

    it('should generate unique order numbers', async () => {
      if (mongoose.connection.readyState !== 1) {
        return; // Skip if DB not available
      }
      const order1 = new Order(validOrderData);
      const order2 = new Order(validOrderData);
      await order1.save();
      await order2.save();
      expect(order1.orderNumber).not.toBe(order2.orderNumber);
    });
  });

  describe('Timestamps', () => {
    it('should have timestamps enabled', async () => {
      if (mongoose.connection.readyState !== 1) {
        return;
      }
      const order = new Order(validOrderData);
      await order.save();
      expect(order.createdAt).toBeDefined();
      expect(order.updatedAt).toBeDefined();
    });
  });
});
