import User from '../models/User.js';
import FoodItem from '../models/FoodItem.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import { getCanteenSettings } from '../models/Setting.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { escapeRegex, isValidObjectId } from '../utils/sanitize.js';

// GET /api/admin/dashboard
export const getAdminDashboard = asyncHandler(async (req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalOrders,
    pendingOrders,
    completedOrders,
    totalStudents,
    totalFoodItems,
    todayRevenueAgg,
    recentOrders,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({
      orderStatus: { $in: ['Pending', 'Accepted', 'Preparing', 'Ready for Pickup'] },
    }),
    Order.countDocuments({ orderStatus: 'Completed' }),
    User.countDocuments({ role: 'student' }),
    FoodItem.countDocuments(),
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startOfToday },
          orderStatus: { $nin: ['Cancelled', 'Rejected'] },
        },
      },
      {
        $group: {
          _id: null,
          revenue: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('student', 'name studentId email'),
  ]);

  const todaysRevenue = todayRevenueAgg[0]?.revenue || 0;
  const todaysOrderCount = todayRevenueAgg[0]?.count || 0;

  res.json({
    success: true,
    data: {
      stats: {
        totalOrders,
        todaysRevenue,
        todaysOrderCount,
        totalStudents,
        totalFoodItems,
        pendingOrders,
        completedOrders,
      },
      recentOrders,
    },
  });
});

// GET /api/admin/orders
export const getAllOrders = asyncHandler(async (req, res) => {
  const { search, status, startDate, endDate, limit = 100 } = req.query;
  const filter = {};

  if (status && status !== 'all') {
    filter.orderStatus = status;
  }

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    const matchingUsers = await User.find({
      $or: [{ name: safeRegex }, { email: safeRegex }, { studentId: safeRegex }],
    }).select('_id');

    filter.$or = [
      { orderNumber: safeRegex },
      { pickupToken: safeRegex },
      { student: { $in: matchingUsers.map((u) => u._id) } },
    ];
  }

  const orders = await Order.find(filter)
    .populate('student', 'name email studentId phone')
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 100, 300));

  const payments = await Payment.find({
    order: { $in: orders.map((o) => o._id) },
  });
  const paymentMap = new Map(payments.map((p) => [p.order.toString(), p]));

  const enriched = orders.map((order) => ({
    ...order.toObject(),
    paymentDetails: paymentMap.get(order._id.toString()) || null,
  }));

  res.json({
    success: true,
    data: { orders: enriched },
  });
});

// GET /api/admin/users
export const getUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const filter = {};

  if (role && role !== 'all') {
    filter.role = role;
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: safeRegex }, { email: safeRegex }, { studentId: safeRegex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json({
    success: true,
    data: { users },
  });
});

// POST /api/admin/users (Create staff or admin or student account)
export const createUserByAdmin = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'staff', phone = '', studentId, department = '' } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }
  if (!['student', 'staff', 'admin'].includes(role)) {
    throw new ApiError(400, 'Invalid role specified.');
  }
  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters.');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) {
    throw new ApiError(409, 'A user with this email already exists.');
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    role,
    phone,
    department,
    ...(studentId ? { studentId: studentId.toUpperCase().trim() } : {}),
  });

  res.status(201).json({
    success: true,
    message: `${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully.`,
    data: { user },
  });
});

// PUT /api/admin/users/:id
export const updateUserByAdmin = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    throw new ApiError(400, 'Invalid user ID.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const { role, isActive, name, phone, department } = req.body;

  // Prevent admin from accidentally deactivating themselves
  if (
    user._id.toString() === req.user._id.toString() &&
    (isActive === false || (role && role !== 'admin'))
  ) {
    throw new ApiError(400, 'You cannot deactivate your own admin account or downgrade your role.');
  }

  if (role && ['student', 'staff', 'admin'].includes(role)) user.role = role;
  if (isActive !== undefined) user.isActive = Boolean(isActive);
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (department !== undefined) user.department = department;

  await user.save();

  res.json({
    success: true,
    message: 'User updated successfully.',
    data: { user },
  });
});

