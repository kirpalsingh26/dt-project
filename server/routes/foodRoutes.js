import { Router } from 'express';
import {
  createFoodItem,
  deleteFoodItem,
  getFoodItemById,
  getFoodItems,
  updateFoodItem,
} from '../controllers/foodController.js';
import { authorize, protect } from '../middleware/auth.js';
import { uploadFoodImage } from '../middleware/upload.js';

const router = Router();

router.get('/', getFoodItems);
router.get('/:id', getFoodItemById);
router.post('/', protect, authorize('admin'), uploadFoodImage.single('imageFile'), createFoodItem);
router.put('/:id', protect, authorize('admin'), uploadFoodImage.single('imageFile'), updateFoodItem);
router.delete('/:id', protect, authorize('admin'), deleteFoodItem);

export default router;
