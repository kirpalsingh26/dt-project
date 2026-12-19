import crypto from 'crypto';
import FoodItem from '../models/FoodItem.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import PaymentDraft from '../models/PaymentDraft.js';
import { getNextSequence } from '../models/Counter.js';
import { getCanteenSettings } from '../models/Setting.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { isValidObjectId } from '../utils/sanitize.js';
import {
  emitFoodAvailabilityUpdate,
  emitNewOrder,
  emitOrderStatusUpdate,
} from '../sockets/index.js';

const getConfiguredGateway = () => {
  const preferred = (process.env.PAYMENT_GATEWAY || '').toLowerCase();
  const hasRazorpay = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PUBLISHABLE_KEY);

  if (preferred === 'razorpay' && hasRazorpay) {
    return { gateway: 'razorpay', publicKey: process.env.RAZORPAY_KEY_ID };
  }
  if (preferred === 'stripe' && hasStripe) {
    return { gateway: 'stripe', publicKey: process.env.STRIPE_PUBLISHABLE_KEY };
  }
  if (hasRazorpay) {
    return { gateway: 'razorpay', publicKey: process.env.RAZORPAY_KEY_ID };
  }
  if (hasStripe) {
    return { gateway: 'stripe', publicKey: process.env.STRIPE_PUBLISHABLE_KEY };
  }
  return { gateway: null, publicKey: null };
};

const generateOrderIdentifiers = async () => {
  const now = new Date();
  const dateKey = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;

  const orderSeq = await getNextSequence(`order:${dateKey}`);
  const tokenSeq = await getNextSequence(`token:${dateKey}`);

  const orderNumber = `SCC-${dateKey}-${String(orderSeq).padStart(4, '0')}`;
  const tokenNumber = 100 + ((tokenSeq - 1) % 900);
  const batchIndex = Math.floor((tokenSeq - 1) / 900);
  const prefixLetter = String.fromCharCode(65 + (batchIndex % 26));
  const pickupToken = `${prefixLetter}-${tokenNumber}`;

  return { orderNumber, pickupToken };
};

// GET /api/orders/payment-config
export const getPaymentConfig = asyncHandler(async (req, res) => {
  const { gateway, publicKey } = getConfiguredGateway();
  const settings = await getCanteenSettings();

  res.json({
    success: true,
    data: {
      onlinePaymentEnabled: Boolean(gateway),
      gateway,
      publicKey,
      canteenOpen: settings.isOpen && settings.allowOrders,
      taxRate: settings.taxRate,
      announcement: settings.announcement,
    },
  });
});

