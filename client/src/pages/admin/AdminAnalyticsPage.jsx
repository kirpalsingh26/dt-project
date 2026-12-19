import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Calendar, IndianRupee, ShoppingBag, TrendingUp } from 'lucide-react';
import api from '../../services/api';
import { AnimatedCard, PageTransition } from '../../components/MotionPrimitives';
import { formatCurrency } from '../../utils/format';

const CHART_COLORS = ['#c84b18', '#0284c7', '#15803d', '#d97706', '#78716c', '#dc2626'];

export const AdminAnalyticsPage = () => {
  const [report, setReport] = useState(null);
  const [timeframe, setTimeframe] = useState('daily');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/reports')
      .then((res) => setReport(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]"
            />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]" />
      </div>
    );
  }

  const summary = report?.summary || {};
  const activeSeries =
    timeframe === 'daily'
      ? report?.dailySeries || []
      : timeframe === 'weekly'
        ? report?.weeklySeries || []
        : report?.monthlySeries || [];

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917]">Analytics</h1>
          <p className="mt-1 text-sm text-[#78716C]">Revenue trends and popular menu items</p>
        </div>

        <div className="inline-flex rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] p-1">
          {[
            { key: 'daily', label: 'Daily (7d)' },
            { key: 'weekly', label: 'Weekly (30d)' },
            { key: 'monthly', label: 'Monthly (6m)' },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTimeframe(t.key)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                timeframe === t.key
                  ? 'bg-[#1C1917] text-[#FAF7F2]'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatedCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              Today
            </span>
            <IndianRupee className="h-4.5 w-4.5 text-[#C84B18]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#1C1917]">
            {formatCurrency(summary.dailyRevenue)}
          </p>
        </AnimatedCard>

        <AnimatedCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              This week
            </span>
            <Calendar className="h-4.5 w-4.5 text-sky-700" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#1C1917]">
            {formatCurrency(summary.weeklyRevenue)}
          </p>
        </AnimatedCard>

        <AnimatedCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              This month
            </span>
            <TrendingUp className="h-4.5 w-4.5 text-emerald-700" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#1C1917]">
            {formatCurrency(summary.monthlyRevenue)}
          </p>
        </AnimatedCard>

        <AnimatedCard className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              Orders / Avg
            </span>
            <ShoppingBag className="h-4.5 w-4.5 text-amber-700" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#1C1917]">
            {summary.totalOrders || 0}{' '}
            <span className="text-sm font-medium text-[#78716C]">
              ({formatCurrency(summary.avgOrderValue)})
            </span>
          </p>
        </AnimatedCard>
      </div>

      {/* Main Sales Trend Chart */}
      <div className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#1C1917]">Sales trend</h2>
            <p className="text-xs text-[#78716C]">
              {timeframe} revenue excluding cancelled/declined orders
            </p>
          </div>
          <BarChart3 className="h-5 w-5 text-[#C84B18]" />
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activeSeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueWarm" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#c84b18" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#c84b18" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6DFD3" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#78716C' }} />
              <YAxis tick={{ fontSize: 12, fill: '#78716C' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFDF9',
                  borderColor: '#E6DFD3',
                  borderRadius: '10px',
                  fontSize: '12px',
                }}
                formatter={(val, name) => [
                  name === 'revenue' ? formatCurrency(val) : val,
                  name === 'revenue' ? 'Revenue' : 'Orders',
                ]}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#c84b18"
                strokeWidth={2.2}
                fillOpacity={1}
                fill="url(#revenueWarm)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Secondary Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-[#1C1917]">Top selling dishes</h2>
          <p className="mb-4 text-xs text-[#78716C]">Units sold</p>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={report?.popularDishes || []}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E6DFD3" />
                <XAxis type="number" tick={{ fontSize: 12, fill: '#78716C' }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={140}
                  tick={{ fontSize: 11, fill: '#292524' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFDF9',
                    borderColor: '#E6DFD3',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="quantitySold" name="Sold" fill="#c84b18" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-[#1C1917]">Status breakdown</h2>
          <p className="mb-4 text-xs text-[#78716C]">All orders by current status</p>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={report?.statusBreakdown || []}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {(report?.statusBreakdown || []).map((_, index) => (
                    <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFDF9',
                    borderColor: '#E6DFD3',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            {(report?.statusBreakdown || []).map((entry, idx) => (
              <div
                key={entry.status}
                className="flex items-center justify-between rounded-lg border border-[#EFE8DC] bg-[#FAF7F2] px-2.5 py-1.5"
              >
                <span className="flex items-center gap-1.5 text-[#44403C]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  {entry.status}
                </span>
                <span className="font-mono font-bold text-[#1C1917]">{entry.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageTransition>
  );
};
