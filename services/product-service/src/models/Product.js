const mongoose = require('mongoose');
const slugify = require('slugify');

/**
 * Product image sub-schema
 */
const imageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, 'Image URL is required'],
    },
    alt: {
      type: String,
      default: '',
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

/**
 * Product Schema
 * Represents a product in the ShopVerse marketplace
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Product name cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      unique: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    shortDescription: {
      type: String,
      maxlength: [500, 'Short description cannot exceed 500 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
    },
    compareAtPrice: {
      type: Number,
      min: [0, 'Compare-at price cannot be negative'],
      default: null,
    },
    category: {
      type: String,
      required: [true, 'Product category is required'],
      trim: true,
      index: true,
    },
    subcategory: {
      type: String,
      trim: true,
    },
    brand: {
      type: String,
      trim: true,
    },
    images: {
      type: [imageSchema],
      default: [],
    },
    stock: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      default: 10,
      min: [0, 'Low stock threshold cannot be negative'],
    },
    tags: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: {
        values: ['draft', 'active', 'archived'],
        message: 'Status must be draft, active, or archived',
      },
      default: 'active',
    },
    sellerId: {
      type: String,
      required: [true, 'Seller ID is required'],
      index: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// --------------- Indexes ---------------

// Text index for full-text search on name and description
productSchema.index({ name: 'text', description: 'text' });

// Compound index for category + price (common filter + sort)
productSchema.index({ category: 1, price: 1 });

// Compound index for status + createdAt (listing active products sorted by date)
productSchema.index({ status: 1, createdAt: -1 });

// --------------- Pre-save Middleware ---------------

/**
 * Auto-generate slug from product name before saving.
 * Appends a random suffix to ensure uniqueness.
 */
productSchema.pre('save', function (next) {
  if (this.isModified('name') || this.isNew) {
    const baseSlug = slugify(this.name, { lower: true, strict: true });
    // Append a short random suffix for uniqueness
    const suffix = Math.random().toString(36).substring(2, 8);
    this.slug = `${baseSlug}-${suffix}`;
  }
  next();
});

/**
 * Ensure tags are lowercased and trimmed
 */
productSchema.pre('save', function (next) {
  if (this.isModified('tags') && this.tags.length > 0) {
    this.tags = this.tags.map((tag) => tag.toLowerCase().trim());
  }
  next();
});

// --------------- Instance Methods ---------------

/**
 * Check if product stock is low
 * @returns {boolean}
 */
productSchema.methods.isLowStock = function () {
  return this.stock <= this.lowStockThreshold;
};

/**
 * Check if product is in stock
 * @returns {boolean}
 */
productSchema.methods.isInStock = function () {
  return this.stock > 0;
};

// --------------- Static Methods ---------------

/**
 * Find active products with pagination
 * @param {object} filter - Query filter
 * @param {object} options - Pagination and sort options
 * @returns {Promise<{products: Array, total: number}>}
 */
productSchema.statics.findActive = async function (filter = {}, options = {}) {
  const { page = 1, limit = 10, sort = '-createdAt' } = options;
  const skip = (page - 1) * limit;

  const query = { ...filter, status: 'active' };

  const [products, total] = await Promise.all([
    this.find(query).sort(sort).skip(skip).limit(limit).lean(),
    this.countDocuments(query),
  ]);

  return { products, total };
};

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
