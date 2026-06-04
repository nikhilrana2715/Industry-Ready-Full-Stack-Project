/**
 * Unit tests for Notification Service
 * Tests controllers, model validations, and event handlers
 */

// Mock dependencies before requiring modules
jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => ({
    connect: jest.fn().mockResolvedValue(undefined),
    subscribe: jest.fn().mockResolvedValue(undefined),
    unsubscribe: jest.fn().mockResolvedValue(undefined),
    quit: jest.fn().mockResolvedValue(undefined),
    on: jest.fn(),
  }));
});

jest.mock('nodemailer', () => ({
  createTransport: jest.fn().mockReturnValue({
    sendMail: jest.fn().mockResolvedValue({ messageId: 'test-msg-id' }),
    verify: jest.fn().mockResolvedValue(true),
  }),
  createTestAccount: jest.fn().mockResolvedValue({
    user: 'test@ethereal.email',
    pass: 'testpass',
  }),
  getTestMessageUrl: jest.fn().mockReturnValue('https://ethereal.email/message/test'),
}));

jest.mock('jsonwebtoken', () => ({
  verify: jest.fn(),
}));

jest.mock('../../../../packages/shared', () => {
  const original = jest.requireActual('../../../../packages/shared');
  return {
    ...original,
    catchAsync: (fn) => fn,
  };
});


const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

// Set env vars before requiring app
process.env.JWT_SECRET = 'test-secret-key';
process.env.NODE_ENV = 'test';

// ──────────────────────────────────────────────
// Setup & Teardown
// ──────────────────────────────────────────────

beforeAll(async () => {
  const uri = process.env.MONGO_URI_TEST || 'mongodb://localhost:27017/shopverse_notifications_test';
  await mongoose.connect(uri);
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.db.dropDatabase();
    await mongoose.connection.close();
  }
});

afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      await collections[key].deleteMany({});
    }
  }
});


// ──────────────────────────────────────────────
// Model Tests
// ──────────────────────────────────────────────

describe('Notification Model', () => {
  const Notification = require('../../src/models/Notification');

  const validNotification = {
    userId: new mongoose.Types.ObjectId(),
    type: 'welcome',
    title: 'Welcome!',
    message: 'Welcome to ShopVerse',
    channel: 'both',
  };

  it('should create a notification with valid data', async () => {
    const notification = await Notification.create(validNotification);

    expect(notification._id).toBeDefined();
    expect(notification.userId.toString()).toBe(validNotification.userId.toString());
    expect(notification.type).toBe('welcome');
    expect(notification.title).toBe('Welcome!');
    expect(notification.message).toBe('Welcome to ShopVerse');
    expect(notification.isRead).toBe(false);
    expect(notification.readAt).toBeNull();
    expect(notification.channel).toBe('both');
    expect(notification.createdAt).toBeDefined();
    expect(notification.updatedAt).toBeDefined();
  });

  it('should fail if userId is missing', async () => {
    const notif = { ...validNotification };
    delete notif.userId;

    await expect(Notification.create(notif)).rejects.toThrow();
  });

  it('should fail if type is missing', async () => {
    const notif = { ...validNotification };
    delete notif.type;

    await expect(Notification.create(notif)).rejects.toThrow();
  });

  it('should fail if type is invalid', async () => {
    const notif = { ...validNotification, type: 'invalid_type' };

    await expect(Notification.create(notif)).rejects.toThrow();
  });

  it('should fail if title is missing', async () => {
    const notif = { ...validNotification };
    delete notif.title;

    await expect(Notification.create(notif)).rejects.toThrow();
  });

  it('should fail if message is missing', async () => {
    const notif = { ...validNotification };
    delete notif.message;

    await expect(Notification.create(notif)).rejects.toThrow();
  });

  it('should default isRead to false', async () => {
    const notification = await Notification.create(validNotification);
    expect(notification.isRead).toBe(false);
  });

  it('should default channel to both', async () => {
    const notif = { ...validNotification };
    delete notif.channel;

    const notification = await Notification.create(notif);
    expect(notification.channel).toBe('both');
  });

  it('should set readAt when marking as read via save', async () => {
    const notification = await Notification.create(validNotification);
    expect(notification.readAt).toBeNull();

    notification.isRead = true;
    await notification.save();

    expect(notification.readAt).toBeInstanceOf(Date);
  });

  it('should store extra data in the data field', async () => {
    const notif = { ...validNotification, data: { orderId: 'ORD-123', amount: 99.99 } };
    const notification = await Notification.create(notif);

    expect(notification.data).toBeDefined();
    expect(notification.data.orderId).toBe('ORD-123');
    expect(notification.data.amount).toBe(99.99);
  });

  it('should reject invalid channel values', async () => {
    const notif = { ...validNotification, channel: 'sms' };

    await expect(Notification.create(notif)).rejects.toThrow();
  });
});

