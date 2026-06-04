const Category = require('../models/Category');
const {
  catchAsync,
  createResponse,
  AppError,
  NotFoundError,
  logger,
} = require('../../../../packages/shared');

/**
 * @desc    Get all categories (optionally with subcategories populated)
 * @route   GET /api/categories
 * @access  Public
 */
const getAllCategories = catchAsync(async (req, res) => {
  const { active, parent } = req.query;

  const filter = {};

  // Filter by active status
  if (active !== undefined) {
    filter.isActive = active === 'true';
  }

  // Filter by parent category (null = top-level only)
  if (parent === 'null') {
    filter.parentCategory = null;
  } else if (parent) {
    filter.parentCategory = parent;
  }

  const categories = await Category.find(filter)
    .populate('subcategories', 'name slug isActive')
    .sort({ name: 1 })
    .lean();

  res.status(200).json(
    createResponse(true, 'Categories retrieved successfully', categories)
  );
});

/**
 * @desc    Get a single category by ID
 * @route   GET /api/categories/:id
 * @access  Public
 */
const getCategoryById = catchAsync(async (req, res) => {
  const category = await Category.findById(req.params.id)
    .populate('subcategories', 'name slug isActive')
    .lean();

  if (!category) {
    throw new NotFoundError('Category');
  }

  res.status(200).json(
    createResponse(true, 'Category retrieved successfully', category)
  );
});

/**
 * @desc    Create a new category
 * @route   POST /api/categories
 * @access  Private (admin only)
 */
const createCategory = catchAsync(async (req, res) => {
  const { name, description, image, parentCategory, isActive } = req.body;

  // If parentCategory is provided, verify it exists
  if (parentCategory) {
    const parentExists = await Category.findById(parentCategory);
    if (!parentExists) {
      throw new NotFoundError('Parent category');
    }
  }

  const category = await Category.create({
    name,
    description,
    image,
    parentCategory: parentCategory || null,
    isActive,
  });

  logger.info('Category created', {
    categoryId: category._id,
    name: category.name,
    createdBy: req.user.id,
  });

  res.status(201).json(
    createResponse(true, 'Category created successfully', category)
  );
});

/**
 * @desc    Update a category
 * @route   PUT /api/categories/:id
 * @access  Private (admin only)
 */
const updateCategory = catchAsync(async (req, res) => {
  const { name, description, image, parentCategory, isActive } = req.body;

  // Prevent category from being its own parent
  if (parentCategory && parentCategory === req.params.id) {
    throw new AppError('A category cannot be its own parent', 400);
  }

  // If parentCategory is provided, verify it exists
  if (parentCategory) {
    const parentExists = await Category.findById(parentCategory);
    if (!parentExists) {
      throw new NotFoundError('Parent category');
    }
  }

  const updateData = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (image !== undefined) updateData.image = image;
  if (parentCategory !== undefined) updateData.parentCategory = parentCategory || null;
  if (isActive !== undefined) updateData.isActive = isActive;

  const category = await Category.findByIdAndUpdate(
    req.params.id,
    updateData,
    { new: true, runValidators: true }
  );

  if (!category) {
    throw new NotFoundError('Category');
  }

  logger.info('Category updated', {
    categoryId: category._id,
    updatedBy: req.user.id,
  });

  res.status(200).json(
    createResponse(true, 'Category updated successfully', category)
  );
});

/**
 * @desc    Delete a category
 * @route   DELETE /api/categories/:id
 * @access  Private (admin only)
 */
const deleteCategory = catchAsync(async (req, res) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    throw new NotFoundError('Category');
  }

  // Check if category has subcategories
  const hasSubcategories = await Category.countDocuments({
    parentCategory: req.params.id,
  });

  if (hasSubcategories > 0) {
    throw new AppError(
      'Cannot delete category with subcategories. Remove or reassign subcategories first.',
      400
    );
  }

  await Category.findByIdAndDelete(req.params.id);

  logger.info('Category deleted', {
    categoryId: req.params.id,
    deletedBy: req.user.id,
  });

  res.status(200).json(
    createResponse(true, 'Category deleted successfully')
  );
});

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
