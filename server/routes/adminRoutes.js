import { Router } from 'express';
import {
  createUserByAdmin,
  getAdminDashboard,
  getAllOrders,
  getAnalyticsReports,
  getSettings,
  getUsers,
  updateSettings,
  updateUserByAdmin,
} from '../controllers/adminController.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/orders', getAllOrders);
router.get('/users', getUsers);
router.post('/users', createUserByAdmin);
router.put('/users/:id', updateUserByAdmin);
router.get('/reports', getAnalyticsReports);
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

export default router;