// ──────────────────────────────────────────────
// Controller Tests
// ──────────────────────────────────────────────

describe('Notification Controller', () => {
  const Notification = require('../../src/models/Notification');
  const {
    getMyNotifications,
    markAsRead,
    markAllAsRead,
    getUnreadCount,
    deleteNotification,
  } = require('../../src/controllers/notificationController');

  const userId = new mongoose.Types.ObjectId();
  const otherUserId = new mongoose.Types.ObjectId();

  // Helper to create a mock Express request/response
  const mockReqRes = (overrides = {}) => {
    const req = {
      user: { id: userId.toString() },
      params: {},
      query: {},
      ...overrides,
    };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    const next = jest.fn();
    return { req, res, next };
  };

  const seedNotifications = async (count = 5, extra = {}) => {
    const notifs = [];
    for (let i = 0; i < count; i++) {
      notifs.push({
        userId,
        type: 'welcome',
        title: `Notification ${i + 1}`,
        message: `Message ${i + 1}`,
        isRead: i < 2, // first 2 are read
        readAt: i < 2 ? new Date() : null,
        ...extra,
      });
    }
    return Notification.insertMany(notifs);
  };

  describe('getMyNotifications', () => {
    it('should return paginated notifications for the user', async () => {
      await seedNotifications(5);
      const { req, res } = mockReqRes();

      await getMyNotifications(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      const response = res.json.mock.calls[0][0];
      expect(response.success).toBe(true);
      expect(response.data).toHaveLength(5);
      expect(response.meta.total).toBe(5);
    });

    it('should filter by isRead=true', async () => {
      await seedNotifications(5);
      const { req, res } = mockReqRes({ query: { isRead: 'true' } });

      await getMyNotifications(req, res);

      const response = res.json.mock.calls[0][0];
      expect(response.data).toHaveLength(2);
      response.data.forEach((n) => expect(n.isRead).toBe(true));
    });

    it('should filter by isRead=false', async () => {
      await seedNotifications(5);
      const { req, res } = mockReqRes({ query: { isRead: 'false' } });

      await getMyNotifications(req, res);

      const response = res.json.mock.calls[0][0];
      expect(response.data).toHaveLength(3);
      response.data.forEach((n) => expect(n.isRead).toBe(false));
    });

    it('should respect page and limit params', async () => {
      await seedNotifications(15);
      const { req, res } = mockReqRes({ query: { page: '2', limit: '5' } });

      await getMyNotifications(req, res);

      const response = res.json.mock.calls[0][0];
      expect(response.data).toHaveLength(5);
      expect(response.meta.page).toBe(2);
      expect(response.meta.totalPages).toBe(3);
      expect(response.meta.hasNextPage).toBe(true);
      expect(response.meta.hasPrevPage).toBe(true);
    });

    it('should not return notifications from other users', async () => {
      await seedNotifications(3);
      await Notification.create({
        userId: otherUserId,
        type: 'welcome',
        title: 'Other user',
        message: 'Not mine',
      });

      const { req, res } = mockReqRes();
      await getMyNotifications(req, res);

      const response = res.json.mock.calls[0][0];
      expect(response.data).toHaveLength(3);
    });
  });

  describe('markAsRead', () => {
    it('should mark a notification as read', async () => {
      const notif = await Notification.create({
        userId,
        type: 'welcome',
        title: 'Test',
        message: 'Test msg',
      });

      const { req, res } = mockReqRes({ params: { id: notif._id.toString() } });
      await markAsRead(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      const response = res.json.mock.calls[0][0];
      expect(response.data.isRead).toBe(true);
      expect(response.data.readAt).toBeDefined();
    });

    it('should throw NotFoundError for non-existent notification', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const { req, res, next } = mockReqRes({ params: { id: fakeId.toString() } });

      await expect(markAsRead(req, res, next)).rejects.toThrow('Notification not found');
    });

    it('should throw AuthorizationError for other user\'s notification', async () => {
      const notif = await Notification.create({
        userId: otherUserId,
        type: 'welcome',
        title: 'Other',
        message: 'Other msg',
      });

      const { req, res, next } = mockReqRes({ params: { id: notif._id.toString() } });

      await expect(markAsRead(req, res, next)).rejects.toThrow(
        'You can only mark your own notifications as read'
      );
    });
  });

  describe('markAllAsRead', () => {
    it('should mark all unread notifications as read', async () => {
      await seedNotifications(5); // 2 read, 3 unread
      const { req, res } = mockReqRes();

      await markAllAsRead(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      const response = res.json.mock.calls[0][0];
      expect(response.data.modifiedCount).toBe(3);

      // Verify in DB
      const unreadCount = await Notification.countDocuments({ userId, isRead: false });
      expect(unreadCount).toBe(0);
    });
  });

  describe('getUnreadCount', () => {
    it('should return the correct unread count', async () => {
      await seedNotifications(5); // 2 read, 3 unread
      const { req, res } = mockReqRes();

      await getUnreadCount(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      const response = res.json.mock.calls[0][0];
      expect(response.data.count).toBe(3);
    });

    it('should return 0 when all are read', async () => {
      await seedNotifications(3, { isRead: true, readAt: new Date() });
      const { req, res } = mockReqRes();

      await getUnreadCount(req, res);

      const response = res.json.mock.calls[0][0];
      expect(response.data.count).toBe(0);
    });
  });

  describe('deleteNotification', () => {
    it('should delete the user\'s notification', async () => {
      const notif = await Notification.create({
        userId,
        type: 'welcome',
        title: 'Delete me',
        message: 'Should be deleted',
      });

      const { req, res } = mockReqRes({ params: { id: notif._id.toString() } });
      await deleteNotification(req, res);

      expect(res.status).toHaveBeenCalledWith(200);

      const found = await Notification.findById(notif._id);
      expect(found).toBeNull();
    });

    it('should throw NotFoundError for non-existent notification', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const { req, res, next } = mockReqRes({ params: { id: fakeId.toString() } });

      await expect(deleteNotification(req, res, next)).rejects.toThrow('Notification not found');
    });

    it('should throw AuthorizationError for other user\'s notification', async () => {
      const notif = await Notification.create({
        userId: otherUserId,
        type: 'welcome',
        title: 'Other',
        message: 'Not mine',
      });

      const { req, res, next } = mockReqRes({ params: { id: notif._id.toString() } });

      await expect(deleteNotification(req, res, next)).rejects.toThrow(
        'You can only delete your own notifications'
      );
    });
  });
});

// ──────────────────────────────────────────────
// Auth Middleware Tests
// ──────────────────────────────────────────────

describe('Auth Middleware', () => {
  const { authenticate } = require('../../src/middleware/auth');

  it('should reject requests without Authorization header', () => {
    const req = { headers: {} };
    const res = {};
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Access denied. No token provided.' })
    );
  });

  it('should reject requests with malformed Authorization header', () => {
    const req = { headers: { authorization: 'NotBearer token' } };
    const res = {};
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Access denied. No token provided.' })
    );
  });

  it('should attach user to request on valid token', () => {
    const payload = { id: 'user123', email: 'test@test.com', role: 'customer' };
    jwt.verify.mockReturnValue(payload);

    const req = { headers: { authorization: 'Bearer valid-token' } };
    const res = {};
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({
      id: 'user123',
      email: 'test@test.com',
      role: 'customer',
    });
  });

  it('should handle invalid token errors', () => {
    jwt.verify.mockImplementation(() => {
      const err = new Error('invalid');
      err.name = 'JsonWebTokenError';
      throw err;
    });

    const req = { headers: { authorization: 'Bearer invalid-token' } };
    const res = {};
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Invalid token. Please log in again.' })
    );
  });

  it('should handle expired token errors', () => {
    jwt.verify.mockImplementation(() => {
      const err = new Error('expired');
      err.name = 'TokenExpiredError';
      throw err;
    });

    const req = { headers: { authorization: 'Bearer expired-token' } };
    const res = {};
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Token has expired. Please log in again.' })
    );
  });
});