// POST /api/orders/payment-intent (only when gateway configured)
export const createGatewayOrder = asyncHandler(async (req, res) => {
  const { gateway } = getConfiguredGateway();
  if (!gateway) {
    throw new ApiError(400, 'Online payment gateway is not configured.');
  }

  const { items, notes = '', returnOrigin } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Cart items are required.');
  }

  const { orderItems, subtotal, tax, totalAmount, maxPrepTime, settings } =
    await computeOrderPricing(items);
  if (!settings.isOpen || !settings.allowOrders) {
    throw new ApiError(400, 'The canteen is currently closed for new orders.');
  }
  const amountInSmallestUnit = Math.round(totalAmount * 100);

  if (gateway === 'razorpay') {
    const auth = Buffer.from(
      `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
    ).toString('base64');

    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInSmallestUnit,
        currency: 'INR',
        receipt: `rcpt_${Date.now()}`,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new ApiError(502, data?.error?.description || 'Failed to initiate Razorpay order.');
    }

    const safeOrigin =
      typeof returnOrigin === 'string' && /^https?:\/\/[^/]+$/.test(returnOrigin)
        ? returnOrigin
        : (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();

    await PaymentDraft.create({
      razorpayOrderId: data.id,
      student: req.user._id,
      items: orderItems,
      subtotal,
      tax,
      totalAmount,
      maxPrepTime,
      notes: String(notes || '').slice(0, 300),
      returnOrigin: safeOrigin,
    });

    return res.json({
      success: true,
      data: { gateway: 'razorpay', gatewayOrder: data, amount: totalAmount },
    });
  }

  if (gateway === 'stripe') {
    const params = new URLSearchParams();
    params.append('amount', String(amountInSmallestUnit));
    params.append('currency', 'inr');
    params.append('automatic_payment_methods[enabled]', 'true');

    const response = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new ApiError(502, data?.error?.message || 'Failed to initiate Stripe PaymentIntent.');
    }

    return res.json({
      success: true,
      data: {
        gateway: 'stripe',
        clientSecret: data.client_secret,
        paymentIntentId: data.id,
        amount: totalAmount,
      },
    });
  }

  throw new ApiError(400, 'Unsupported payment gateway.');
});

const computeOrderPricing = async (rawItems) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new ApiError(400, 'Your cart is empty.');
  }

  // Merge duplicate item IDs safely
  const merged = new Map();
  for (const entry of rawItems) {
    const id = String(entry.foodItem || entry.id || '');
    if (!isValidObjectId(id)) {
      throw new ApiError(400, 'Invalid food item ID in cart.');
    }
    const qty = parseInt(entry.quantity, 10);
    if (Number.isNaN(qty) || qty < 1 || qty > 50) {
      throw new ApiError(400, 'Item quantity must be between 1 and 50.');
    }
    merged.set(id, (merged.get(id) || 0) + qty);
  }

  const itemIds = Array.from(merged.keys());
  const dbItems = await FoodItem.find({ _id: { $in: itemIds } });

  if (dbItems.length !== itemIds.length) {
    throw new ApiError(404, 'One or more items in your cart no longer exist.');
  }

  const itemMap = new Map(dbItems.map((doc) => [doc._id.toString(), doc]));
  const orderItems = [];
  let subtotal = 0;
  let maxPrepTime = 5;

  for (const [id, quantity] of merged.entries()) {
    const dbItem = itemMap.get(id);
    if (!dbItem.isAvailable) {
      throw new ApiError(400, `"${dbItem.name}" is currently unavailable. Please remove it from your cart.`);
    }

    const lineTotal = dbItem.price * quantity;
    subtotal += lineTotal;
    if (dbItem.preparationTime > maxPrepTime) {
      maxPrepTime = dbItem.preparationTime;
    }

    orderItems.push({
      foodItem: dbItem._id,
      name: dbItem.name,
      price: dbItem.price,
      quantity,
      image: dbItem.image,
    });
  }

  const settings = await getCanteenSettings();
  const tax = Math.round(((subtotal * (settings.taxRate || 0)) / 100) * 100) / 100;
  const totalAmount = Math.round((subtotal + tax) * 100) / 100;

  return { orderItems, subtotal, tax, totalAmount, maxPrepTime, settings };
};

// POST /api/orders
export const createOrder = asyncHandler(async (req, res) => {
  const { items, paymentMethod = 'pay_at_counter', notes = '', paymentVerification } = req.body;

  if (!['pay_at_counter', 'online'].includes(paymentMethod)) {
    throw new ApiError(400, 'Invalid payment method.');
  }

  const { orderItems, subtotal, tax, totalAmount, maxPrepTime, settings } = await computeOrderPricing(items);

  if (!settings.isOpen || !settings.allowOrders) {
    throw new ApiError(400, 'The canteen is currently closed for new orders.');
  }

  let paymentStatus = 'pending';
  let gatewayName = 'counter';
  let transactionId;

  if (paymentMethod === 'online') {
    const { gateway } = getConfiguredGateway();
    if (!gateway) {
      throw new ApiError(
        400,
        'Online payment is unavailable because no payment gateway is configured. Please select Pay at Counter.'
      );
    }

    gatewayName = gateway;
    if (gateway === 'razorpay') {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = paymentVerification || {};
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        throw new ApiError(400, 'Missing Razorpay payment verification details.');
      }
      const expected = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (expected !== razorpay_signature) {
        throw new ApiError(400, 'Payment signature verification failed.');
      }
      paymentStatus = 'paid';
      transactionId = razorpay_payment_id;
    } else if (gateway === 'stripe') {
      const { paymentIntentId } = paymentVerification || {};
      if (!paymentIntentId) {
        throw new ApiError(400, 'Missing Stripe PaymentIntent ID.');
      }
      const verifyResp = await fetch(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}`, {
        headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` },
      });
      const intentData = await verifyResp.json();
      if (!verifyResp.ok || intentData.status !== 'succeeded') {
        throw new ApiError(400, 'Stripe payment has not succeeded.');
      }
      paymentStatus = 'paid';
      transactionId = paymentIntentId;
    }
  }

  const { orderNumber, pickupToken } = await generateOrderIdentifiers();

  const order = await Order.create({
    orderNumber,
    pickupToken,
    student: req.user._id,
    items: orderItems,
    subtotal,
    tax,
    totalAmount,
    paymentMethod,
    paymentStatus,
    orderStatus: 'Pending',
    notes,
    estimatedPrepTime: maxPrepTime,
    statusHistory: [
      {
        status: 'Pending',
        timestamp: new Date(),
        updatedBy: req.user._id,
        note: 'Order placed by student',
      },
    ],
  });

  await Payment.create({
    order: order._id,
    student: req.user._id,
    amount: totalAmount,
    method: paymentMethod,
    gateway: gatewayName,
    transactionId: transactionId || `CTR-${orderNumber}`,
    status: paymentStatus,
  });

  // Update item popularity counts
  await Promise.all(
    orderItems.map((item) =>
      FoodItem.findByIdAndUpdate(item.foodItem, { $inc: { orderCount: item.quantity } })
    )
  );

  const populatedOrder = await Order.findById(order._id).populate(
    'student',
    'name email studentId phone'
  );

  emitNewOrder(populatedOrder);

  res.status(201).json({
    success: true,
    message: 'Order placed successfully!',
    data: { order: populatedOrder },
  });
});

// GET /api/orders/my-orders
export const getMyOrders = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { student: req.user._id };

  if (status === 'active') {
    filter.orderStatus = { $in: ['Pending', 'Accepted', 'Preparing', 'Ready for Pickup'] };
  } else if (status === 'past') {
    filter.orderStatus = { $in: ['Completed', 'Rejected', 'Cancelled'] };
  } else if (status) {
    filter.orderStatus = status;
  }

  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .populate('student', 'name email studentId phone');

  res.json({
    success: true,
    data: { orders },
  });
});

// GET /api/orders/:id
export const getOrderById = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid order ID.');
  }

  const order = await Order.findById(req.params.id)
    .populate('student', 'name email studentId phone department')
    .populate('statusHistory.updatedBy', 'name role');

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  // Students can ONLY view their own orders
  if (req.user.role === 'student' && order.student._id.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You are not authorized to view this order.');
  }

  const payment = await Payment.findOne({ order: order._id });

  res.json({
    success: true,
    data: { order, payment },
  });
});

// PUT /api/orders/:id/cancel
export const cancelOrder = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid order ID.');
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (order.student.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only cancel your own orders.');
  }

  // Only allow cancellation before preparation starts
  if (!['Pending', 'Accepted'].includes(order.orderStatus)) {
    throw new ApiError(
      400,
      `Order cannot be cancelled because it is already "${order.orderStatus}".`
    );
  }

  order.orderStatus = 'Cancelled';
  if (order.paymentStatus === 'paid') {
    order.paymentStatus = 'refunded';
    await Payment.findOneAndUpdate({ order: order._id }, { status: 'refunded' });
  }

  order.statusHistory.push({
    status: 'Cancelled',
    timestamp: new Date(),
    updatedBy: req.user._id,
    note: req.body.reason || 'Cancelled by student before preparation',
  });

  await order.save();

  const populated = await Order.findById(order._id).populate(
    'student',
    'name email studentId phone'
  );
  emitOrderStatusUpdate(populated);

  res.json({
    success: true,
    message: 'Order cancelled successfully.',
    data: { order: populated },
  });
});

// POST /api/orders/razorpay-callback (Form POST redirect from Razorpay Checkout)
export const razorpayRedirectCallback = asyncHandler(async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    error: rzpError,
  } = req.body || {};

  const orderIdFromErr = rzpError?.metadata?.order_id;
  const lookupOrderId = razorpay_order_id || orderIdFromErr;

  const draft = lookupOrderId
    ? await PaymentDraft.findOne({ razorpayOrderId: lookupOrderId })
    : null;
  const fallbackOrigin = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim();
  const returnOrigin = draft?.returnOrigin || fallbackOrigin;

  if (rzpError || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    const errMsg =
      rzpError?.description ||
      rzpError?.reason ||
      'Payment could not be completed. Please try again.';
    return res.redirect(
      302,
      `${returnOrigin}/student/checkout?paymentError=${encodeURIComponent(errMsg)}`
    );
  }

  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expected !== razorpay_signature) {
    return res.redirect(
      302,
      `${returnOrigin}/student/checkout?paymentError=${encodeURIComponent(
        'Payment signature verification failed.'
      )}`
    );
  }

  // Idempotent lookup if already created
  const existingPayment = await Payment.findOne({ transactionId: razorpay_payment_id });
  if (existingPayment) {
    return res.redirect(302, `${returnOrigin}/student/track/${existingPayment.order}?paid=1`);
  }

  if (!draft) {
    return res.redirect(
      302,
      `${returnOrigin}/student/checkout?paymentError=${encodeURIComponent(
        'Order session expired. Please contact canteen staff with your payment ID.'
      )}`
    );
  }

  const { orderNumber, pickupToken } = await generateOrderIdentifiers();

  const order = await Order.create({
    orderNumber,
    pickupToken,
    student: draft.student,
    items: draft.items,
    subtotal: draft.subtotal,
    tax: draft.tax,
    totalAmount: draft.totalAmount,
    paymentMethod: 'online',
    paymentStatus: 'paid',
    orderStatus: 'Pending',
    notes: draft.notes,
    estimatedPrepTime: draft.maxPrepTime,
    statusHistory: [
      {
        status: 'Pending',
        timestamp: new Date(),
        updatedBy: draft.student,
        note: 'Order placed and paid online via Razorpay',
      },
    ],
  });

  await Payment.create({
    order: order._id,
    student: draft.student,
    amount: draft.totalAmount,
    method: 'online',
    gateway: 'razorpay',
    transactionId: razorpay_payment_id,
    status: 'paid',
    metadata: { razorpay_order_id },
  });

  await Promise.all(
    draft.items.map((item) =>
      FoodItem.findByIdAndUpdate(item.foodItem, { $inc: { orderCount: item.quantity } })
    )
  );

  await PaymentDraft.deleteOne({ _id: draft._id });

  const populatedOrder = await Order.findById(order._id).populate(
    'student',
    'name email studentId phone'
  );
  emitNewOrder(populatedOrder);

  return res.redirect(302, `${returnOrigin}/student/track/${order._id}?paid=1`);
});

// POST /api/orders/:id/rate
export const rateOrder = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid order ID.');
  }

  const stars = Number(req.body.stars);
  const comment = String(req.body.comment || '').trim().slice(0, 400);

  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    throw new ApiError(400, 'Rating must be between 1 and 5 stars.');
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (order.student.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only rate your own orders.');
  }

  if (order.orderStatus !== 'Completed') {
    throw new ApiError(400, 'You can rate an order only after it is completed.');
  }

  if (order.rating?.stars) {
    throw new ApiError(400, 'You have already rated this order.');
  }

  order.rating = {
    stars,
    comment,
    ratedAt: new Date(),
  };
  await order.save();

  // Recompute real average rating for every dish included in this order
  const uniqueFoodIds = [
    ...new Set(order.items.map((item) => item.foodItem?.toString()).filter(Boolean)),
  ];

  await Promise.all(
    uniqueFoodIds.map(async (foodId) => {
      const agg = await Order.aggregate([
        {
          $match: {
            'rating.stars': { $gte: 1 },
            'items.foodItem': order.items.find((i) => i.foodItem?.toString() === foodId).foodItem,
          },
        },
        {
          $group: {
            _id: null,
            avg: { $avg: '$rating.stars' },
            count: { $sum: 1 },
          },
        },
      ]);

      const stats = agg[0] || { avg: stars, count: 1 };
      const updatedFood = await FoodItem.findByIdAndUpdate(
        foodId,
        {
          averageRating: Math.round(stats.avg * 10) / 10,
          ratingCount: stats.count,
        },
        { new: true }
      ).populate('category', 'name slug');

      if (updatedFood) {
        emitFoodAvailabilityUpdate(updatedFood);
      }
    })
  );

  const populated = await Order.findById(order._id)
    .populate('student', 'name email studentId phone department')
    .populate('statusHistory.updatedBy', 'name role');

  emitOrderStatusUpdate(populated);

  res.json({
    success: true,
    message: 'Thank you for rating your order!',
    data: { order: populated },
  });
});
