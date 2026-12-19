import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api, { resolveImageUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PageTransition } from '../../components/MotionPrimitives';
import { formatCurrency } from '../../utils/format';

export const StaffFoodAvailabilityPage = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);

  const loadItems = useCallback(async () => {
    try {
      const res = await api.get('/food?sort=name');
      setItems(res.data.data.items);
    } catch (err) {
      showToast({ title: 'Error', message: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleToggle = async (item) => {
    setTogglingId(item._id);
    try {
      const res = await api.patch(`/staff/food/${item._id}/availability`, {
        isAvailable: !item.isAvailable,
      });
      const updated = res.data.data.item;
      setItems((prev) => prev.map((f) => (f._id === updated._id ? updated : f)));
      showToast({
        title: updated.name,
        message: updated.isAvailable ? 'In stock' : 'Marked sold out',
        type: 'success',
        duration: 2400,
      });
    } catch (err) {
      showToast({ title: 'Toggle failed', message: err.message, type: 'error' });
    } finally {
      setTogglingId(null);
    }
  };

  const filtered = items.filter((f) => f.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917]">Stock &amp; Menu</h1>
          <p className="mt-1 text-sm text-[#78716C]">
            Toggle items sold out when the kitchen runs low
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu item..."
            className="w-full rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] py-2.5 pr-4 pl-10 text-sm outline-none focus:border-[#C84B18]"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item._id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={resolveImageUrl(item.image)}
                  alt={item.name}
                  className={`h-14 w-14 shrink-0 rounded-lg object-cover ${
                    !item.isAvailable ? 'grayscale opacity-60' : ''
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#1C1917]">{item.name}</p>
                  <p className="font-mono text-xs text-[#78716C] tabular-nums">
                    {item.category?.name} · {formatCurrency(item.price)}
                  </p>
                  <span
                    className={`mt-1 inline-block text-[11px] font-semibold ${
                      item.isAvailable ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {item.isAvailable ? 'In stock' : 'Sold out'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={togglingId === item._id}
                onClick={() => handleToggle(item)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors ${
                  item.isAvailable ? 'bg-emerald-600' : 'bg-[#D6CCB9]'
                }`}
                aria-label={`Toggle ${item.name} availability`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    item.isAvailable ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      )}
    </PageTransition>
  );
};
