import Category from '../models/Category.js';
import FoodItem from '../models/FoodItem.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { isValidObjectId } from '../utils/sanitize.js';

// GET /api/categories
export const getCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true';
  const filter = includeInactive ? {} : { isActive: true };
  const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 });

  res.json({
    success: true,
    data: { categories },
  });
});

// POST /api/categories (Admin)
export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, image, sortOrder, isActive } = req.body;
  if (!name) {
    throw new ApiError(400, 'Category name is required.');
  }

  const existing = await Category.findOne({ name: new RegExp(`^${name}$`, 'i') });
  if (existing) {
    throw new ApiError(409, 'Category with this name already exists.');
  }

  const category = await Category.create({
    name,
    description: description || '',
    image: image || '',
    sortOrder: Number(sortOrder) || 0,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    data: { category },
  });
});

// PUT /api/categories/:id (Admin)
export const updateCategory = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid category ID.');
  }

  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  const { name, description, image, sortOrder, isActive } = req.body;
  if (name !== undefined) category.name = name;
  if (description !== undefined) category.description = description;
  if (image !== undefined) category.image = image;
  if (sortOrder !== undefined) category.sortOrder = Number(sortOrder);
  if (isActive !== undefined) category.isActive = Boolean(isActive);

  await category.save();

  res.json({
    success: true,
    message: 'Category updated successfully.',
    data: { category },
  });
});

// DELETE /api/categories/:id (Admin)
export const deleteCategory = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid category ID.');
  }

  const linkedFoodCount = await FoodItem.countDocuments({ category: req.params.id });
  if (linkedFoodCount > 0) {
    throw new ApiError(
      400,
      `Cannot delete category with ${linkedFoodCount} existing food item(s). Reassign or remove those items first.`
    );
  }

  const deleted = await Category.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new ApiError(404, 'Category not found.');
  }

  res.json({
    success: true,
    message: 'Category deleted successfully.',
  });
});
