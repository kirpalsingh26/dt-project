import { Router } from 'express';
import {
  getStaffOrders,
  toggleFoodAvailability,
  updateOrderStatus,
} from '../controllers/staffController.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.use(protect, authorize('staff', 'admin'));

router.get('/orders', getStaffOrders);
router.put('/orders/:id/status', updateOrderStatus);
router.patch('/food/:id/availability', toggleFoodAvailability);

export default router;
