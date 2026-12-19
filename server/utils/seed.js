import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import FoodItem from '../models/FoodItem.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Counter from '../models/Counter.js';
import { getCanteenSettings } from '../models/Setting.js';

dotenv.config();

const categoriesSeed = [
  {
    name: 'Breakfast',
    description: 'Warm morning favorites, dosas, parathas, and wholesome bowls.',
    image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=800&q=80',
    sortOrder: 1,
  },
  {
    name: 'Lunch',
    description: 'Hearty rice bowls, thalis, pasta, and chef-crafted midday meals.',
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    sortOrder: 2,
  },
  {
    name: 'Snacks',
    description: 'Crispy bites, samosas, wraps, and quick study-break cravings.',
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
    sortOrder: 3,
  },
  {
    name: 'Beverages',
    description: 'Freshly brewed coffee, masala chai, smoothies, and chilled coolers.',
    image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80',
    sortOrder: 4,
  },
  {
    name: 'Fast Food',
    description: 'Gourmet burgers, stone-baked pizzas, fries, and toasted club sandwiches.',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
    sortOrder: 5,
  },
];

const seedDatabase = async () => {
  await connectDB();
  await getCanteenSettings();

  if (process.argv.includes('--reset')) {
    await Promise.all([
      Order.deleteMany({}),
      Payment.deleteMany({}),
      FoodItem.deleteMany({}),
      Category.deleteMany({}),
      Counter.deleteMany({}),
    ]);
  }

  // 1. Seed categories
  const categoryMap = new Map();
  for (const catData of categoriesSeed) {
    let cat = await Category.findOne({ name: catData.name });
    if (!cat) {
      cat = await Category.create(catData);
    }
    categoryMap.set(cat.name, cat._id);
  }

  // 2. Seed users across all 3 roles
  const demoUsers = [
    {
      name: 'Kirpal Singh',
      email: 'student@canteen.edu',
      password: 'Password123!',
      studentId: 'CS2026001',
      role: 'student',
      phone: '9876543210',
      department: 'Computer Science',
    },
    {
      name: 'Priya Nair',
      email: 'priya@canteen.edu',
      password: 'Password123!',
      studentId: 'EC2026014',
      role: 'student',
      phone: '9876543211',
      department: 'Electronics',
    },
    {
      name: 'Rohan Kulkarni',
      email: 'rohan@canteen.edu',
      password: 'Password123!',
      studentId: 'ME2026032',
      role: 'student',
      phone: '9876543212',
      department: 'Mechanical Engineering',
    },
    {
      name: 'Ananya Verma',
      email: 'ananya@canteen.edu',
      password: 'Password123!',
      studentId: 'BT2026019',
      role: 'student',
      phone: '9876543213',
      department: 'Biotechnology',
    },
    {
      name: 'Ramesh Verma',
      email: 'staff@canteen.edu',
      password: 'Password123!',
      role: 'staff',
      phone: '9876500100',
      department: 'Kitchen Operations',
    },
    {
      name: 'Sunita Devi',
      email: 'sunita.staff@canteen.edu',
      password: 'Password123!',
      role: 'staff',
      phone: '9876500101',
      department: 'Counter & Pickup',
    },
    {
      name: 'Dr. Meera Iyer',
      email: 'admin@canteen.edu',
      password: 'Password123!',
      role: 'admin',
      phone: '9876500001',
      department: 'Campus Administration',
    },
  ];

  const userMap = new Map();
  for (const u of demoUsers) {
    let existing = await User.findOne({ email: u.email });
    if (!existing) {
      existing = await User.create(u);
    }
    userMap.set(u.email, existing);
  }

  // 3. Seed 18 rich food items
  const foodsSeed = [
    {
      name: 'Masala Dosa Platter',
      description:
        'Crisp golden rice crepe stuffed with spiced potato masala, served with coconut chutney and piping hot sambar.',
      price: 75,
      image:
        'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Breakfast'),
      isFeatured: true,
      isTodaysSpecial: false,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 8,
      orderCount: 64,
    },
    {
      name: 'Avocado & Egg Toast',
      description:
        'Sourdough toast topped with smashed seasoned avocado, poached egg, microgreens, and chili flakes.',
      price: 110,
      image:
        'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Breakfast'),
      isFeatured: false,
      isTodaysSpecial: false,
      isVegetarian: false,
      isAvailable: true,
      preparationTime: 7,
      orderCount: 38,
    },
    {
      name: 'Aloo Paratha Combo',
      description:
        'Two flaky whole-wheat stuffed parathas served with chilled curd, butter pat, and tangy mango pickle.',
      price: 85,
      image:
        'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Breakfast'),
      isFeatured: false,
      isTodaysSpecial: true,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 10,
      orderCount: 52,
    },
    {
      name: 'Poha & Sev Bowl',
      description:
        'Lightly spiced flattened rice tempered with curry leaves, peanuts, lemon juice, and crunchy ratlami sev.',
      price: 45,
      image:
        'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Breakfast'),
      isFeatured: false,
      isTodaysSpecial: false,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 5,
      orderCount: 44,
    },
    {
      name: 'Paneer Tikka Rice Bowl',
      description:
        'Char-grilled smoky paneer cubes over fragrant jeera rice with mint yogurt drizzle and roasted veggies.',
      price: 145,
      image:
        'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Lunch'),
      isFeatured: true,
      isTodaysSpecial: true,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 12,
      orderCount: 82,
    },
    {
      name: 'Herb Grilled Chicken Bowl',
      description:
        'Tender herb-marinated chicken breast sliced over quinoa & brown rice with charred corn and garlic dressing.',
      price: 175,
      image:
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Lunch'),
      isFeatured: true,
      isTodaysSpecial: false,
      isVegetarian: false,
      isAvailable: true,
      preparationTime: 14,
      orderCount: 61,
    },
    {
      name: 'Creamy Alfredo Penne',
      description:
        'Al dente penne tossed in velvety garlic parmesan sauce with sautéed mushrooms, olives, and garlic bread.',
      price: 150,
      image:
        'https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Lunch'),
      isFeatured: false,
      isTodaysSpecial: false,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 12,
      orderCount: 49,
    },
    {
      name: 'Rajma Chawal Homestyle',
      description:
        'Slow-simmered Punjabi red kidney bean curry served over steamed basmati rice with kachumber salad.',
      price: 110,
      image:
        'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Lunch'),
      isFeatured: false,
      isTodaysSpecial: false,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 8,
      orderCount: 73,
    },
    {
      name: 'Crispy Punjabi Samosa (2 pcs)',
      description:
        'Golden flaky pastry triangles filled with spiced potatoes and green peas, served with tamarind & mint chutneys.',
      price: 40,
      image:
        'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Snacks'),
      isFeatured: true,
      isTodaysSpecial: false,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 5,
      orderCount: 112,
    },
    {
      name: 'Peri-Peri Loaded Fries',
      description:
        'Crisp hand-cut potato fries dusted with house peri-peri spice and topped with warm cheddar cheese sauce.',
      price: 90,
      image:
        'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Snacks'),
      isFeatured: false,
      isTodaysSpecial: false,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 6,
      orderCount: 67,
    },
    {
      name: 'Smoky Paneer Wrap',
      description:
        'Warm tortilla stuffed with spiced paneer strips, crunchy slaw, pickled onions, and chipotle mayo.',
      price: 115,
      image:
        'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Snacks'),
      isFeatured: false,
      isTodaysSpecial: true,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 8,
      orderCount: 58,
    },
    {
      name: 'Steamed Veg Momos (6 pcs)',
      description:
        'Delicate dumplings stuffed with minced cabbage, carrots, and ginger, served with fiery red chili garlic dip.',
      price: 70,
      image:
        'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Snacks'),
      isFeatured: false,
      isTodaysSpecial: false,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 8,
      orderCount: 79,
    },
    {
      name: 'Iced Caramel Cold Coffee',
      description:
        'Double-shot espresso blended with chilled milk, house caramel syrup, and creamy cold foam.',
      price: 85,
      image:
        'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Beverages'),
      isFeatured: true,
      isTodaysSpecial: false,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 4,
      orderCount: 94,
    },
    {
      name: 'Kulhad Masala Chai',
      description:
        'Slow-brewed Assam tea infused with crushed cardamom, ginger, and cinnamon served piping hot.',
      price: 30,
      image:
        'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Beverages'),
      isFeatured: false,
      isTodaysSpecial: false,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 4,
      orderCount: 128,
    },
    {
      name: 'Fresh Mango Mint Cooler',
      description:
        'Chilled Alphonso mango puree shaken with fresh lime, mint leaves, and sparkling soda.',
      price: 70,
      image:
        'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Beverages'),
      isFeatured: false,
      isTodaysSpecial: true,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 4,
      orderCount: 47,
    },
    {
      name: 'Crispy Smash Veg Burger',
      description:
        'Crunchy herb-vegetable patty layered with melted cheddar, caramelized onions, lettuce, and tangy house sauce on brioche.',
      price: 120,
      image:
        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Fast Food'),
      isFeatured: true,
      isTodaysSpecial: false,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 10,
      orderCount: 84,
    },
    {
      name: 'Margherita Artisan Pizza (8")',
      description:
        'Stone-baked thin crust topped with San Marzano tomato sauce, fresh mozzarella, and sweet basil.',
      price: 165,
      image:
        'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Fast Food'),
      isFeatured: true,
      isTodaysSpecial: false,
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 14,
      orderCount: 63,
    },
    {
      name: 'Spicy Chicken Club Sandwich',
      description:
        'Triple-decker toasted sandwich packed with grilled chicken, fried egg, crisp lettuce, and jalapeno mayo.',
      price: 140,
      image:
        'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&q=80',
      category: categoryMap.get('Fast Food'),
      isFeatured: false,
      isTodaysSpecial: false,
      isVegetarian: false,
      isAvailable: true,
      preparationTime: 9,
      orderCount: 55,
    },
  ];

  const foodList = [];
  for (const item of foodsSeed) {
    let doc = await FoodItem.findOne({ name: item.name });
    if (!doc) {
      doc = await FoodItem.create(item);
    }
    foodList.push(doc);
  }

  // 4. Seed realistic orders across the last 25 days + active kitchen queue
  const existingOrders = await Order.countDocuments();
  if (existingOrders < 12 && foodList.length >= 16) {
    const students = [
      userMap.get('student@canteen.edu'),
      userMap.get('priya@canteen.edu'),
      userMap.get('rohan@canteen.edu'),
      userMap.get('ananya@canteen.edu'),
    ].filter(Boolean);
    const staff = userMap.get('staff@canteen.edu');

    const now = new Date();
    const orderTemplates = [
      // Historical completed orders (for Recharts analytics & order history)
      { daysAgo: 21, studentIdx: 0, itemIndices: [4, 13], status: 'Completed' },
      { daysAgo: 18, studentIdx: 1, itemIndices: [15, 9], status: 'Completed' },
      { daysAgo: 15, studentIdx: 2, itemIndices: [0, 12], status: 'Completed' },
      { daysAgo: 12, studentIdx: 3, itemIndices: [7, 8], status: 'Completed' },
      { daysAgo: 10, studentIdx: 0, itemIndices: [16, 14], status: 'Completed' },
      { daysAgo: 8, studentIdx: 1, itemIndices: [6, 12], status: 'Completed' },
      { daysAgo: 6, studentIdx: 2, itemIndices: [5, 11], status: 'Completed' },
      { daysAgo: 5, studentIdx: 3, itemIndices: [1, 13], status: 'Completed' },
      { daysAgo: 4, studentIdx: 0, itemIndices: [4, 12], status: 'Completed' },
      { daysAgo: 3, studentIdx: 1, itemIndices: [15, 8], status: 'Completed' },
      { daysAgo: 2, studentIdx: 2, itemIndices: [2, 13], status: 'Cancelled' },
      { daysAgo: 2, studentIdx: 0, itemIndices: [0, 13], status: 'Completed' },
      { daysAgo: 1, studentIdx: 3, itemIndices: [16, 9], status: 'Completed' },
      { daysAgo: 1, studentIdx: 1, itemIndices: [10, 14], status: 'Completed' },
      // Today's completed + active kitchen board orders
      { daysAgo: 0, minsAgo: 140, studentIdx: 2, itemIndices: [7, 13], status: 'Completed' },
      { daysAgo: 0, minsAgo: 95, studentIdx: 3, itemIndices: [8, 12], status: 'Completed' },
      { daysAgo: 0, minsAgo: 22, studentIdx: 0, itemIndices: [4, 9], status: 'Ready for Pickup' },
      { daysAgo: 0, minsAgo: 14, studentIdx: 1, itemIndices: [15, 12], status: 'Preparing' },
      { daysAgo: 0, minsAgo: 8, studentIdx: 2, itemIndices: [16, 14], status: 'Accepted' },
      { daysAgo: 0, minsAgo: 3, studentIdx: 3, itemIndices: [11, 13], status: 'Pending' },
    ];

    for (let i = 0; i < orderTemplates.length; i++) {
      const tpl = orderTemplates[i];
      const student = students[tpl.studentIdx % students.length];
      const createdAt = new Date(now);
      if (tpl.daysAgo > 0) {
        createdAt.setDate(createdAt.getDate() - tpl.daysAgo);
        createdAt.setHours(10 + (i % 7), 15 + ((i * 7) % 40), 0, 0);
      } else {
        createdAt.setMinutes(createdAt.getMinutes() - (tpl.minsAgo || 10));
      }

      const dateKey = `${createdAt.getFullYear()}${String(createdAt.getMonth() + 1).padStart(
        2,
        '0'
      )}${String(createdAt.getDate()).padStart(2, '0')}`;
      const seqNum = existingOrders + i + 1;
      const orderNumber = `SCC-${dateKey}-D${String(seqNum).padStart(3, '0')}`;
      const pickupToken = `A-${101 + seqNum}`;

      const exists = await Order.findOne({ orderNumber });
      if (exists) continue;

      const items = tpl.itemIndices.map((idx, pos) => {
        const f = foodList[idx];
        return {
          foodItem: f._id,
          name: f.name,
          price: f.price,
          quantity: pos === 0 ? 1 : 2,
          image: f.image,
        };
      });

      const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
      const isPaid = tpl.status === 'Completed';

      const order = await Order.create({
        orderNumber,
        pickupToken,
        student: student._id,
        items,
        subtotal,
        tax: 0,
        totalAmount: subtotal,
        paymentMethod: 'pay_at_counter',
        paymentStatus: isPaid ? 'paid' : 'pending',
        orderStatus: tpl.status,
        estimatedPrepTime: 10,
        statusHistory: [
          {
            status: 'Pending',
            timestamp: createdAt,
            updatedBy: student._id,
            note: 'Order placed by student',
          },
          ...(tpl.status !== 'Pending'
            ? [
                {
                  status: tpl.status,
                  timestamp: new Date(createdAt.getTime() + 180000),
                  updatedBy: tpl.status === 'Cancelled' ? student._id : staff._id,
                  note: `Marked ${tpl.status}`,
                },
              ]
            : []),
        ],
        completedAt: isPaid ? new Date(createdAt.getTime() + 600000) : undefined,
        createdAt,
        updatedAt: createdAt,
      });

      await Payment.create({
        order: order._id,
        student: student._id,
        amount: subtotal,
        method: 'pay_at_counter',
        gateway: 'counter',
        transactionId: `CTR-${orderNumber}`,
        status: order.paymentStatus,
      });
    }

    const todayKey = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;
    await Counter.findOneAndUpdate(
      { key: `order:${todayKey}` },
      { $set: { seq: 30 } },
      { upsert: true }
    );
    await Counter.findOneAndUpdate(
      { key: `token:${todayKey}` },
      { $set: { seq: 30 } },
      { upsert: true }
    );
  }

  console.log('Database seeded with rich dummy data successfully.');
};

seedDatabase()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  });
