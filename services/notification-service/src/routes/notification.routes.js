const express = require('express');
const { param } = require('express-validator');
const { validateRequest } = require('../../../../packages/shared');
const { authenticate } = require('../middleware/auth');
const {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  deleteNotification,
} = require('../controllers/notificationController');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/notifications
 * @desc    Get current user's notifications (paginated)
 * @query   page, limit, isRead
 */
router.get('/', getMyNotifications);

/**
 * @route   GET /api/notifications/unread-count
 * @desc    Get count of unread notifications
 */
router.get('/unread-count', getUnreadCount);

/**
 * @route   PUT /api/notifications/read-all
 * @desc    Mark all notifications as read
 */
router.put('/read-all', markAllAsRead);

/**
 * @route   PUT /api/notifications/:id/read
 * @desc    Mark a single notification as read
 */
router.put(
  '/:id/read',
  [
    param('id').isMongoId().withMessage('Invalid notification ID'),
    validateRequest,
  ],
  markAsRead
);

/**
 * @route   DELETE /api/notifications/:id
 * @desc    Delete a notification
 */
router.delete(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid notification ID'),
    validateRequest,
  ],
  deleteNotification
);

module.exports = router;
