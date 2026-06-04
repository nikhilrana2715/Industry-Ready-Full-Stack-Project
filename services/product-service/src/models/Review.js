const mongoose = require('mongoose');

/**
 * Review Schema
 * Represents a product review from a user
 */
const reviewSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product ID is required'],
      index: true,
    },
    userId: {
      type: String,
      required: [true, 'User ID is required'],
    },
    userName: {
      type: String,
      default: 'Anonymous',
      trim: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
    },
    title: {
      type: String,
      trim: true,
      maxlength: [200, 'Review title cannot exceed 200 characters'],
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [2000, 'Review comment cannot exceed 2000 characters'],
    },
    isVerifiedPurchase: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// --------------- Indexes ---------------

// Compound unique index: one review per user per product
reviewSchema.index({ productId: 1, userId: 1 }, { unique: true });

// Index for querying reviews by product sorted by date
reviewSchema.index({ productId: 1, createdAt: -1 });

// --------------- Static Methods ---------------

/**
 * Calculate average rating and total reviews for a product
 * @param {ObjectId} productId - The product ID to calculate stats for
 * @returns {Promise<{averageRating: number, totalReviews: number}>}
 */
reviewSchema.statics.calcAverageRating = async function (productId) {
  const Product = mongoose.model('Product');

  const stats = await this.aggregate([
    { $match: { productId: new mongoose.Types.ObjectId(productId) } },
    {
      $group: {
        _id: '$productId',
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      averageRating: Math.round(stats[0].averageRating * 10) / 10,
      totalReviews: stats[0].totalReviews,
    });
    return {
      averageRating: Math.round(stats[0].averageRating * 10) / 10,
      totalReviews: stats[0].totalReviews,
    };
  }

  // No reviews left — reset to defaults
  await Product.findByIdAndUpdate(productId, {
    averageRating: 0,
    totalReviews: 0,
  });
  return { averageRating: 0, totalReviews: 0 };
};

const Review = mongoose.model('Review', reviewSchema);

module.exports = Review;
