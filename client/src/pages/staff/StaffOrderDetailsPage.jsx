import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ChefHat, PackageCheck, Ticket, User } from 'lucide-react';
import api, { resolveImageUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PageTransition, PrimaryButton, SecondaryButton } from '../../components/MotionPrimitives';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/format';

export const StaffOrderDetailsPage = () => {
  const { id } = useParams();
  const { showToast } = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      const res = await api.get(`/orders/${id}`);
      setOrder(res.data.data.order);
    } catch (err) {
      showToast({ title: 'Error', message: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const advanceStatus = async (status) => {
    setUpdating(true);
    try {
      const res = await api.put(`/staff/orders/${id}/status`, { status });
      setOrder(res.data.data.order);
      showToast({ title: 'Updated', message: `Order marked ${status}`, type: 'success' });
    } catch (err) {
      showToast({ title: 'Error', message: err.message, type: 'error' });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]" />;
  }

  if (!order) {
    return (
      <div className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-8 text-center">
        <p className="font-semibold text-[#292524]">Order not found.</p>
        <Link to="/staff" className="mt-3 inline-block text-sm font-semibold text-[#C84B18]">
          Back to Kitchen Board
        </Link>
      </div>
    );
  }

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/staff"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#57534E] hover:text-[#C84B18]"
        >
          <ArrowLeft className="h-4 w-4" /> Kitchen Board
        </Link>

        <div className="flex flex-wrap gap-2">
          {order.orderStatus === 'Pending' && (
            <PrimaryButton disabled={updating} onClick={() => advanceStatus('Accepted')}>
              <Check className="h-4 w-4" /> Accept
            </PrimaryButton>
          )}
          {order.orderStatus === 'Accepted' && (
            <PrimaryButton disabled={updating} onClick={() => advanceStatus('Preparing')}>
              <ChefHat className="h-4 w-4" /> Start cooking
            </PrimaryButton>
          )}
          {order.orderStatus === 'Preparing' && (
            <PrimaryButton disabled={updating} onClick={() => advanceStatus('Ready for Pickup')}>
              <PackageCheck className="h-4 w-4" /> Mark ready
            </PrimaryButton>
          )}
          {order.orderStatus === 'Ready for Pickup' && (
            <SecondaryButton
              disabled={updating}
              onClick={() => advanceStatus('Completed')}
              className="!border-[#1C1917] !bg-[#1C1917] !text-[#FAF7F2] hover:!bg-[#292524]"
            >
              Complete pickup
            </SecondaryButton>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE8DC] pb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FCECE4] px-2.5 py-1 font-mono text-lg font-bold text-[#9A3412]">
                <Ticket className="h-4.5 w-4.5" /> {order.pickupToken}
              </span>
              <StatusBadge status={order.orderStatus} />
            </div>
            <p className="mt-2 font-mono text-xs text-[#78716C]">
              {order.orderNumber} · Placed {formatDateTime(order.createdAt)}
            </p>
          </div>

          <div className="text-right">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#1C1917]">
              {formatCurrency(order.totalAmount)}
            </p>
            <p className="text-xs capitalize text-[#78716C]">
              {order.paymentMethod.replace(/_/g, ' ')} · {order.paymentStatus}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1C1917]">
              <User className="h-4 w-4 text-[#C84B18]" /> Student
            </h2>
            <div className="space-y-1 rounded-xl border border-[#EFE8DC] bg-[#FAF7F2] p-4 text-sm">
              <p className="font-semibold text-[#1C1917]">{order.student?.name}</p>
              <p className="font-mono text-xs text-[#57534E]">
                ID: {order.student?.studentId || '—'}
              </p>
              <p className="text-xs text-[#57534E]">{order.student?.email}</p>
              <p className="font-mono text-xs text-[#57534E]">
                Phone: {order.student?.phone || '—'}
              </p>
            </div>
            {order.notes && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <strong>Note:</strong> {order.notes}
              </div>
            )}
            {order.rating?.stars && (
              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <strong>Rating:</strong> {order.rating.stars}/5
                {order.rating.comment && ` — "${order.rating.comment}"`}
              </div>
            )}
          </div>

          <div>
            <h2 className="mb-3 text-sm font-bold text-[#1C1917]">Items</h2>
            <div className="divide-y divide-[#EFE8DC] rounded-xl border border-[#E6DFD3] px-4">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-3 text-sm">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={resolveImageUrl(item.image)}
                      alt={item.name}
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                    <span>
                      <strong className="font-mono">{item.quantity}×</strong> {item.name}
                    </span>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-[#1C1917]">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
};
