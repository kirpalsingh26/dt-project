import { Link } from 'react-router-dom';
import { Clock, Minus, Plus } from 'lucide-react';
import { resolveImageUrl } from '../services/api';
import { formatCurrency } from '../utils/format';
import { useCart } from '../context/CartContext';
import { RatingBadge } from './StarRating';

export const FoodCard = ({ item, onAddToCart, detailPath }) => {
  const targetDetail = detailPath || `/student/food/${item._id}`;
  const { items: cartItems, addItem, updateQuantity } = useCart();

  const cartEntry = cartItems.find((entry) => entry._id === item._id);
  const cartQty = cartEntry?.quantity || 0;
  const inCart = cartQty > 0;

  const handleAdd = () => {
    if (onAddToCart) onAddToCart(item);
    else addItem(item, 1);
  };

  return (
    <div
      className={`group flex flex-col overflow-hidden rounded-xl border bg-[#FFFDF9] transition-colors duration-150 ${
        inCart
          ? 'border-[#C84B18] ring-1 ring-[#C84B18]/20'
          : 'border-[#E6DFD3] hover:border-[#CFC4B2]'
      }`}
    >
      <Link to={targetDetail} className="relative block aspect-[16/10] overflow-hidden bg-[#F3EDE3]">
        <img
          src={resolveImageUrl(item.image)}
          alt={item.name}
          loading="lazy"
          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
            !item.isAvailable ? 'grayscale opacity-60' : ''
          }`}
        />

        {(item.isTodaysSpecial || item.category?.name) && (
          <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
            {item.isTodaysSpecial && (
              <span className="rounded-md bg-[#C84B18] px-2 py-0.5 text-[11px] font-semibold text-white">
                Special
              </span>
            )}
            {item.category?.name && (
              <span className="rounded-md bg-[#FFFDF9]/95 px-2 py-0.5 text-[11px] font-medium text-[#44403C]">
                {item.category.name}
              </span>
            )}
          </div>
        )}

        {!item.isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#1C1917]/40">
            <span className="rounded-md bg-[#FFFDF9] px-3 py-1 text-xs font-semibold text-[#1C1917]">
              Sold out
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={targetDetail}
            className="font-display text-base font-bold text-[#1C1917] transition-colors group-hover:text-[#C84B18] line-clamp-1"
          >
            {item.name}
          </Link>
          <span
            title={item.isVegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
            className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border ${
              item.isVegetarian ? 'border-emerald-700' : 'border-rose-700'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                item.isVegetarian ? 'bg-emerald-700' : 'bg-rose-700'
              }`}
            />
          </span>
        </div>

        <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#78716C] line-clamp-2">
          {item.description}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-[#EFE8DC] pt-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-bold tabular-nums text-[#1C1917]">
                {formatCurrency(item.price)}
              </span>
              <RatingBadge averageRating={item.averageRating} ratingCount={item.ratingCount} />
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#78716C] tabular-nums">
              <Clock className="h-3 w-3" />
              <span>~{item.preparationTime || 10} min</span>
            </div>
          </div>

          {inCart && item.isAvailable ? (
            <div className="inline-flex items-center rounded-lg border border-[#E6B8A2] bg-[#FDF2EC] p-0.5">
              <button
                type="button"
                onClick={() => updateQuantity(item._id, cartQty - 1)}
                aria-label={`Decrease ${item.name} quantity`}
                className="flex h-8 w-8 items-center justify-center rounded-md bg-white text-[#C84B18] transition-colors hover:bg-[#FCE7DC]"
              >
                <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
              </button>

              <span className="w-8 text-center font-mono text-xs font-bold tabular-nums text-[#9A3412]">
                {cartQty}
              </span>

              <button
                type="button"
                onClick={() => updateQuantity(item._id, cartQty + 1)}
                aria-label={`Increase ${item.name} quantity`}
                className="flex h-8 w-8 items-center justify-center rounded-md bg-[#C84B18] text-white transition-colors hover:bg-[#A93D12]"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!item.isAvailable}
              onClick={handleAdd}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1C1917] px-3.5 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#C84B18] disabled:cursor-not-allowed disabled:bg-[#E7E0D4] disabled:text-[#8A8178]"
            >
              <Plus className="h-3.5 w-3.5" />
              {item.isAvailable ? 'Add' : 'Sold out'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
