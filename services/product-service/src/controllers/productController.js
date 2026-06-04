const Product = require('../models/Product');
const {
  catchAsync,
  createResponse,
  NotFoundError,
  AuthorizationError,
  PAGINATION,
  PRODUCT_STATUS,
  logger,
} = require('../../../../packages/shared');

/**
 * @desc    Get all products with pagination, search, filtering, and sorting
 * @route   GET /api/products
 * @access  Public
 * @query   page, limit, search, category, minPrice, maxPrice, rating, status, sort, brand, tags
 */
const getAllProducts = catchAsync(async (req, res) => {
  const {
    page = PAGINATION.DEFAULT_PAGE,
    limit = PAGINATION.DEFAULT_LIMIT,
    search,
    category,
    minPrice,
    maxPrice,
    rating,
    status,
    sort,
    brand,
    tags,
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(parseInt(limit, 10) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (pageNum - 1) * limitNum;

  // Build filter query
  const filter = {};

  // Text search
  if (search) {
    filter.$text = { $search: search };
  }

  // Category filter (case-insensitive and matches spaces/hyphens)
  if (category) {
    const categoryRegex = new RegExp(`^${category.replace(/-/g, '\\s+')}$`, 'i');
    filter.category = { $regex: categoryRegex };
  }

  // Price range filter
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = parseFloat(minPrice);
    if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
  }

  // Minimum average rating filter
  if (rating) {
    filter.averageRating = { $gte: parseFloat(rating) };
  }

  // Status filter (defaults to active for public queries)
  if (status && Object.values(PRODUCT_STATUS).includes(status)) {
    filter.status = status;
  } else {
    filter.status = PRODUCT_STATUS.ACTIVE;
  }

  // Brand filter
  if (brand) {
    filter.brand = { $regex: new RegExp(brand, 'i') };
  }

  // Tags filter
  if (tags) {
    const tagArray = tags.split(',').map((t) => t.trim().toLowerCase());
    filter.tags = { $in: tagArray };
  }

  // Build sort option
  let sortOption = {};
  if (sort) {
    const sortFields = sort.split(',').reduce((acc, field) => {
      const trimmed = field.trim();
      if (trimmed.startsWith('-')) {
        acc[trimmed.substring(1)] = -1;
      } else {
        acc[trimmed] = 1;
      }
      return acc;
    }, {});
    sortOption = sortFields;
  } else if (search) {
    // When searching, sort by text score relevance
    sortOption = { score: { $meta: 'textScore' } };
  } else {
    sortOption = { createdAt: -1 };
  }

  // Build projection for text search
  const projection = search ? { score: { $meta: 'textScore' } } : {};

  const [products, total] = await Promise.all([
    Product.find(filter, projection).sort(sortOption).skip(skip).limit(limitNum).lean(),
    Product.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limitNum);

  res.status(200).json(
    createResponse(true, 'Products retrieved successfully', products, {
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalItems: total,
        itemsPerPage: limitNum,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
    })
  );
});

/**
 * @desc    Get a single product by ID
 * @route   GET /api/products/:id
 * @access  Public
 */
const getProductById = catchAsync(async (req, res) => {
  const product = await Product.findById(req.params.id).lean();

  if (!product) {
    throw new NotFoundError('Product');
  }

  res.status(200).json(
    createResponse(true, 'Product retrieved successfully', product)
  );
});

/**
 * @desc    Get a single product by slug
 * @route   GET /api/products/slug/:slug
 * @access  Public
 */
const getProductBySlug = catchAsync(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).lean();

  if (!product) {
    throw new NotFoundError('Product');
  }

  res.status(200).json(
    createResponse(true, 'Product retrieved successfully', product)
  );
});

/**
 * @desc    Create a new product
 * @route   POST /api/products
 * @access  Private (seller, admin)
 */
