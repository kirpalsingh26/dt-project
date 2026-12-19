import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Ban, Clock, Receipt, Ticket } from 'lucide-react';
import api, { resolveImageUrl } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { useToast } from '../../context/ToastContext';
import { Modal, PageTransition, SecondaryButton } from '../../components/MotionPrimitives';
import { OrderTimeline } from '../../components/OrderTimeline';
import { OrderRatingCard } from '../../components/StarRating';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/format';

export const OrderTrackingPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { clearCart } = useCart();
  const { showToast } = useToast();

  useEffect(() => {
    if (searchParams.get('paid') === '1') {
      clearCart();
      showToast({
        title: 'Payment verified',
        message: 'Your order is in the kitchen queue.',
        type: 'success',
        duration: 5000,
      });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, clearCart, showToast]);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await api.get(`/orders/${id}`);
      setOrder(res.data.data.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useSocketEvent(
    'order:updated',
    useCallback(
      (updatedOrder) => {
        if (updatedOrder._id === id) {
          setOrder(updatedOrder);
        }
      },
      [id]
    )
  );

  const canCancel = order && ['Pending', 'Accepted'].includes(order.orderStatus);

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      const res = await api.put(`/orders/${id}/cancel`, {
        reason: 'Cancelled by student',
      });
      setOrder(res.data.data.order);
      setCancelOpen(false);
      showToast({
        title: 'Order cancelled',
        message: 'Your order has been cancelled.',
        type: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Could not cancel',
        message: err.message,
        type: 'error',
      });
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-44 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]" />
        <div className="h-64 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="font-bold text-rose-900">{error || 'Order not found'}</p>
        <Link
          to="/student/orders"
          className="mt-4 inline-flex rounded-lg border border-[#DDD4C6] bg-white px-4 py-2 text-xs font-semibold text-[#292524]"
        >
          Back to orders
        </Link>
      </div>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/student/orders"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#57534E] hover:text-[#C84B18]"
        >
          <ArrowLeft className="h-4 w-4" /> My orders
        </Link>

        {canCancel && (
          <SecondaryButton
            onClick={() => setCancelOpen(true)}
            className="border-rose-200 text-rose-700 hover:bg-rose-50"
          >
            <Ban className="h-4 w-4" /> Cancel order
          </SecondaryButton>
        )}
      </div>

      {/* Token & Status */}
      <section className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-6 border-b border-[#EFE8DC] pb-6 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                {order.orderNumber}
              </span>
              <StatusBadge status={order.orderStatus} />
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-[#1C1917]">
              {order.orderStatus === 'Ready for Pickup'
                ? 'Ready at Counter 1 — show your token'
                : order.orderStatus === 'Preparing'
                  ? 'Being prepared in the kitchen'
                  : order.orderStatus === 'Completed'
                    ? 'Picked up'
                    : 'Order status'}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[#78716C]">
              <Clock className="h-3.5 w-3.5" />
              Placed {formatDateTime(order.createdAt)} · Est. {order.estimatedPrepTime || 10} min
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-[#E6B8A2] bg-[#FDF2EC] px-5 py-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#C84B18] text-white">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9A3412]">
                Pickup Token
              </p>
              <p className="font-mono text-3xl font-bold tracking-tight text-[#1C1917]">
                {order.pickupToken}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-7">
          <OrderTimeline status={order.orderStatus} />
        </div>

        {order.rejectionReason && (
          <div className="mt-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
            <span className="font-bold">Kitchen note:</span> {order.rejectionReason}
          </div>
        )}
      </section>

      {order.orderStatus === 'Completed' && (
        <OrderRatingCard order={order} onRated={(updated) => setOrder(updated)} />
      )}

      {/* Items & Receipt */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6 lg:col-span-7">
          <div className="mb-4 flex items-center gap-2">
            <Receipt className="h-4.5 w-4.5 text-[#C84B18]" />
            <h2 className="font-display text-base font-bold text-[#1C1917]">Items</h2>
          </div>

          <div className="divide-y divide-[#EFE8DC]">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-3.5">
                <div className="flex items-center gap-3">
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.name}
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#1C1917]">{item.name}</p>
                    <p className="font-mono text-xs text-[#78716C] tabular-nums">
                      {item.quantity} × {formatCurrency(item.price)}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold tabular-nums text-[#1C1917]">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {order.notes && (
            <div className="mt-4 rounded-lg border border-[#EFE8DC] bg-[#FAF7F2] p-3 text-xs text-[#57534E]">
              <span className="font-semibold text-[#1C1917]">Note:</span> {order.notes}
            </div>
          )}
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6">
            <h2 className="font-display text-base font-bold text-[#1C1917]">Receipt</h2>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-[#57534E]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatCurrency(order.subtotal)}</span>
              </div>
              {order.tax > 0 && (
                <div className="flex justify-between text-[#57534E]">
                  <span>Tax</span>
                  <span className="font-mono tabular-nums">{formatCurrency(order.tax)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#EFE8DC] pt-2.5 font-bold text-[#1C1917]">
                <span>Total</span>
                <span className="font-mono text-lg tabular-nums text-[#C84B18]">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
              <div className="mt-3 flex justify-between rounded-lg border border-[#EFE8DC] bg-[#FAF7F2] p-3 text-xs">
                <span className="text-[#78716C]">Payment</span>
                <span className="font-semibold capitalize text-[#1C1917]">
                  {order.paymentMethod.replace(/_/g, ' ')} ({order.paymentStatus})
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6">
            <h2 className="font-display text-base font-bold text-[#1C1917]">Updates</h2>
            <div className="mt-4 space-y-3">
              {order.statusHistory?.map((entry, idx) => (
                <div key={idx} className="flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#1C1917]">{entry.status}</p>
                    {entry.note && <p className="text-[#78716C]">{entry.note}</p>}
                  </div>
                  <span className="shrink-0 font-mono text-[#78716C] tabular-nums">
                    {new Date(entry.timestamp).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel order?"
        subtitle="Orders can only be cancelled before the kitchen starts preparing them."
      >
        <p className="text-sm text-[#57534E]">
          Cancel <strong className="font-mono">{order.orderNumber}</strong> (Token{' '}
          <strong className="font-mono">{order.pickupToken}</strong>)?
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <SecondaryButton onClick={() => setCancelOpen(false)}>Keep order</SecondaryButton>
          <button
            type="button"
            disabled={cancelling}
            onClick={handleCancelOrder}
            className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {cancelling ? 'Cancelling...' : 'Cancel order'}
          </button>
        </div>
      </Modal>
    </PageTransition>
  );
};
