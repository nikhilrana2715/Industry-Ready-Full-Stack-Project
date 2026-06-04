/**
 * Auth Controller - Registration, Login, Token Refresh, Logout, Password Reset
 *
 * All handlers are wrapped with catchAsync for automatic error forwarding.
 */
const crypto = require('crypto');
const {
  catchAsync,
  createResponse,
  AppError,
  AuthenticationError,
  ConflictError,
  NotFoundError,
  logger,
} = require('../../../../packages/shared');
const User = require('../models/User');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../utils/jwt');

// Refresh-token cookie options
const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/',
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = catchAsync(async (req, res) => {
  const { firstName, lastName, email, password, phone } = req.body;

  // Check for existing user
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ConflictError('A user with this email already exists.');
  }

  // Create user
  const user = await User.create({ firstName, lastName, email, password, phone });

  // Generate tokens
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Set refresh token in httpOnly cookie
  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);

  logger.info('User registered successfully', { userId: user._id, email: user.email });

  res.status(201).json(
    createResponse(true, 'User registered successfully', {
      user: user.toSafeJSON(),
      accessToken,
      refreshToken,
    })
  );
});

/**
 * @desc    Login with email and password
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  // Fetch user with password field included
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AuthenticationError('Invalid email or password.');
  }

  if (!user.isActive) {
    throw new AuthenticationError('Your account has been deactivated. Please contact support.');
  }

  // Generate tokens
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Set refresh token in httpOnly cookie
  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);

  logger.info('User logged in', { userId: user._id, email: user.email });

  res.status(200).json(
    createResponse(true, 'Login successful', {
      user: user.toSafeJSON(),
      accessToken,
      refreshToken,
    })
  );
});

/**
 * @desc    Refresh access token using refresh token from cookie
 * @route   POST /api/auth/refresh-token
 * @access  Public (requires valid refresh-token cookie)
 */
const refreshTokenHandler = catchAsync(async (req, res) => {
  const token = req.cookies.refreshToken || req.body.refreshToken;

  if (!token) {
    throw new AuthenticationError('No refresh token provided.');
  }

  // Verify the refresh token
  const decoded = verifyRefreshToken(token);

  // Check user still exists
  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AuthenticationError('The user belonging to this token no longer exists.');
  }

  if (!user.isActive) {
    throw new AuthenticationError('Your account has been deactivated.');
  }

  // Issue new token pair
  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  res.cookie('refreshToken', newRefreshToken, REFRESH_COOKIE_OPTIONS);

  logger.info('Tokens refreshed', { userId: user._id });

  res.status(200).json(
    createResponse(true, 'Tokens refreshed successfully', {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    })
  );
});

/**
 * @desc    Logout – clear refresh token cookie
 * @route   POST /api/auth/logout
 * @access  Public
 */
const logout = catchAsync(async (_req, res) => {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  });

  res.status(200).json(createResponse(true, 'Logged out successfully'));
});

/**
 * @desc    Forgot password – generate reset token
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = catchAsync(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    throw new NotFoundError('No user found with this email address.');
  }

  // Generate reset token (un-hashed version sent to user)
  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  logger.info('Password reset token generated', { userId: user._id, email: user.email });

  // In production you would email the link. Here we return the token for API consumption.
  res.status(200).json(
    createResponse(true, 'Password reset token generated successfully', {
      resetToken,
      message: 'Use this token to reset your password via POST /api/auth/reset-password/:token',
    })
  );
});

/**
 * @desc    Reset password using token
 * @route   POST /api/auth/reset-password/:token
 * @access  Public
 */
const resetPassword = catchAsync(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  // Hash the token from the URL to match against DB
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    throw new AppError('Token is invalid or has expired.', 400);
  }

  // Set new password and clear reset fields
  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  // Issue new tokens
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);

  logger.info('Password reset successful', { userId: user._id });

  res.status(200).json(
    createResponse(true, 'Password reset successful', {
      user: user.toSafeJSON(),
      accessToken,
      refreshToken,
    })
  );
});

module.exports = {
  register,
  login,
  refreshToken: refreshTokenHandler,
  logout,
  forgotPassword,
  resetPassword,
};
