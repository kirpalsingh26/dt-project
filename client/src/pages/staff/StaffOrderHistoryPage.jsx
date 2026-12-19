import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, History, Search } from 'lucide-react';
import api from '../../services/api';
import { EmptyState, PageTransition } from '../../components/MotionPrimitives';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/format';

export const StaffOrderHistoryPage = () => {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get(
          `/staff/orders?scope=history${search.trim() ? `&search=${encodeURIComponent(search.trim())}` : ''}`
        );
        setOrders(res.data.data.orders);
      } catch {
        setOrders([]);
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917]">Order History</h1>
          <p className="mt-1 text-sm text-[#78716C]">
            Completed, declined, and cancelled orders
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order # or token..."
            className="w-full rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] py-2.5 pr-4 pl-10 text-sm outline-none focus:border-[#C84B18]"
          />
        </div>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]" />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={History}
          title="No past orders"
          description="Completed and cancelled orders will appear here."
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {orders.map((order) => (
              <div
                key={order._id}
                className="space-y-2.5 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-4"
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
                <p className="text-xs text-[#57534E] line-clamp-2">
                  {order.student?.name} ·{' '}
                  {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                </p>
                <div className="flex items-center justify-between border-t border-[#EFE8DC] pt-2.5">
                  <span className="font-mono font-bold tabular-nums text-[#1C1917]">
                    {formatCurrency(order.totalAmount)}
                  </span>
                  <Link
                    to={`/staff/orders/${order._id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DDD4C6] px-3 py-1.5 text-xs font-semibold text-[#292524]"
                  >
                    <Eye className="h-3.5 w-3.5" /> View
                  </Link>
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
                    <th className="px-5 py-3.5">Items</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Time</th>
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
                      <td className="max-w-xs truncate px-5 py-3.5 text-xs text-[#57534E]">
                        {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </td>
                      <td className="px-5 py-3.5 font-mono font-semibold tabular-nums text-[#1C1917]">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={order.orderStatus} />
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#78716C]">
                        {formatDateTime(order.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/staff/orders/${order._id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DDD4C6] px-2.5 py-1.5 text-xs font-semibold text-[#292524] hover:bg-[#F3EDE3]"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </PageTransition>
  );
};