// GET /api/admin/reports
export const getAnalyticsReports = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  const sixMonthsAgo = new Date(now);
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [
    summaryTotals,
    dailySeries,
    weeklySeries,
    monthlySeries,
    popularDishes,
    statusBreakdown,
    categoryRevenue,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { orderStatus: { $nin: ['Cancelled', 'Rejected'] } } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalOrders: { $sum: 1 },
          avgOrderValue: { $avg: '$totalAmount' },
          dailyRevenue: {
            $sum: { $cond: [{ $gte: ['$createdAt', startOfToday] }, '$totalAmount', 0] },
          },
          weeklyRevenue: {
            $sum: { $cond: [{ $gte: ['$createdAt', sevenDaysAgo] }, '$totalAmount', 0] },
          },
          monthlyRevenue: {
            $sum: { $cond: [{ $gte: ['$createdAt', thirtyDaysAgo] }, '$totalAmount', 0] },
          },
        },
      },
    ]),
    // Daily revenue over last 7 days
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo },
          orderStatus: { $nin: ['Cancelled', 'Rejected'] },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    // Weekly buckets over last 30 days
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: thirtyDaysAgo },
          orderStatus: { $nin: ['Cancelled', 'Rejected'] },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-W%V', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    // Monthly revenue over last 6 months
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo },
          orderStatus: { $nin: ['Cancelled', 'Rejected'] },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    // Most popular food items
    Order.aggregate([
      { $match: { orderStatus: { $nin: ['Cancelled', 'Rejected'] } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.foodItem',
          name: { $first: '$items.name' },
          quantitySold: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        },
      },
      { $sort: { quantitySold: -1 } },
      { $limit: 8 },
    ]),
    // Status breakdown
    Order.aggregate([
      {
        $group: {
          _id: '$orderStatus',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]),
    // Revenue by category
    Order.aggregate([
      { $match: { orderStatus: { $nin: ['Cancelled', 'Rejected'] } } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'fooditems',
          localField: 'items.foodItem',
          foreignField: '_id',
          as: 'food',
        },
      },
      { $unwind: { path: '$food', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'categories',
          localField: 'food.category',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ['$cat.name', 'Other'] },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          itemsSold: { $sum: '$items.quantity' },
        },
      },
      { $sort: { revenue: -1 } },
    ]),
  ]);

  const summary = summaryTotals[0] || {
    totalRevenue: 0,
    totalOrders: 0,
    avgOrderValue: 0,
    dailyRevenue: 0,
    weeklyRevenue: 0,
    monthlyRevenue: 0,
  };

  // Fill in missing days in last 7 days so chart always shows continuous 7-day trend
  const dailyMap = new Map(dailySeries.map((d) => [d._id, d]));
  const filledDaily = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - i);
    const key = dt.toISOString().slice(0, 10);
    const label = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const entry = dailyMap.get(key);
    filledDaily.push({
      date: key,
      label,
      revenue: entry ? Math.round(entry.revenue * 100) / 100 : 0,
      orders: entry ? entry.orders : 0,
    });
  }

  res.json({
    success: true,
    data: {
      summary: {
        ...summary,
        avgOrderValue: Math.round((summary.avgOrderValue || 0) * 100) / 100,
      },
      dailySeries: filledDaily,
      weeklySeries: weeklySeries.map((w) => ({
        label: w._id,
        revenue: Math.round(w.revenue * 100) / 100,
        orders: w.orders,
      })),
      monthlySeries: monthlySeries.map((m) => ({
        label: m._id,
        revenue: Math.round(m.revenue * 100) / 100,
        orders: m.orders,
      })),
      popularDishes,
      statusBreakdown: statusBreakdown.map((s) => ({ status: s._id, count: s.count })),
      categoryRevenue: categoryRevenue.map((c) => ({
        category: c._id,
        revenue: Math.round(c.revenue * 100) / 100,
        itemsSold: c.itemsSold,
      })),
    },
  });
});

// GET /api/admin/settings & PUT /api/admin/settings
export const getSettings = asyncHandler(async (req, res) => {
  const settings = await getCanteenSettings();
  res.json({ success: true, data: { settings } });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await getCanteenSettings();
  const { canteenName, isOpen, openingTime, closingTime, taxRate, allowOrders, announcement } =
    req.body;

  if (canteenName !== undefined) settings.canteenName = canteenName;
  if (isOpen !== undefined) settings.isOpen = Boolean(isOpen);
  if (openingTime !== undefined) settings.openingTime = openingTime;
  if (closingTime !== undefined) settings.closingTime = closingTime;
  if (taxRate !== undefined) {
    const rate = Number(taxRate);
    if (Number.isNaN(rate) || rate < 0 || rate > 30) {
      throw new ApiError(400, 'Tax rate must be between 0% and 30%.');
    }
    settings.taxRate = rate;
  }
  if (allowOrders !== undefined) settings.allowOrders = Boolean(allowOrders);
  if (announcement !== undefined) settings.announcement = announcement;

  await settings.save();

  res.json({
    success: true,
    message: 'Canteen settings updated.',
    data: { settings },
  });
});
