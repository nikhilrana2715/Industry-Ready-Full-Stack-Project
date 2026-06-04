const Review = require('../models/Review');
const Product = require('../models/Product');
const {
  catchAsync,
  createResponse,
  AppError,
  NotFoundError,
  AuthorizationError,
  ConflictError,
  PAGINATION,
  logger,
} = require('../../../../packages/shared');

/**
 * @desc    Get all reviews for a product (paginated)
 * @route   GET /api/reviews/product/:productId
 * @access  Public
 */
const getProductReviews = catchAsync(async (req, res) => {
  const { productId } = req.params;
  const page = Math.max(1, parseInt(req.query.page, 10) || PAGINATION.DEFAULT_PAGE);
  const limit = Math.min(
    parseInt(req.query.limit, 10) || PAGINATION.DEFAULT_LIMIT,
    PAGINATION.MAX_LIMIT
  );
  const skip = (page - 1) * limit;
  const sort = req.query.sort || '-createdAt';

  // Verify product exists
  const productExists = await Product.findById(productId).select('_id').lean();
  if (!productExists) {
    throw new NotFoundError('Product');
  }

  const [reviews, total] = await Promise.all([
    Review.find({ productId })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments({ productId }),
  ]);

  const totalPages = Math.ceil(total / limit);

  res.status(200).json(
    createResponse(true, 'Reviews retrieved successfully', reviews, {
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    })
  );
});

/**
 * @desc    Add a review to a product (one per user per product)
 * @route   POST /api/reviews/product/:productId
 * @access  Private (authenticated users)
 */
const addReview = catchAsync(async (req, res) => {
  const { productId } = req.params;
  const { rating, title, comment } = req.body;

  // Verify product exists and is active
  const product = await Product.findById(productId).select('_id status').lean();
  if (!product) {
    throw new NotFoundError('Product');
  }
  if (product.status !== 'active') {
    throw new AppError('Cannot review an inactive product', 400);
  }

  // Check if user already reviewed this product
  const existingReview = await Review.findOne({
    productId,
    userId: req.user.id,
  });
  if (existingReview) {
    throw new ConflictError('You have already reviewed this product. Use PUT to update your review.');
  }

  const review = await Review.create({
    productId,
    userId: req.user.id,
    userName: req.user.name || 'Anonymous',
    rating,
    title,
    comment,
  });

  // Recalculate product average rating
  await Review.calcAverageRating(productId);

  logger.info('Review added', {
    reviewId: review._id,
    productId,
    userId: req.user.id,
    rating,
  });

  res.status(201).json(
    createResponse(true, 'Review added successfully', review)
  );
});

/**
 * @desc    Update own review
 * @route   PUT /api/reviews/:id
 * @access  Private (review owner only)
 */
const updateReview = catchAsync(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    throw new NotFoundError('Review');
  }

  // Only the review owner can update
  if (review.userId !== req.user.id) {
    throw new AuthorizationError('You can only update your own reviews');
  }

  // Update allowed fields
  const { rating, title, comment } = req.body;
  if (rating !== undefined) review.rating = rating;
  if (title !== undefined) review.title = title;
  if (comment !== undefined) review.comment = comment;

  await review.save();

  // Recalculate product average rating
  await Review.calcAverageRating(review.productId);

  logger.info('Review updated', {
    reviewId: review._id,
    productId: review.productId,
    userId: req.user.id,
  });

  res.status(200).json(
    createResponse(true, 'Review updated successfully', review)
  );
});

/**
 * @desc    Delete a review (own review or admin)
 * @route   DELETE /api/reviews/:id
 * @access  Private (review owner or admin)
 */
const deleteReview = catchAsync(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    throw new NotFoundError('Review');
  }

  // Only the owner or admin can delete
  if (review.userId !== req.user.id && req.user.role !== 'admin') {
    throw new AuthorizationError('You can only delete your own reviews');
  }

  const productId = review.productId;

  await Review.findByIdAndDelete(req.params.id);

  // Recalculate product average rating
  await Review.calcAverageRating(productId);

  logger.info('Review deleted', {
    reviewId: req.params.id,
    productId,
    deletedBy: req.user.id,
  });

  res.status(200).json(
    createResponse(true, 'Review deleted successfully')
  );
});

module.exports = {
  getProductReviews,
  addReview,
  updateReview,
  deleteReview,
};
