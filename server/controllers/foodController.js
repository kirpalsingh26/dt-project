import FoodItem from '../models/FoodItem.js';
import Category from '../models/Category.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { escapeRegex, isValidObjectId } from '../utils/sanitize.js';
import { emitFoodAvailabilityUpdate } from '../sockets/index.js';

// GET /api/food
export const getFoodItems = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    available,
    featured,
    special,
    veg,
    sort = 'popular',
  } = req.query;

  const filter = {};

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: safeRegex }, { description: safeRegex }];
  }

  if (category && category !== 'all') {
    if (isValidObjectId(category)) {
      filter.category = category;
    } else {
      const catDoc = await Category.findOne({
        $or: [{ slug: category.toLowerCase() }, { name: new RegExp(`^${escapeRegex(category)}$`, 'i') }],
      });
      if (catDoc) {
        filter.category = catDoc._id;
      } else {
        return res.json({ success: true, data: { items: [] } });
      }
    }
  }

  if (available === 'true') filter.isAvailable = true;
  if (available === 'false') filter.isAvailable = false;
  if (featured === 'true') filter.isFeatured = true;
  if (special === 'true') filter.isTodaysSpecial = true;
  if (veg === 'true') filter.isVegetarian = true;

  let sortOption = { orderCount: -1, createdAt: -1 };
  if (sort === 'price_asc') sortOption = { price: 1 };
  else if (sort === 'price_desc') sortOption = { price: -1 };
  else if (sort === 'newest') sortOption = { createdAt: -1 };
  else if (sort === 'name') sortOption = { name: 1 };

  const items = await FoodItem.find(filter)
    .populate('category', 'name slug')
    .sort(sortOption);

  res.json({
    success: true,
    data: { items },
  });
});

// GET /api/food/:id
export const getFoodItemById = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid food item ID.');
  }

  const item = await FoodItem.findById(req.params.id).populate('category', 'name slug');
  if (!item) {
    throw new ApiError(404, 'Food item not found.');
  }

  res.json({
    success: true,
    data: { item },
  });
});

// POST /api/food (Admin)
export const createFoodItem = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    price,
    image,
    category,
    isAvailable,
    isFeatured,
    isTodaysSpecial,
    isVegetarian,
    preparationTime,
  } = req.body;

  const imagePath = req.file ? `/uploads/${req.file.filename}` : image;

  if (!name || !description || price === undefined || !category || !imagePath) {
    throw new ApiError(400, 'Name, description, price, category, and image are required.');
  }

  if (!isValidObjectId(category)) {
    throw new ApiError(400, 'Invalid category ID.');
  }

  const catExists = await Category.findById(category);
  if (!catExists) {
    throw new ApiError(404, 'Selected category does not exist.');
  }

  const numericPrice = Number(price);
  if (Number.isNaN(numericPrice) || numericPrice < 0) {
    throw new ApiError(400, 'Price must be a valid non-negative number.');
  }

  const item = await FoodItem.create({
    name,
    description,
    price: numericPrice,
    image: imagePath,
    category,
    isAvailable: isAvailable === undefined ? true : String(isAvailable) !== 'false',
    isFeatured: String(isFeatured) === 'true',
    isTodaysSpecial: String(isTodaysSpecial) === 'true',
    isVegetarian: isVegetarian === undefined ? true : String(isVegetarian) !== 'false',
    preparationTime: Number(preparationTime) || 10,
  });

  const populated = await item.populate('category', 'name slug');
  emitFoodAvailabilityUpdate(populated);

  res.status(201).json({
    success: true,
    message: 'Food item created successfully.',
    data: { item: populated },
  });
});

// PUT /api/food/:id (Admin, or Staff toggling availability via staff route)
export const updateFoodItem = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid food item ID.');
  }

  const item = await FoodItem.findById(req.params.id);
  if (!item) {
    throw new ApiError(404, 'Food item not found.');
  }

  const {
    name,
    description,
    price,
    image,
    category,
    isAvailable,
    isFeatured,
    isTodaysSpecial,
    isVegetarian,
    preparationTime,
  } = req.body;

  if (req.file) {
    item.image = `/uploads/${req.file.filename}`;
  } else if (image !== undefined && image !== '') {
    item.image = image;
  }

  if (name !== undefined) item.name = name;
  if (description !== undefined) item.description = description;
  if (price !== undefined) {
    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      throw new ApiError(400, 'Price must be a valid non-negative number.');
    }
    item.price = numericPrice;
  }
  if (category !== undefined) {
    if (!isValidObjectId(category)) {
      throw new ApiError(400, 'Invalid category ID.');
    }
    item.category = category;
  }
  if (isAvailable !== undefined) item.isAvailable = String(isAvailable) !== 'false';
  if (isFeatured !== undefined) item.isFeatured = String(isFeatured) === 'true';
  if (isTodaysSpecial !== undefined) item.isTodaysSpecial = String(isTodaysSpecial) === 'true';
  if (isVegetarian !== undefined) item.isVegetarian = String(isVegetarian) !== 'false';
  if (preparationTime !== undefined) item.preparationTime = Number(preparationTime) || item.preparationTime;

  await item.save();
  const populated = await item.populate('category', 'name slug');
  emitFoodAvailabilityUpdate(populated);

  res.json({
    success: true,
    message: 'Food item updated successfully.',
    data: { item: populated },
  });
});

// DELETE /api/food/:id (Admin)
export const deleteFoodItem = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid food item ID.');
  }

  const item = await FoodItem.findByIdAndDelete(req.params.id);
  if (!item) {
    throw new ApiError(404, 'Food item not found.');
  }

  res.json({
    success: true,
    message: 'Food item deleted successfully.',
  });
});