// ──────────────────────────────────────────────
// Email Service Tests
// ──────────────────────────────────────────────

describe('Email Service', () => {
  const { sendEmail, sendTemplatedEmail, templates } = require('../../src/services/emailService');

  it('should send an email successfully', async () => {
    const result = await sendEmail('test@example.com', 'Test Subject', '<p>Test</p>');
    expect(result).toBeDefined();
    expect(result.messageId).toBe('test-msg-id');
  });

  it('should have all required templates', () => {
    expect(templates.welcome).toBeDefined();
    expect(templates.orderConfirmation).toBeDefined();
    expect(templates.orderShipped).toBeDefined();
    expect(templates.paymentSuccess).toBeDefined();
    expect(templates.paymentFailed).toBeDefined();
    expect(templates.passwordReset).toBeDefined();
    expect(templates.orderCancelled).toBeDefined();
    expect(templates.paymentRefunded).toBeDefined();
  });

  it('should generate welcome template with correct subject', () => {
    const { subject, html } = templates.welcome({ name: 'John', email: 'john@test.com' });
    expect(subject).toContain('Welcome');
    expect(html).toContain('John');
    expect(html).toContain('john@test.com');
  });

  it('should generate order confirmation template', () => {
    const { subject, html } = templates.orderConfirmation({
      orderId: 'ORD-001',
      totalAmount: 49.99,
      itemCount: 3,
    });
    expect(subject).toContain('ORD-001');
    expect(html).toContain('49.99');
  });

  it('should generate payment failed template', () => {
    const { subject, html } = templates.paymentFailed({
      orderId: 'ORD-002',
      amount: 99.99,
      reason: 'Insufficient funds',
    });
    expect(subject).toContain('Payment Failed');
    expect(html).toContain('Insufficient funds');
  });

  it('should return null for unknown template name', async () => {
    const result = await sendTemplatedEmail('test@example.com', 'nonExistent', {});
    expect(result).toBeNull();
  });
});

