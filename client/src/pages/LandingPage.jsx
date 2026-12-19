import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, MapPin } from 'lucide-react';
import api, { resolveImageUrl } from '../services/api';
import { FoodCard } from '../components/FoodCard';
import { PageTransition, SkeletonGrid } from '../components/MotionPrimitives';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/format';

const PICKUP_NOTES = [
  {
    step: '1',
    title: 'Pick from live stock',
    description:
      'Menu items reflect what the kitchen is actually serving right now—sold-out dishes are greyed out automatically.',
  },
  {
    step: '2',
    title: 'Pay online or at pickup',
    description:
      'Check out with UPI/card via Razorpay or choose Pay at Counter and settle when you collect your tray.',
  },
  {
    step: '3',
    title: 'Watch for your token',
    description:
      'Every order gets a counter token like A-104. Head down to Main Block Ground Floor once it flips to Ready.',
  },
];

export const LandingPage = () => {
  const [featuredFoods, setFeaturedFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addItem } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const loadHomeData = async () => {
      try {
        const [foodRes, catRes, settingsRes] = await Promise.all([
          api.get('/food?sort=popular'),
          api.get('/categories'),
          api.get('/settings/public').catch(() => null),
        ]);
        if (!active) return;
        setFeaturedFoods(foodRes.data.data.items.slice(0, 6));
        setCategories(catRes.data.data.categories);
        if (settingsRes?.data?.data?.settings) {
          setSettings(settingsRes.data.data.settings);
        }
      } catch {
        // Handled cleanly via empty state
      } finally {
        if (active) setLoading(false);
      }
    };
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const menuLink = user?.role === 'student' ? '/student/menu' : '/menu';
  const isOpen = settings ? settings.isOpen && settings.allowOrders : true;

  return (
    <PageTransition>
      {/* Hero */}
      <section className="border-b border-[#E6DFD3] bg-[#FAF7F2]">
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#57534E]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917]">
                <span
                  className={`h-2 w-2 rounded-full ${isOpen ? 'bg-emerald-600' : 'bg-rose-600'}`}
                />
                {isOpen ? 'Counter open' : 'Counter closed'}
              </span>
              {settings?.openingTime && (
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-[#78716C]" />
                  {settings.openingTime} – {settings.closingTime}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#78716C]" />
                Main Block, Ground Floor
              </span>
            </div>

            <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-[#1C1917] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
              Grab lunch before the rush, not at the back of the line.
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#57534E]">
              See what&apos;s being cooked right now, order between lectures, and walk up to the
              counter only when your token is ready.
            </p>

            {settings?.announcement && (
              <p className="mt-4 rounded-lg border border-[#E6DFD3] bg-[#FFFDF9] px-3.5 py-2.5 text-xs text-[#44403C]">
                <span className="font-semibold text-[#9A3412]">Notice:</span> {settings.announcement}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to={menuLink}
                className="inline-flex items-center gap-2 rounded-lg bg-[#C84B18] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A93D12]"
              >
                See today&apos;s menu <ArrowRight className="h-4 w-4" />
              </Link>
              {!user && (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] px-5 py-3 text-sm font-semibold text-[#1C1917] transition-colors hover:border-[#C5B9A5] hover:bg-[#F3EDE3]"
                >
                  Create student account
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#FFFDF9]">
              <img
                src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80"
                alt="Freshly plated canteen meal"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="p-4">
                <div className="flex items-center justify-between border-b border-[#EFE8DC] pb-2.5">
                  <span className="text-xs font-semibold text-[#1C1917]">
                    Moving fast at the counter
                  </span>
                  <Link
                    to={menuLink}
                    className="text-xs font-semibold text-[#C84B18] hover:underline"
                  >
                    Full menu
                  </Link>
                </div>

                {loading ? (
                  <div className="mt-3 space-y-2.5">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="h-8 animate-pulse rounded bg-[#F3EDE3]" />
                    ))}
                  </div>
                ) : featuredFoods.length === 0 ? (
                  <p className="py-4 text-xs text-[#78716C]">Menu items will appear here.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-[#EFE8DC]">
                    {featuredFoods.slice(0, 3).map((item) => (
                      <li key={item._id}>
                        <Link
                          to={
                            user?.role === 'student'
                              ? `/student/food/${item._id}`
                              : `/food/${item._id}`
                          }
                          className="flex items-center justify-between gap-3 py-2.5 text-sm transition-colors hover:text-[#C84B18]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                item.isVegetarian ? 'bg-emerald-700' : 'bg-rose-700'
                              }`}
                            />
                            <span className="truncate font-medium text-[#1C1917]">{item.name}</span>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#57534E]">
                            {formatCurrency(item.price)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="border-b border-[#E6DFD3] bg-[#F4EFE6]/70 py-12 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-[#1C1917] sm:text-2xl">
              Browse by section
            </h2>
            <Link
              to={menuLink}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#C84B18] hover:text-[#A93D12]"
            >
              All items <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => navigate(`${menuLink}?category=${cat.slug || cat._id}`)}
                className="group overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-2.5 text-left transition-colors hover:border-[#C5B9A5]"
              >
                <div className="aspect-[4/3] overflow-hidden rounded-lg bg-[#EFE8DC]">
                  <img
                    src={resolveImageUrl(cat.image)}
                    alt={cat.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <h3 className="mt-2.5 font-display text-sm font-bold text-[#1C1917] group-hover:text-[#C84B18]">
                  {cat.name}
                </h3>
                <p className="mt-0.5 text-xs text-[#78716C] line-clamp-1">{cat.description}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Dishes */}
      <section id="menu-showcase" className="bg-[#FAF7F2] py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#1C1917]">
                Popular today
              </h2>
              <p className="mt-1 text-sm text-[#78716C]">
                Most ordered dishes from the counter this week
              </p>
            </div>
            <Link
              to={menuLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] px-4 py-2 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#F3EDE3]"
            >
              View full menu <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-7">
            {loading ? (
              <SkeletonGrid count={6} />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {featuredFoods.map((item) => (
                  <FoodCard
                    key={item._id}
                    item={item}
                    detailPath={
                      user?.role === 'student' ? `/student/food/${item._id}` : `/food/${item._id}`
                    }
                    onAddToCart={addItem}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Pickup Info */}
      <section id="pickup-info" className="border-t border-[#E6DFD3] bg-[#FFFDF9] py-12 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-xl font-bold text-[#1C1917]">
            How counter pickup works
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {PICKUP_NOTES.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] p-5"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#1C1917] font-mono text-xs font-bold text-[#FAF7F2]">
                  {item.step}
                </span>
                <h3 className="mt-3 font-display text-base font-bold text-[#1C1917]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#57534E]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageTransition>
  );
};
