/**
 * User Controller - Profile management and admin user operations
 *
 * All handlers are wrapped with catchAsync for automatic error forwarding.
 */
const {
  catchAsync,
  createResponse,
  AppError,
  AuthenticationError,
  NotFoundError,
  logger,
  PAGINATION,
} = require('../../../../packages/shared');
const User = require('../models/User');

/**
 * @desc    Get current user's profile
 * @route   GET /api/users/profile
 * @access  Private
 */
const getProfile = catchAsync(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    throw new NotFoundError('User');
  }

  res.status(200).json(
    createResponse(true, 'Profile fetched successfully', { user: user.toSafeJSON() })
  );
});

/**
 * @desc    Update current user's profile (name, phone, avatar)
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateProfile = catchAsync(async (req, res) => {
  // Only allow specific fields to be updated
  const allowedFields = ['firstName', 'lastName', 'phone', 'avatar', 'addresses'];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    throw new NotFoundError('User');
  }

  logger.info('Profile updated', { userId: user._id });

  res.status(200).json(
    createResponse(true, 'Profile updated successfully', { user: user.toSafeJSON() })
  );
});

/**
 * @desc    Change current user's password
 * @route   PUT /api/users/change-password
 * @access  Private
 */
const updatePassword = catchAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  // Get user with password
  const user = await User.findById(req.user._id).select('+password');

  if (!user) {
    throw new NotFoundError('User');
  }

  // Verify current password
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AuthenticationError('Current password is incorrect.');
  }

  // Set new password (pre-save hook will hash it)
  user.password = newPassword;
  await user.save();

  logger.info('Password changed', { userId: user._id });

  res.status(200).json(
    createResponse(true, 'Password updated successfully')
  );
});

/**
 * @desc    Get all users (admin only) with pagination
 * @route   GET /api/users
 * @access  Private/Admin
 */
const getAllUsers = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page, 10) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(
    parseInt(req.query.limit, 10) || PAGINATION.DEFAULT_LIMIT,
    PAGINATION.MAX_LIMIT
  );
  const skip = (page - 1) * limit;

  // Optional filters
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  if (req.query.search) {
    const searchRegex = new RegExp(req.query.search, 'i');
    filter.$or = [
      { firstName: searchRegex },
      { lastName: searchRegex },
      { email: searchRegex },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
    User.countDocuments(filter),
  ]);

  const safeUsers = users.map((u) => u.toSafeJSON());

  res.status(200).json(
    createResponse(true, 'Users fetched successfully', { users: safeUsers }, {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    })
  );
});

/**
 * @desc    Get a single user by ID (admin only)
 * @route   GET /api/users/:id
 * @access  Private/Admin
 */
const getUserById = catchAsync(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    throw new NotFoundError('User');
  }

  res.status(200).json(
    createResponse(true, 'User fetched successfully', { user: user.toSafeJSON() })
  );
});

/**
 * @desc    Delete (soft-delete) a user by ID (admin only)
 * @route   DELETE /api/users/:id
 * @access  Private/Admin
 */
const deleteUser = catchAsync(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    throw new NotFoundError('User');
  }

  // Prevent deleting yourself
  if (user._id.toString() === req.user._id.toString()) {
    throw new AppError('You cannot deactivate your own account via this endpoint.', 400);
  }

  // Soft delete – mark as inactive
  user.isActive = false;
  await user.save({ validateBeforeSave: false });

  logger.info('User soft-deleted', { userId: user._id, deletedBy: req.user._id });

  res.status(200).json(
    createResponse(true, 'User deactivated successfully', { user: user.toSafeJSON() })
  );
});

module.exports = {
  getProfile,
  updateProfile,
  updatePassword,
  getAllUsers,
  getUserById,
  deleteUser,
};
