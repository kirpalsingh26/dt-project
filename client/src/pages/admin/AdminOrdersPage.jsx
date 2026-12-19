import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Eye, Search } from 'lucide-react';
import api from '../../services/api';
import { EmptyState, Modal, PageTransition } from '../../components/MotionPrimitives';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/format';

const STATUS_OPTIONS = [
  'all',
  'Pending',
  'Accepted',
  'Preparing',
  'Ready for Pickup',
  'Completed',
  'Rejected',
  'Cancelled',
];

export const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (status !== 'all') params.set('status', status);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      const res = await api.get(`/admin/orders?${params.toString()}`);
      setOrders(res.data.data.orders);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [search, status, startDate, endDate]);

  useEffect(() => {
    const timer = setTimeout(loadOrders, 200);
    return () => clearTimeout(timer);
  }, [loadOrders]);

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#1C1917]">All Orders</h1>
        <p className="mt-1 text-sm text-[#78716C]">
          Filter by date or status and inspect receipts
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order #, token, student..."
            className="w-full rounded-lg border border-[#DDD4C6] bg-[#FAF7F2] py-2 pr-3 pl-9 text-sm outline-none focus:border-[#C84B18] focus:bg-white"
          />
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-[#DDD4C6] bg-white px-3 py-2 text-sm outline-none focus:border-[#C84B18]"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'all' ? 'All statuses' : opt}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          aria-label="Start date"
          className="rounded-lg border border-[#DDD4C6] bg-white px-3 py-2 font-mono text-sm outline-none focus:border-[#C84B18]"
        />

        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          aria-label="End date"
          className="rounded-lg border border-[#DDD4C6] bg-white px-3 py-2 font-mono text-sm outline-none focus:border-[#C84B18]"
        />
      </div>

      {loading ? (
        <div className="h-72 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]" />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No matching orders"
          description="Try clearing filters or changing the date range."
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {orders.map((order) => (
              <div
                key={order._id}
                className="space-y-3 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-base font-bold text-[#9A3412]">
                      {order.pickupToken}
                    </span>
                    <p className="font-mono text-xs text-[#78716C]">{order.orderNumber}</p>
                  </div>
                  <StatusBadge status={order.orderStatus} />
                </div>
                <div className="flex items-center justify-between text-xs text-[#57534E]">
                  <span>{order.student?.name}</span>
                  <span className="font-mono text-sm font-bold tabular-nums text-[#1C1917]">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[#EFE8DC] pt-2.5">
                  <span className="font-mono text-[11px] text-[#78716C]">
                    {formatDateTime(order.createdAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DDD4C6] px-3 py-1.5 text-xs font-semibold text-[#292524]"
                  >
                    <Eye className="h-3.5 w-3.5" /> Details
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E6DFD3] bg-[#FAF7F2] text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                  <tr>
                    <th className="px-5 py-3.5">Token</th>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Payment</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Placed</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {orders.map((order) => (
                    <tr key={order._id} className="hover:bg-[#FAF7F2]/80">
                      <td className="px-5 py-3.5">
                        <span className="font-mono font-bold text-[#9A3412]">
                          {order.pickupToken}
                        </span>
                        <p className="font-mono text-xs text-[#78716C]">{order.orderNumber}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#1C1917]">{order.student?.name}</p>
                        <p className="font-mono text-xs text-[#78716C]">
                          {order.student?.studentId || '—'}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 font-mono font-semibold tabular-nums text-[#1C1917]">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="px-5 py-3.5 text-xs capitalize text-[#57534E]">
                        {order.paymentMethod.replace(/_/g, ' ')} ·{' '}
                        <span className="font-semibold">{order.paymentStatus}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={order.orderStatus} />
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#78716C]">
                        {formatDateTime(order.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DDD4C6] px-3 py-1.5 text-xs font-semibold text-[#292524] hover:bg-[#F3EDE3]"
                        >
                          <Eye className="h-3.5 w-3.5" /> Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.orderNumber || ''}`}
        subtitle={`Token ${selectedOrder?.pickupToken || ''}`}
        maxWidth="max-w-xl"
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between rounded-lg border border-[#EFE8DC] bg-[#FAF7F2] p-3.5">
              <div>
                <p className="font-semibold text-[#1C1917]">{selectedOrder.student?.name}</p>
                <p className="text-xs text-[#78716C]">
                  {selectedOrder.student?.email} · {selectedOrder.student?.studentId || 'N/A'}
                </p>
              </div>
              <StatusBadge status={selectedOrder.orderStatus} />
            </div>

            <div className="divide-y divide-[#EFE8DC] rounded-lg border border-[#E6DFD3] px-4">
              {selectedOrder.items.map((item, i) => (
                <div key={i} className="flex justify-between py-2.5">
                  <span>
                    {item.quantity}× {item.name}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1 rounded-lg border border-[#EFE8DC] bg-[#FAF7F2] p-3.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#78716C]">Payment</span>
                <span className="font-semibold capitalize text-[#1C1917]">
                  {selectedOrder.paymentMethod.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#78716C]">Transaction ref</span>
                <span className="font-mono text-[#1C1917]">
                  {selectedOrder.paymentDetails?.transactionId || '—'}
                </span>
              </div>
              <div className="flex justify-between pt-1 text-sm font-bold text-[#1C1917]">
                <span>Total</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(selectedOrder.totalAmount)}
                </span>
              </div>
            </div>

            {selectedOrder.rating?.stars && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
                <p className="font-bold text-amber-900">
                  Rating: {selectedOrder.rating.stars}/5
                </p>
                {selectedOrder.rating.comment && (
                  <p className="mt-1 text-amber-800">&ldquo;{selectedOrder.rating.comment}&rdquo;</p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </PageTransition>
  );
};
