const mongoose = require('mongoose');
const { NOTIFICATION_TYPES } = require('../../../../packages/shared');

/**
 * Notification Schema
 * Stores in-app notifications and tracks email delivery status
 */
const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'User ID is required'],
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Notification type is required'],
      enum: {
        values: Object.values(NOTIFICATION_TYPES),
        message: 'Invalid notification type: {VALUE}',
      },
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
    channel: {
      type: String,
      enum: {
        values: ['email', 'in_app', 'both'],
        message: 'Channel must be email, in_app, or both',
      },
      default: 'both',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound indexes for efficient queries
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1 });

/**
 * Pre-save hook: clear readAt if marking as unread
 */
notificationSchema.pre('save', function (next) {
  if (this.isModified('isRead')) {
    this.readAt = this.isRead ? new Date() : null;
  }
  next();
});

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
