import { Router } from 'express';
import {
  cancelOrder,
  createGatewayOrder,
  createOrder,
  getMyOrders,
  getOrderById,
  getPaymentConfig,
  rateOrder,
  razorpayRedirectCallback,
} from '../controllers/orderController.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.get('/payment-config', getPaymentConfig);
router.post('/razorpay-callback', razorpayRedirectCallback);
router.post('/payment-intent', protect, authorize('student'), createGatewayOrder);
router.post('/', protect, authorize('student'), createOrder);
router.get('/my-orders', protect, authorize('student'), getMyOrders);
router.get('/:id', protect, getOrderById);
router.put('/:id/cancel', protect, authorize('student'), cancelOrder);
router.post('/:id/rate', protect, authorize('student'), rateOrder);

export default router;
