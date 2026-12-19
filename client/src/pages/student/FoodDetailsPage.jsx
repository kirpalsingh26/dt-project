import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Minus, Plus, ShoppingBag } from 'lucide-react';
import api, { resolveImageUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { FoodCard } from '../../components/FoodCard';
import { PageTransition, PrimaryButton } from '../../components/MotionPrimitives';
import { RatingBadge } from '../../components/StarRating';
import { formatCurrency } from '../../utils/format';

export const FoodDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items: cartItems, addItem, updateQuantity, setIsDrawerOpen } = useCart();

  const [item, setItem] = useState(null);
  const [related, setRelated] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setQuantity(1);
    api
      .get(`/food/${id}`)
      .then(async (res) => {
        if (!active) return;
        const doc = res.data.data.item;
        setItem(doc);
        if (doc.category?._id) {
          const relRes = await api.get(`/food?category=${doc.category._id}`);
          if (active) {
            setRelated(relRes.data.data.items.filter((f) => f._id !== doc._id).slice(0, 3));
          }
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useSocketEvent(
    'food:updated',
    useCallback(
      (updated) => {
        if (updated._id === id) setItem(updated);
      },
      [id]
    )
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="h-96 animate-pulse rounded-xl bg-[#EFE8DC]" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h2 className="font-display text-xl font-bold text-[#1C1917]">Item not found</h2>
        <p className="mt-2 text-sm text-[#78716C]">{error || 'This dish may have been removed.'}</p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-5 rounded-lg bg-[#C84B18] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Go back
        </button>
      </div>
    );
  }

  const menuPath = user?.role === 'student' ? '/student/menu' : '/menu';
  const cartEntry = cartItems.find((entry) => entry._id === item._id);
  const cartQty = cartEntry?.quantity || 0;
  const inCart = cartQty > 0;

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-10 px-4 py-6 sm:px-6 lg:px-8">
      <div>
        <Link
          to={menuPath}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#57534E] hover:text-[#C84B18]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to menu
        </Link>

        <div className="mt-5 grid gap-8 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-5 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#EFE8DC]">
              <img
                src={resolveImageUrl(item.image)}
                alt={item.name}
                className={`h-full w-full object-cover ${
                  !item.isAvailable ? 'grayscale opacity-70' : ''
                }`}
              />
              {item.isTodaysSpecial && (
                <span className="absolute top-3 left-3 rounded-md bg-[#C84B18] px-2.5 py-1 text-xs font-semibold text-white">
                  Today&apos;s Special
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {item.category?.name && (
                  <span className="rounded-md bg-[#F3EDE3] px-2.5 py-1 text-xs font-medium text-[#44403C]">
                    {item.category.name}
                  </span>
                )}
                <RatingBadge averageRating={item.averageRating} ratingCount={item.ratingCount} />
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                    item.isVegetarian
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-rose-50 text-rose-800'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      item.isVegetarian ? 'bg-emerald-700' : 'bg-rose-700'
                    }`}
                  />
                  {item.isVegetarian ? 'Veg' : 'Non-Veg'}
                </span>
                <span
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                    item.isAvailable
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-rose-50 text-rose-800'
                  }`}
                >
                  {item.isAvailable ? 'In stock' : 'Sold out'}
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-bold text-[#1C1917]">{item.name}</h1>
              <p className="mt-3 text-sm leading-relaxed text-[#57534E]">{item.description}</p>

              <div className="mt-6 flex items-center gap-6 rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] p-4">
                <div>
                  <p className="text-xs font-medium text-[#78716C]">Price</p>
                  <p className="font-mono text-2xl font-bold tabular-nums text-[#1C1917]">
                    {formatCurrency(item.price)}
                  </p>
                </div>
                <div className="h-9 w-px bg-[#E6DFD3]" />
                <div>
                  <p className="text-xs font-medium text-[#78716C]">Prep time</p>
                  <p className="flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums text-[#1C1917]">
                    <Clock className="h-4 w-4 text-[#C84B18]" />
                    ~{item.preparationTime || 10} min
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {inCart && item.isAvailable ? (
                <div className="flex w-full flex-wrap items-center gap-3">
                  <div className="inline-flex items-center rounded-lg border border-[#E6B8A2] bg-[#FDF2EC] p-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, cartQty - 1)}
                      className="flex h-10 w-10 items-center justify-center rounded-md bg-white text-[#C84B18] hover:bg-[#FCE7DC]"
                      aria-label="Decrease cart quantity"
                    >
                      <Minus className="h-4 w-4 stroke-[2.5]" />
                    </button>
                    <span className="w-11 text-center font-mono text-base font-bold tabular-nums text-[#9A3412]">
                      {cartQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, cartQty + 1)}
                      className="flex h-10 w-10 items-center justify-center rounded-md bg-[#C84B18] text-white hover:bg-[#A93D12]"
                      aria-label="Increase cart quantity"
                    >
                      <Plus className="h-4 w-4 stroke-[2.5]" />
                    </button>
                  </div>

                  <PrimaryButton onClick={() => setIsDrawerOpen(true)} className="flex-1 py-3.5">
                    <ShoppingBag className="h-4 w-4" />
                    In Tray · {formatCurrency(item.price * cartQty)}
                  </PrimaryButton>
                </div>
              ) : (
                <div className="flex w-full flex-wrap items-center gap-3">
                  <div className="inline-flex items-center rounded-lg border border-[#DDD4C6] bg-[#FFFDF9]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="p-3 text-[#57534E] hover:text-[#1C1917]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center font-mono text-sm font-bold tabular-nums text-[#1C1917]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                      className="p-3 text-[#57534E] hover:text-[#1C1917]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <PrimaryButton
                    disabled={!item.isAvailable}
                    onClick={() => addItem(item, quantity)}
                    className="flex-1 py-3.5"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {item.isAvailable
                      ? `Add to tray · ${formatCurrency(item.price * quantity)}`
                      : 'Sold out'}
                  </PrimaryButton>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-xl font-bold text-[#1C1917]">
            More in {item.category?.name}
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((rel) => (
              <FoodCard
                key={rel._id}
                item={rel}
                detailPath={user?.role === 'student' ? `/student/food/${rel._id}` : `/food/${rel._id}`}
                onAddToCart={addItem}
              />
            ))}
          </div>
        </section>
      )}
    </PageTransition>
  );
};