const createProduct = catchAsync(async (req, res) => {
  const {
    name,
    description,
    shortDescription,
    price,
    compareAtPrice,
    category,
    subcategory,
    brand,
    images,
    stock,
    lowStockThreshold,
    tags,
    status,
  } = req.body;

  const product = await Product.create({
    name,
    description,
    shortDescription,
    price,
    compareAtPrice,
    category,
    subcategory,
    brand,
    images,
    stock,
    lowStockThreshold,
    tags,
    status,
    sellerId: req.user.id,
  });

  logger.info('Product created', {
    productId: product._id,
    sellerId: req.user.id,
    name: product.name,
  });

  res.status(201).json(
    createResponse(true, 'Product created successfully', product)
  );
});

/**
 * @desc    Update a product
 * @route   PUT /api/products/:id
 * @access  Private (seller owns product, or admin)
 */
const updateProduct = catchAsync(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    throw new NotFoundError('Product');
  }

  // Sellers can only update their own products
  if (req.user.role !== 'admin' && product.sellerId !== req.user.id) {
    throw new AuthorizationError('You can only update your own products');
  }

  // Fields that can be updated
  const allowedFields = [
    'name',
    'description',
    'shortDescription',
    'price',
    'compareAtPrice',
    'category',
    'subcategory',
    'brand',
    'images',
    'stock',
    'lowStockThreshold',
    'tags',
    'status',
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      product[field] = req.body[field];
    }
  });

  await product.save();

  logger.info('Product updated', {
    productId: product._id,
    updatedBy: req.user.id,
  });

  res.status(200).json(
    createResponse(true, 'Product updated successfully', product)
  );
});

/**
 * @desc    Delete a product (soft delete — sets status to archived)
 * @route   DELETE /api/products/:id
 * @access  Private (seller owns product, or admin)
 */
const deleteProduct = catchAsync(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    throw new NotFoundError('Product');
  }

  // Sellers can only delete their own products
  if (req.user.role !== 'admin' && product.sellerId !== req.user.id) {
    throw new AuthorizationError('You can only delete your own products');
  }

  product.status = PRODUCT_STATUS.ARCHIVED;
  await product.save();

  logger.info('Product archived (soft deleted)', {
    productId: product._id,
    deletedBy: req.user.id,
  });

  res.status(200).json(
    createResponse(true, 'Product deleted successfully')
  );
});

/**
 * @desc    Get featured products (top rated, active)
 * @route   GET /api/products/featured
 * @access  Public
 */
const getFeaturedProducts = catchAsync(async (req, res) => {
  const limit = Math.min(
    parseInt(req.query.limit, 10) || 10,
    PAGINATION.MAX_LIMIT
  );

  const products = await Product.find({
    status: PRODUCT_STATUS.ACTIVE,
    averageRating: { $gte: 1 },
  })
    .sort({ averageRating: -1, totalReviews: -1 })
    .limit(limit)
    .lean();

  res.status(200).json(
    createResponse(true, 'Featured products retrieved successfully', products)
  );
});

/**
 * @desc    Get products by category with pagination
 * @route   GET /api/products/category/:categoryId
 * @access  Public
 */
const getProductsByCategory = catchAsync(async (req, res) => {
  const { categoryId } = req.params;
  const page = Math.max(1, parseInt(req.query.page, 10) || PAGINATION.DEFAULT_PAGE);
  const limit = Math.min(
    parseInt(req.query.limit, 10) || PAGINATION.DEFAULT_LIMIT,
    PAGINATION.MAX_LIMIT
  );
  const skip = (page - 1) * limit;

  const filter = {
    category: { $regex: new RegExp(`^${categoryId.replace(/-/g, '\\s+')}$`, 'i') },
    status: PRODUCT_STATUS.ACTIVE,
  };

  const [products, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  res.status(200).json(
    createResponse(true, 'Products retrieved successfully', products, {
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

module.exports = {
  getAllProducts,
  getProductById,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  getFeaturedProducts,
  getProductsByCategory,
};
