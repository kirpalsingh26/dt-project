import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Ticket,
} from 'lucide-react';
import api, { resolveImageUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { FoodCard } from '../../components/FoodCard';
import { OrderTimeline } from '../../components/OrderTimeline';
import { PageTransition, SkeletonGrid } from '../../components/MotionPrimitives';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCurrency, formatTimeAgo } from '../../utils/format';

export const StudentDashboardPage = () => {
  const { user } = useAuth();
  const { items: cartItems, addItem, updateQuantity, syncCartWithCatalog } = useCart();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const [foodRes, catRes, ordersRes, settingsRes] = await Promise.all([
        api.get('/food?sort=popular'),
        api.get('/categories'),
        api.get('/orders/my-orders'),
        api.get('/settings/public'),
      ]);
      const items = foodRes.data.data.items;
      setFoods(items);
      syncCartWithCatalog(items);
      setCategories(catRes.data.data.categories);
      setOrders(ordersRes.data.data.orders);
      setSettings(settingsRes.data.data.settings);
    } catch {
      // Handled via empty states
    } finally {
      setLoading(false);
    }
  }, [syncCartWithCatalog]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useSocketEvent(
    'order:updated',
    useCallback((updatedOrder) => {
      setOrders((prev) => prev.map((o) => (o._id === updatedOrder._id ? updatedOrder : o)));
    }, [])
  );

  useSocketEvent(
    'food:updated',
    useCallback((updatedFood) => {
      setFoods((prev) => prev.map((f) => (f._id === updatedFood._id ? updatedFood : f)));
    }, [])
  );

  const activeOrder = useMemo(
    () =>
      orders.find((o) =>
        ['Pending', 'Accepted', 'Preparing', 'Ready for Pickup'].includes(o.orderStatus)
      ),
    [orders]
  );

  const todaysSpecials = useMemo(
    () => foods.filter((f) => f.isTodaysSpecial).slice(0, 3),
    [foods]
  );

  const featuredItems = useMemo(
    () => foods.filter((f) => f.isFeatured).slice(0, 3),
    [foods]
  );

  const popularDishes = useMemo(() => foods.slice(0, 6), [foods]);

  const recentlyOrderedItems = useMemo(() => {
    const foodMap = new Map(foods.map((f) => [f._id, f]));
    const seen = new Set();
    const list = [];
    for (const order of orders) {
      for (const item of order.items || []) {
        const id = item.foodItem?._id || item.foodItem;
        if (id && !seen.has(id) && foodMap.has(id)) {
          seen.add(id);
          list.push(foodMap.get(id));
        }
        if (list.length >= 4) return list;
      }
    }
    return list;
  }, [orders, foods]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    navigate(
      `/student/menu${searchTerm.trim() ? `?search=${encodeURIComponent(searchTerm.trim())}` : ''}`
    );
  };

  const greeting = (() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const isOpen = settings?.isOpen && settings?.allowOrders;

  return (
    <PageTransition className="space-y-8">
      {/* Header & Search */}
      <section className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  isOpen ? 'text-emerald-800' : 'text-rose-700'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${isOpen ? 'bg-emerald-600' : 'bg-rose-600'}`}
                />
                {isOpen ? 'Counter open' : 'Counter closed'}
              </span>
              {settings?.openingTime && (
                <span className="font-mono text-[#78716C] tabular-nums">
                  {settings.openingTime} – {settings.closingTime}
                </span>
              )}
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-bold text-[#1C1917] sm:text-3xl">
              {greeting}, {user?.name?.split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-[#78716C]">
              {settings?.announcement || 'Pick something from today’s menu or reorder a usual.'}
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex w-full max-w-md gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search dosa, coffee, burger..."
                className="w-full rounded-lg border border-[#DDD4C6] bg-[#FAF7F2] py-2.5 pr-4 pl-10 text-sm outline-none transition-colors focus:border-[#C84B18] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#1C1917] px-4 py-2.5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#C84B18]"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      {/* Active Order */}
      {activeOrder && (
        <section className="rounded-xl border border-[#C84B18]/40 bg-[#FFFDF9] p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#FCECE4] text-[#C84B18]">
                <Ticket className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#9A3412]">
                    Token {activeOrder.pickupToken}
                  </span>
                  <StatusBadge status={activeOrder.orderStatus} />
                </div>
                <p className="mt-0.5 text-sm font-semibold text-[#1C1917]">
                  <span className="font-mono">{activeOrder.orderNumber}</span> ·{' '}
                  {activeOrder.items.length} item{activeOrder.items.length === 1 ? '' : 's'} ·{' '}
                  <span className="font-mono tabular-nums">
                    {formatCurrency(activeOrder.totalAmount)}
                  </span>
                </p>
              </div>
            </div>

            <Link
              to={`/student/track/${activeOrder._id}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C84B18] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A93D12]"
            >
              Track order <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <OrderTimeline status={activeOrder.orderStatus} />
        </section>
      )}

      {/* Categories */}
      <section>
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#1C1917]">Categories</h2>
          <Link
            to="/student/menu"
            className="text-xs font-semibold text-[#C84B18] hover:text-[#A93D12]"
          >
            All items
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/student/menu?category=${cat.slug || cat._id}`}
              className="group flex items-center gap-3 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-2.5 transition-colors hover:border-[#C5B9A5]"
            >
              <img
                src={resolveImageUrl(cat.image)}
                alt={cat.name}
                className="h-11 w-11 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#1C1917] group-hover:text-[#C84B18]">
                  {cat.name}
                </p>
                <p className="truncate text-[11px] text-[#78716C]">View dishes</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Today's Special */}
      {todaysSpecials.length > 0 && (
        <section>
          <h2 className="mb-3.5 font-display text-lg font-bold text-[#1C1917]">
            Today&apos;s specials
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {todaysSpecials.map((item) => (
              <FoodCard key={item._id} item={item} onAddToCart={addItem} />
            ))}
          </div>
        </section>
      )}

      {/* Featured */}
      {featuredItems.length > 0 && (
        <section>
          <h2 className="mb-3.5 font-display text-lg font-bold text-[#1C1917]">Featured</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredItems.map((item) => (
              <FoodCard key={item._id} item={item} onAddToCart={addItem} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Ordered */}
      {recentlyOrderedItems.length > 0 && (
        <section>
          <div className="mb-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RotateCcw className="h-4.5 w-4.5 text-[#C84B18]" />
              <h2 className="font-display text-lg font-bold text-[#1C1917]">Order again</h2>
            </div>
            <Link
              to="/student/orders"
              className="text-xs font-semibold text-[#C84B18] hover:text-[#A93D12]"
            >
              History
            </Link>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyOrderedItems.map((item) => {
              const cartEntry = cartItems.find((entry) => entry._id === item._id);
              const cartQty = cartEntry?.quantity || 0;
              const inCart = cartQty > 0;

              return (
                <div
                  key={item._id}
                  className={`flex items-center justify-between gap-3 rounded-xl border bg-[#FFFDF9] p-3 ${
                    inCart ? 'border-[#C84B18]' : 'border-[#E6DFD3]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={resolveImageUrl(item.image)}
                      alt={item.name}
                      className="h-11 w-11 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1C1917]">{item.name}</p>
                      <p className="font-mono text-xs text-[#78716C] tabular-nums">
                        {formatCurrency(item.price)}
                      </p>
                    </div>
                  </div>
                  {inCart && item.isAvailable ? (
                    <div className="inline-flex shrink-0 items-center rounded-lg border border-[#E6B8A2] bg-[#FDF2EC] p-0.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item._id, cartQty - 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#C84B18] hover:bg-[#FCE7DC]"
                        aria-label={`Decrease ${item.name}`}
                      >
                        <Minus className="h-3 w-3 stroke-[2.5]" />
                      </button>
                      <span className="w-6 text-center font-mono text-xs font-bold tabular-nums text-[#9A3412]">
                        {cartQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item._id, cartQty + 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-md bg-[#C84B18] text-white hover:bg-[#A93D12]"
                        aria-label={`Increase ${item.name}`}
                      >
                        <Plus className="h-3 w-3 stroke-[2.5]" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!item.isAvailable}
                      onClick={() => addItem(item)}
                      className="shrink-0 rounded-lg bg-[#F4EFE6] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#FCECE4] hover:text-[#9A3412] disabled:opacity-40"
                    >
                      {item.isAvailable ? 'Add' : 'Sold out'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Popular */}
      <section>
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#1C1917]">Popular dishes</h2>
          <Link
            to="/student/menu"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#C84B18] hover:text-[#A93D12]"
          >
            Full menu <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <SkeletonGrid count={6} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {popularDishes.map((item) => (
              <FoodCard key={item._id} item={item} onAddToCart={addItem} />
            ))}
          </div>
        )}
      </section>

      {/* Recent Orders */}
      {orders.length > 0 && (
        <section className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-5 sm:p-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4.5 w-4.5 text-[#78716C]" />
              <h2 className="font-display text-base font-bold text-[#1C1917]">Recent orders</h2>
            </div>
            <Link
              to="/student/orders"
              className="text-xs font-semibold text-[#C84B18] hover:text-[#A93D12]"
            >
              View all
            </Link>
          </div>
          <div className="divide-y divide-[#EFE8DC]">
            {orders.slice(0, 4).map((o) => (
              <Link
                key={o._id}
                to={`/student/track/${o._id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-[#FAF7F2]"
              >
                <div>
                  <p className="text-sm font-semibold text-[#1C1917]">
                    <span className="font-mono">{o.orderNumber}</span>{' '}
                    <span className="ml-1 rounded bg-[#F3EDE3] px-1.5 py-0.5 font-mono text-xs font-bold text-[#292524]">
                      {o.pickupToken}
                    </span>
                  </p>
                  <p className="text-xs text-[#78716C]">
                    {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')} ·{' '}
                    {formatTimeAgo(o.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-bold tabular-nums text-[#1C1917]">
                    {formatCurrency(o.totalAmount)}
                  </span>
                  <StatusBadge status={o.orderStatus} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </PageTransition>
  );
};
