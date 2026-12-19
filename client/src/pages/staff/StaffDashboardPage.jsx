import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChefHat,
  Clock,
  Eye,
  PackageCheck,
  RefreshCw,
  Search,
  Ticket,
  X,
} from 'lucide-react';
import api from '../../services/api';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { useToast } from '../../context/ToastContext';
import { Modal, PageTransition, SecondaryButton } from '../../components/MotionPrimitives';
import { formatCurrency, formatTimeAgo } from '../../utils/format';

const COLUMNS = [
  { key: 'Pending', title: 'Incoming', accent: 'border-amber-200 bg-amber-50/70' },
  { key: 'Accepted', title: 'Accepted', accent: 'border-sky-200 bg-sky-50/70' },
  { key: 'Preparing', title: 'Preparing', accent: 'border-[#E6B8A2] bg-[#FDF2EC]' },
  {
    key: 'Ready for Pickup',
    title: 'Ready',
    accent: 'border-emerald-200 bg-emerald-50/70',
  },
];

export const StaffDashboardPage = () => {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [mobileStage, setMobileStage] = useState('Pending');
  const [busyId, setBusyId] = useState(null);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchActiveOrders = useCallback(async () => {
    try {
      const res = await api.get('/staff/orders?scope=active');
      setOrders(res.data.data.orders);
    } catch (err) {
      showToast({ title: 'Load failed', message: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchActiveOrders();
  }, [fetchActiveOrders]);

  useSocketEvent(
    'order:new',
    useCallback((newOrder) => {
      setOrders((prev) => {
        if (prev.some((o) => o._id === newOrder._id)) return prev;
        return [...prev, newOrder];
      });
    }, [])
  );

  useSocketEvent(
    'order:updated',
    useCallback((updated) => {
      setOrders((prev) => {
        const active = ['Pending', 'Accepted', 'Preparing', 'Ready for Pickup'].includes(
          updated.orderStatus
        );
        if (!active) {
          return prev.filter((o) => o._id !== updated._id);
        }
        const exists = prev.some((o) => o._id === updated._id);
        return exists
          ? prev.map((o) => (o._id === updated._id ? updated : o))
          : [...prev, updated];
      });
    }, [])
  );

  const handleStatusChange = async (orderId, nextStatus, extra = {}) => {
    setBusyId(orderId);
    try {
      const res = await api.put(`/staff/orders/${orderId}/status`, {
        status: nextStatus,
        ...extra,
      });
      const updated = res.data.data.order;
      setOrders((prev) => {
        const active = ['Pending', 'Accepted', 'Preparing', 'Ready for Pickup'].includes(
          updated.orderStatus
        );
        return active
          ? prev.map((o) => (o._id === updated._id ? updated : o))
          : prev.filter((o) => o._id !== updated._id);
      });
      showToast({
        title: `Token ${updated.pickupToken}`,
        message: `Marked ${nextStatus}`,
        type: 'success',
        duration: 2600,
      });
    } catch (err) {
      showToast({ title: 'Update error', message: err.message, type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    await handleStatusChange(rejectTarget._id, 'Rejected', {
      rejectionReason: rejectionReason.trim() || 'Item unavailable in kitchen',
    });
    setRejectTarget(null);
    setRejectionReason('');
  };

  const filteredOrders = useMemo(() => {
    if (!search.trim()) return orders;
    const q = search.toLowerCase();
    return orders.filter(
      (o) =>
        o.pickupToken?.toLowerCase().includes(q) ||
        o.orderNumber?.toLowerCase().includes(q) ||
        o.student?.name?.toLowerCase().includes(q)
    );
  }, [orders, search]);

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-[#1C1917]">Kitchen Board</h1>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-600" />
              Live
            </span>
          </div>
          <p className="mt-1 text-sm text-[#78716C]">
            Accept orders, update cooking progress, and hand off by token
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search token or name..."
              className="w-full rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] py-2 pr-3 pl-9 text-sm outline-none focus:border-[#C84B18] sm:w-56"
            />
          </div>
          <SecondaryButton onClick={fetchActiveOrders} className="shrink-0 py-2">
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">Refresh</span>
          </SecondaryButton>
        </div>
      </div>

      {/* Mobile Stage Switcher */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 md:hidden">
        {COLUMNS.map((col) => {
          const count = filteredOrders.filter((o) => o.orderStatus === col.key).length;
          const active = mobileStage === col.key;
          return (
            <button
              key={col.key}
              type="button"
              onClick={() => setMobileStage(col.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#1C1917] text-[#FAF7F2]'
                  : 'border border-[#DDD4C6] bg-[#FFFDF9] text-[#57534E]'
              }`}
            >
              <span>{col.title}</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  active ? 'bg-white/20 text-white' : 'bg-[#F3EDE3] text-[#292524]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((c) => (
            <div
              key={c}
              className="h-80 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col) => {
            const colOrders = filteredOrders.filter((o) => o.orderStatus === col.key);
            return (
              <div
                key={col.key}
                className={`${
                  mobileStage === col.key ? 'flex' : 'hidden md:flex'
                } flex-col overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]`}
              >
                <div className={`flex items-center justify-between border-b px-4 py-3 ${col.accent}`}>
                  <h2 className="font-display text-sm font-bold text-[#1C1917]">{col.title}</h2>
                  <span className="rounded-md bg-white/90 px-2 py-0.5 font-mono text-xs font-bold text-[#1C1917]">
                    {colOrders.length}
                  </span>
                </div>

                <div className="min-h-[340px] flex-1 space-y-3 bg-[#FAF7F2]/60 p-3">
                  {colOrders.length === 0 ? (
                    <p className="py-12 text-center text-xs text-[#8A8178]">
                      No orders in {col.title.toLowerCase()}
                    </p>
                  ) : (
                    colOrders.map((order) => (
                      <div
                        key={order._id}
                        className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#FCECE4] px-2 py-0.5 font-mono text-sm font-bold text-[#9A3412]">
                              <Ticket className="h-3.5 w-3.5" />
                              {order.pickupToken}
                            </span>
                            <span className="text-[11px] text-[#78716C]">
                              {formatTimeAgo(order.createdAt)}
                            </span>
                          </div>
                          <Link
                            to={`/staff/orders/${order._id}`}
                            className="rounded-md p-1 text-[#78716C] hover:bg-[#F3EDE3] hover:text-[#1C1917]"
                            title="Order details"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                        </div>

                        <div className="mt-2.5">
                          <p className="text-xs font-semibold text-[#1C1917]">
                            {order.student?.name}{' '}
                            {order.student?.studentId && (
                              <span className="font-mono font-normal text-[#78716C]">
                                ({order.student.studentId})
                              </span>
                            )}
                          </p>
                          <p className="font-mono text-[11px] text-[#78716C]">
                            {order.orderNumber}
                          </p>
                        </div>

                        <ul className="mt-2.5 space-y-1 border-y border-[#EFE8DC] py-2 text-xs text-[#292524]">
                          {order.items.map((item, idx) => (
                            <li key={idx} className="flex justify-between gap-2">
                              <span className="font-medium">
                                {item.quantity}× {item.name}
                              </span>
                              <span className="font-mono text-[#78716C] tabular-nums">
                                {formatCurrency(item.price * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>

                        {order.notes && (
                          <p className="mt-2 rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                            Note: {order.notes}
                          </p>
                        )}

                        <div className="mt-2.5 flex items-center justify-between text-xs">
                          <span className="font-mono font-bold tabular-nums text-[#1C1917]">
                            {formatCurrency(order.totalAmount)}
                          </span>
                          <span className="text-[#78716C]">
                            {order.paymentMethod === 'pay_at_counter'
                              ? order.paymentStatus === 'paid'
                                ? 'Paid'
                                : 'Pay at counter'
                              : 'Paid online'}
                          </span>
                        </div>

                        <div className="mt-3 flex gap-2">
                          {order.orderStatus === 'Pending' && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === order._id}
                                onClick={() => handleStatusChange(order._id, 'Accepted')}
                                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#C84B18] px-3 py-2 text-xs font-semibold text-white hover:bg-[#A93D12] disabled:opacity-50"
                              >
                                <Check className="h-3.5 w-3.5" /> Accept
                              </button>
                              <button
                                type="button"
                                disabled={busyId === order._id}
                                onClick={() => setRejectTarget(order)}
                                className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}

                          {order.orderStatus === 'Accepted' && (
                            <button
                              type="button"
                              disabled={busyId === order._id}
                              onClick={() => handleStatusChange(order._id, 'Preparing')}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#C84B18] px-3 py-2 text-xs font-semibold text-white hover:bg-[#A93D12] disabled:opacity-50"
                            >
                              <ChefHat className="h-3.5 w-3.5" /> Start cooking
                            </button>
                          )}

                          {order.orderStatus === 'Preparing' && (
                            <button
                              type="button"
                              disabled={busyId === order._id}
                              onClick={() => handleStatusChange(order._id, 'Ready for Pickup')}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                            >
                              <PackageCheck className="h-3.5 w-3.5" /> Mark ready
                            </button>
                          )}

                          {order.orderStatus === 'Ready for Pickup' && (
                            <button
                              type="button"
                              disabled={busyId === order._id}
                              onClick={() => handleStatusChange(order._id, 'Completed')}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1C1917] px-3 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#292524] disabled:opacity-50"
                            >
                              <Clock className="h-3.5 w-3.5" /> Complete pickup
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Order Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Decline token ${rejectTarget?.pickupToken || ''}`}
        subtitle="Let the student know why the order couldn’t be made."
      >
        <textarea
          rows={3}
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          placeholder="e.g. Out of Masala Dosa batter..."
          className="w-full rounded-lg border border-[#DDD4C6] bg-white p-3 text-sm outline-none focus:border-[#C84B18]"
        />
        <div className="mt-5 flex justify-end gap-3">
          <SecondaryButton onClick={() => setRejectTarget(null)}>Cancel</SecondaryButton>
          <button
            type="button"
            onClick={confirmReject}
            className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Decline order
          </button>
        </div>
      </Modal>
    </PageTransition>
  );
};
