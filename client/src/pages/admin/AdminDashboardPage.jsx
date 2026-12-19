import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  IndianRupee,
  Users,
  Utensils,
} from 'lucide-react';
import api from '../../services/api';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { AnimatedCard, PageTransition } from '../../components/MotionPrimitives';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCurrency, formatDateTime } from '../../utils/format';

export const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setStats(res.data.data.stats);
      setRecentOrders(res.data.data.recentOrders);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useSocketEvent('order:new', loadDashboard);
  useSocketEvent('order:updated', loadDashboard);

  const cards = [
    {
      label: 'Total Orders',
      value: stats?.totalOrders ?? 0,
      icon: ClipboardList,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      label: "Today's Revenue",
      value: formatCurrency(stats?.todaysRevenue ?? 0),
      icon: IndianRupee,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Students',
      value: stats?.totalStudents ?? 0,
      icon: Users,
      tone: 'bg-amber-50 text-amber-800',
    },
    {
      label: 'Menu Items',
      value: stats?.totalFoodItems ?? 0,
      icon: Utensils,
      tone: 'bg-[#FCECE4] text-[#C84B18]',
    },
    {
      label: 'Active Orders',
      value: stats?.pendingOrders ?? 0,
      icon: Clock,
      tone: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Completed',
      value: stats?.completedOrders ?? 0,
      icon: CheckCircle2,
      tone: 'bg-[#F3EDE3] text-[#44403C]',
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917]">Overview</h1>
          <p className="mt-1 text-sm text-[#78716C]">Today&apos;s orders, revenue, and stock</p>
        </div>

        <div className="flex gap-2.5">
          <Link
            to="/admin/food"
            className="rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] px-4 py-2 text-xs font-semibold text-[#292524] hover:bg-[#F3EDE3]"
          >
            Manage menu
          </Link>
          <Link
            to="/admin/analytics"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C84B18] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A93D12]"
          >
            Analytics <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <AnimatedCard key={card.label} className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                      {card.label}
                    </p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#1C1917]">
                      {card.value}
                    </p>
                  </div>
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-lg ${card.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </AnimatedCard>
            );
          })}
        </div>
      )}

      {/* Recent Orders */}
      <div className="overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]">
        <div className="flex items-center justify-between border-b border-[#EFE8DC] px-6 py-4">
          <h2 className="font-display text-base font-bold text-[#1C1917]">Recent orders</h2>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#C84B18] hover:text-[#A93D12]"
          >
            All orders <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#EFE8DC] bg-[#FAF7F2] text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              <tr>
                <th className="px-6 py-3">Token</th>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Items</th>
                <th className="px-6 py-3">Total</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Placed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DC]">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-xs text-[#78716C]">
                    No orders yet.
                  </td>
                </tr>
              ) : (
                recentOrders.map((o) => (
                  <tr key={o._id} className="hover:bg-[#FAF7F2]/80">
                    <td className="px-6 py-3.5">
                      <span className="font-mono font-bold text-[#9A3412]">{o.pickupToken}</span>
                      <p className="font-mono text-xs text-[#78716C]">{o.orderNumber}</p>
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-[#1C1917]">{o.student?.name}</p>
                      <p className="font-mono text-xs text-[#78716C]">
                        {o.student?.studentId || '—'}
                      </p>
                    </td>
                    <td className="max-w-xs truncate px-6 py-3.5 text-xs text-[#57534E]">
                      {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </td>
                    <td className="px-6 py-3.5 font-mono font-semibold tabular-nums text-[#1C1917]">
                      {formatCurrency(o.totalAmount)}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={o.orderStatus} />
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-[#78716C]">
                      {formatDateTime(o.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PageTransition>
  );
};
