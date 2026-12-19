import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, RotateCcw, Star, Ticket } from 'lucide-react';
import api, { resolveImageUrl } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { EmptyState, Modal, PageTransition } from '../../components/MotionPrimitives';
import { OrderRatingCard } from '../../components/StarRating';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/format';

export const MyOrdersPage = () => {
  const { addItem, setIsDrawerOpen } = useCart();
  const [tab, setTab] = useState('active');
  const [orders, setOrders] = useState([]);
  const [catalogMap, setCatalogMap] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [ratingTarget, setRatingTarget] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, foodRes] = await Promise.all([
        api.get('/orders/my-orders'),
        api.get('/food'),
      ]);
      setOrders(ordersRes.data.data.orders);
      setCatalogMap(new Map(foodRes.data.data.items.map((f) => [f._id, f])));
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useSocketEvent(
    'order:updated',
    useCallback((updated) => {
      setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
    }, [])
  );

  const activeOrders = useMemo(
    () =>
      orders.filter((o) =>
        ['Pending', 'Accepted', 'Preparing', 'Ready for Pickup'].includes(o.orderStatus)
      ),
    [orders]
  );

  const pastOrders = useMemo(
    () => orders.filter((o) => ['Completed', 'Rejected', 'Cancelled'].includes(o.orderStatus)),
    [orders]
  );

  const previousPurchases = useMemo(() => {
    const counts = new Map();
    for (const o of orders) {
      if (o.orderStatus === 'Cancelled' || o.orderStatus === 'Rejected') continue;
      for (const item of o.items) {
        const id = item.foodItem?._id || item.foodItem;
        const existing = counts.get(id) || {
          id,
          name: item.name,
          image: item.image,
          price: item.price,
          timesOrdered: 0,
        };
        existing.timesOrdered += item.quantity;
        counts.set(id, existing);
      }
    }
    return Array.from(counts.values()).sort((a, b) => b.timesOrdered - a.timesOrdered);
  }, [orders]);

  const displayed = tab === 'active' ? activeOrders : pastOrders;

  const handleReorder = (order) => {
    let added = 0;
    for (const entry of order.items) {
      const id = entry.foodItem?._id || entry.foodItem;
      const liveItem = catalogMap.get(id);
      if (liveItem && liveItem.isAvailable) {
        addItem(liveItem, entry.quantity);
        added += 1;
      }
    }
    if (added > 0) setIsDrawerOpen(true);
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917]">My Orders</h1>
          <p className="mt-1 text-sm text-[#78716C]">
            Active tokens, receipts, and quick reorders
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] p-1">
          {[
            { key: 'active', label: `Active (${activeOrders.length})` },
            { key: 'history', label: `History (${pastOrders.length})` },
            { key: 'purchases', label: `Ordered Before (${previousPurchases.length})` },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === item.key
                  ? 'bg-[#1C1917] text-[#FAF7F2]'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]"
            />
          ))}
        </div>
      ) : tab === 'purchases' ? (
        previousPurchases.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No past items yet"
            description="Items you order will show up here for one-tap reordering."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {previousPurchases.map((p) => {
              const liveItem = catalogMap.get(p.id);
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={resolveImageUrl(liveItem?.image || p.image)}
                      alt={p.name}
                      className="h-14 w-14 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1C1917]">{p.name}</p>
                      <p className="font-mono text-xs text-[#78716C] tabular-nums">
                        {p.timesOrdered}× ordered · {formatCurrency(liveItem?.price ?? p.price)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!liveItem?.isAvailable}
                    onClick={() => {
                      if (liveItem) {
                        addItem(liveItem, 1);
                        setIsDrawerOpen(true);
                      }
                    }}
                    className="shrink-0 rounded-lg bg-[#FCECE4] px-3 py-2 text-xs font-semibold text-[#9A3412] hover:bg-[#F9D8C7] disabled:opacity-40"
                  >
                    {liveItem?.isAvailable ? 'Add again' : 'Sold out'}
                  </button>
                </div>
              );
            })}
          </div>
        )
      ) : displayed.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={tab === 'active' ? 'No active orders' : 'No order history yet'}
          description={
            tab === 'active'
              ? 'Place an order from the menu to get a pickup token.'
              : 'Completed and cancelled orders appear here.'
          }
          action={
            <Link
              to="/student/menu"
              className="rounded-lg bg-[#C84B18] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A93D12]"
            >
              See menu
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {displayed.map((order) => (
            <div
              key={order._id}
              className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFE8DC] pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FCECE4] text-[#C84B18]">
                    <Ticket className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-bold text-[#1C1917]">
                        Token {order.pickupToken}
                      </span>
                      <StatusBadge status={order.orderStatus} />
                    </div>
                    <p className="font-mono text-xs text-[#78716C]">
                      {order.orderNumber} · {formatDateTime(order.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="font-mono text-lg font-bold tabular-nums text-[#1C1917]">
                    {formatCurrency(order.totalAmount)}
                  </p>
                  <p className="text-xs capitalize text-[#78716C]">
                    {order.paymentMethod.replace(/_/g, ' ')} · {order.paymentStatus}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-[#44403C]">
                  {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  {order.orderStatus === 'Completed' &&
                    (order.rating?.stars ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-2 font-mono text-xs font-bold text-amber-800">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                        {order.rating.stars}/5
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRatingTarget(order)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        <Star className="h-3.5 w-3.5" /> Rate
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() => handleReorder(order)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD4C6] bg-white px-3.5 py-2 text-xs font-semibold text-[#292524] hover:bg-[#F3EDE3]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reorder
                  </button>
                  <Link
                    to={`/student/track/${order._id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#C84B18] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A93D12]"
                  >
                    Details <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(ratingTarget)}
        onClose={() => setRatingTarget(null)}
        title="Rate order"
      >
        {ratingTarget && (
          <OrderRatingCard
            order={ratingTarget}
            onRated={(updated) => {
              setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
              setRatingTarget(null);
            }}
          />
        )}
      </Modal>
    </PageTransition>
  );
};
