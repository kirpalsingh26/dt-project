import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import FoodItem from '../models/FoodItem.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { escapeRegex, isValidObjectId } from '../utils/sanitize.js';
import { emitFoodAvailabilityUpdate, emitOrderStatusUpdate } from '../sockets/index.js';

const ALLOWED_TRANSITIONS = {
  Pending: ['Accepted', 'Preparing', 'Rejected'],
  Accepted: ['Preparing', 'Ready for Pickup', 'Rejected'],
  Preparing: ['Ready for Pickup', 'Completed'],
  'Ready for Pickup': ['Completed'],
  Completed: [],
  Rejected: [],
  Cancelled: [],
};

// GET /api/staff/orders
export const getStaffOrders = asyncHandler(async (req, res) => {
  const { scope = 'active', status, search } = req.query;
  const filter = {};

  if (status && status !== 'all') {
    filter.orderStatus = status;
  } else if (scope === 'active') {
    filter.orderStatus = { $in: ['Pending', 'Accepted', 'Preparing', 'Ready for Pickup'] };
  } else if (scope === 'history') {
    filter.orderStatus = { $in: ['Completed', 'Rejected', 'Cancelled'] };
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ orderNumber: safeRegex }, { pickupToken: safeRegex }];
  }

  const orders = await Order.find(filter)
    .populate('student', 'name email studentId phone')
    .sort({ createdAt: scope === 'active' ? 1 : -1 })
    .limit(200);

  res.json({
    success: true,
    data: { orders },
  });
});

// PUT /api/staff/orders/:id/status
export const updateOrderStatus = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid order ID.');
  }

  const { status, note = '', rejectionReason = '', markPaid } = req.body;
  if (!status) {
    throw new ApiError(400, 'Target status is required.');
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  const allowed = ALLOWED_TRANSITIONS[order.orderStatus] || [];
  if (!allowed.includes(status)) {
    throw new ApiError(
      400,
      `Cannot transition order from "${order.orderStatus}" to "${status}".`
    );
  }

  order.orderStatus = status;
  if (status === 'Rejected' && rejectionReason) {
    order.rejectionReason = rejectionReason;
  }

  if (status === 'Completed') {
    order.completedAt = new Date();
    if (order.paymentMethod === 'pay_at_counter' || markPaid) {
      order.paymentStatus = 'paid';
      await Payment.findOneAndUpdate({ order: order._id }, { status: 'paid' });
    }
  } else if (status === 'Rejected' && order.paymentStatus === 'paid') {
    order.paymentStatus = 'refunded';
    await Payment.findOneAndUpdate({ order: order._id }, { status: 'refunded' });
  } else if (markPaid === true) {
    order.paymentStatus = 'paid';
    await Payment.findOneAndUpdate({ order: order._id }, { status: 'paid' });
  }

  order.statusHistory.push({
    status,
    timestamp: new Date(),
    updatedBy: req.user._id,
    note: note || rejectionReason || `Updated to ${status} by staff`,
  });

  await order.save();

  const populated = await Order.findById(order._id)
    .populate('student', 'name email studentId phone')
    .populate('statusHistory.updatedBy', 'name role');

  emitOrderStatusUpdate(populated);

  res.json({
    success: true,
    message: `Order updated to ${status}.`,
    data: { order: populated },
  });
});

// PATCH /api/staff/food/:id/availability
export const toggleFoodAvailability = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid food item ID.');
  }

  const item = await FoodItem.findById(req.params.id);
  if (!item) {
    throw new ApiError(404, 'Food item not found.');
  }

  const nextAvailable =
    req.body.isAvailable !== undefined ? Boolean(req.body.isAvailable) : !item.isAvailable;

  item.isAvailable = nextAvailable;
  await item.save();

  const populated = await item.populate('category', 'name slug');
  emitFoodAvailabilityUpdate(populated);

  res.json({
    success: true,
    message: `${populated.name} marked as ${nextAvailable ? 'Available' : 'Unavailable'}.`,
    data: { item: populated },
  });
});
