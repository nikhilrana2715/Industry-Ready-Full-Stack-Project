const Notification = require('../models/Notification');
const {
  catchAsync,
  createResponse,
  NotFoundError,
  AuthorizationError,
  PAGINATION,
} = require('../../../../packages/shared');

/**
 * @desc    Get current user's notifications with pagination and optional read filter
 * @route   GET /api/notifications
 * @access  Private
 * @query   page, limit, isRead (true/false)
 */
const getMyNotifications = catchAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || PAGINATION.DEFAULT_PAGE);
  const limit = Math.min(
    PAGINATION.MAX_LIMIT,
    Math.max(1, parseInt(req.query.limit, 10) || PAGINATION.DEFAULT_LIMIT)
  );
  const skip = (page - 1) * limit;

  // Build filter
  const filter = { userId: req.user.id };
  if (req.query.isRead !== undefined) {
    filter.isRead = req.query.isRead === 'true';
  }

  // Execute query with pagination
  const [notifications, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  res.status(200).json(
    createResponse(true, 'Notifications retrieved successfully', notifications, {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    })
  );
});

/**
 * @desc    Mark a single notification as read
 * @route   PUT /api/notifications/:id/read
 * @access  Private
 */
const markAsRead = catchAsync(async (req, res) => {
  const notification = await Notification.findById(req.params.id);

  if (!notification) {
    throw new NotFoundError('Notification');
  }

  // Ensure the notification belongs to the current user
  if (notification.userId.toString() !== req.user.id) {
    throw new AuthorizationError('You can only mark your own notifications as read');
  }

  notification.isRead = true;
  notification.readAt = new Date();
  await notification.save();

  res.status(200).json(
    createResponse(true, 'Notification marked as read', notification)
  );
});

/**
 * @desc    Mark all of current user's notifications as read
 * @route   PUT /api/notifications/read-all
 * @access  Private
 */
const markAllAsRead = catchAsync(async (req, res) => {
  const result = await Notification.updateMany(
    { userId: req.user.id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  res.status(200).json(
    createResponse(true, 'All notifications marked as read', {
      modifiedCount: result.modifiedCount,
    })
  );
});

/**
 * @desc    Get count of unread notifications for current user
 * @route   GET /api/notifications/unread-count
 * @access  Private
 */
const getUnreadCount = catchAsync(async (req, res) => {
  const count = await Notification.countDocuments({
    userId: req.user.id,
    isRead: false,
  });

  res.status(200).json(
    createResponse(true, 'Unread count retrieved successfully', { count })
  );
});

/**
 * @desc    Delete a notification belonging to the current user
 * @route   DELETE /api/notifications/:id
 * @access  Private
 */
const deleteNotification = catchAsync(async (req, res) => {
  const notification = await Notification.findById(req.params.id);

  if (!notification) {
    throw new NotFoundError('Notification');
  }

  // Ensure ownership
  if (notification.userId.toString() !== req.user.id) {
    throw new AuthorizationError('You can only delete your own notifications');
  }

  await Notification.findByIdAndDelete(req.params.id);

  res.status(200).json(
    createResponse(true, 'Notification deleted successfully')
  );
});

module.exports = {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  deleteNotification,
};