// ──────────────────────────────────────────────
// Event Handler Tests
// ──────────────────────────────────────────────

describe('Event Handlers', () => {
  const Notification = require('../../src/models/Notification');
  const {
    handleUserRegistered,
    handleOrderCreated,
    handleOrderCancelled,
    handlePaymentProcessed,
    handlePaymentFailed,
    handlePaymentRefunded,
  } = require('../../src/events/subscriber');

  const userId = new mongoose.Types.ObjectId().toString();

  it('should create in-app notification on user.registered', async () => {
    await handleUserRegistered({
      userId,
      name: 'Jane Doe',
      email: 'jane@example.com',
    });

    const notifs = await Notification.find({ userId });
    expect(notifs).toHaveLength(1);
    expect(notifs[0].type).toBe('welcome');
    expect(notifs[0].title).toContain('Welcome');
  });

  it('should create in-app notification on order.created', async () => {
    await handleOrderCreated({
      userId,
      email: 'user@example.com',
      orderId: 'ORD-100',
      totalAmount: 150.0,
      itemCount: 2,
    });

    const notifs = await Notification.find({ userId });
    expect(notifs).toHaveLength(1);
    expect(notifs[0].type).toBe('order_placed');
    expect(notifs[0].message).toContain('ORD-100');
  });

  it('should create in-app notification on order.cancelled', async () => {
    await handleOrderCancelled({
      userId,
      email: 'user@example.com',
      orderId: 'ORD-200',
      reason: 'Customer request',
    });

    const notifs = await Notification.find({ userId });
    expect(notifs).toHaveLength(1);
    expect(notifs[0].type).toBe('order_cancelled');
    expect(notifs[0].message).toContain('Customer request');
  });

  it('should create in-app notification on payment.processed', async () => {
    await handlePaymentProcessed({
      userId,
      email: 'user@example.com',
      orderId: 'ORD-300',
      amount: 75.5,
      transactionId: 'TXN-001',
    });

    const notifs = await Notification.find({ userId });
    expect(notifs).toHaveLength(1);
    expect(notifs[0].type).toBe('payment_success');
  });

  it('should create in-app notification on payment.failed', async () => {
    await handlePaymentFailed({
      userId,
      email: 'user@example.com',
      orderId: 'ORD-400',
      amount: 30.0,
      reason: 'Card declined',
    });

    const notifs = await Notification.find({ userId });
    expect(notifs).toHaveLength(1);
    expect(notifs[0].type).toBe('payment_failed');
    expect(notifs[0].message).toContain('Card declined');
  });

  it('should create in-app notification on payment.refunded', async () => {
    await handlePaymentRefunded({
      userId,
      email: 'user@example.com',
      orderId: 'ORD-500',
      refundAmount: 45.0,
      transactionId: 'TXN-REF-001',
    });

    const notifs = await Notification.find({ userId });
    expect(notifs).toHaveLength(1);
    expect(notifs[0].type).toBe('payment_refunded');
    expect(notifs[0].message).toContain('45.00');
  });
});
