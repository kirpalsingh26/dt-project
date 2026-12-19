import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Utensils } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { FoodCard } from '../../components/FoodCard';
import { EmptyState, PageTransition, SkeletonGrid } from '../../components/MotionPrimitives';

export const MenuPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { addItem, syncCartWithCatalog } = useCart();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [sort, setSort] = useState('popular');
  const [vegOnly, setVegOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => {
        setCategories(res.data.data.categories);
      })
      .catch(() => {});
  }, []);

  const fetchFoods = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category && category !== 'all') params.set('category', category);
      if (sort) params.set('sort', sort);
      if (vegOnly) params.set('veg', 'true');
      if (availableOnly) params.set('available', 'true');

      const res = await api.get(`/food?${params.toString()}`);
      const fetched = res.data.data.items;
      setItems(fetched);
      if (!search && category === 'all' && !vegOnly && !availableOnly) {
        syncCartWithCatalog(fetched);
      }
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [search, category, sort, vegOnly, availableOnly, syncCartWithCatalog]);

  useEffect(() => {
    const timer = setTimeout(fetchFoods, 180);
    return () => clearTimeout(timer);
  }, [fetchFoods]);

  useSocketEvent(
    'food:updated',
    useCallback((updatedFood) => {
      setItems((prev) => prev.map((f) => (f._id === updatedFood._id ? updatedFood : f)));
    }, [])
  );

  const handleCategoryChange = (slugOrAll) => {
    setCategory(slugOrAll);
    const next = new URLSearchParams(searchParams);
    if (slugOrAll === 'all') next.delete('category');
    else next.set('category', slugOrAll);
    setSearchParams(next, { replace: true });
  };

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917] sm:text-3xl">Menu</h1>
          <p className="mt-1 text-sm text-[#78716C]">
            Live kitchen availability from Main Block Counter 1
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              vegOnly
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-[#DDD4C6] bg-[#FFFDF9] text-[#57534E] hover:bg-[#F3EDE3]'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-700" /> Veg only
          </button>
          <button
            type="button"
            onClick={() => setAvailableOnly((a) => !a)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              availableOnly
                ? 'border-[#C84B18]/40 bg-[#FCECE4] text-[#9A3412]'
                : 'border-[#DDD4C6] bg-[#FFFDF9] text-[#57534E] hover:bg-[#F3EDE3]'
            }`}
          >
            Available now
          </button>
        </div>
      </div>

      {/* Search & Sort */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A8178]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dosa, cold coffee, samosa..."
            className="w-full rounded-lg border border-[#DDD4C6] bg-[#FAF7F2] py-2 pr-4 pl-10 text-sm outline-none transition-colors focus:border-[#C84B18] focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#8A8178]" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort menu"
            className="rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] px-3 py-2 text-sm font-medium text-[#292524] outline-none focus:border-[#C84B18]"
          >
            <option value="popular">Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => handleCategoryChange('all')}
          className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            category === 'all'
              ? 'bg-[#1C1917] text-[#FAF7F2]'
              : 'border border-[#DDD4C6] bg-[#FFFDF9] text-[#57534E] hover:bg-[#F3EDE3]'
          }`}
        >
          All
        </button>
        {categories.map((cat) => {
          const active = category === cat.slug || category === cat._id;
          return (
            <button
              key={cat._id}
              type="button"
              onClick={() => handleCategoryChange(cat.slug)}
              className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#1C1917] text-[#FAF7F2]'
                  : 'border border-[#DDD4C6] bg-[#FFFDF9] text-[#57534E] hover:bg-[#F3EDE3]'
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {/* Menu Grid */}
      {loading ? (
        <SkeletonGrid count={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Utensils}
          title="No dishes match"
          description="Try clearing the search box or switching categories."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                handleCategoryChange('all');
                setVegOnly(false);
                setAvailableOnly(false);
              }}
              className="rounded-lg bg-[#C84B18] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A93D12]"
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <FoodCard
              key={item._id}
              item={item}
              detailPath={user?.role === 'student' ? `/student/food/${item._id}` : `/food/${item._id}`}
              onAddToCart={addItem}
            />
          ))}
        </div>
      )}
    </PageTransition>
  );
};
