import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { resolveImageUrl } from '../../services/api';
import { EmptyState, PageTransition, PrimaryButton } from '../../components/MotionPrimitives';
import { formatCurrency } from '../../utils/format';

export const CartPage = () => {
  const { items, summary, updateQuantity, removeItem, clearCart } = useCart();
  const navigate = useNavigate();

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917]">Your Tray</h1>
          <p className="mt-1 text-sm text-[#78716C]">
            Check items and quantities before placing your order
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-rose-700 hover:underline"
          >
            Clear tray
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your tray is empty"
          description="Pick something from the menu to place an order."
          action={
            <Link
              to="/student/menu"
              className="inline-flex items-center gap-2 rounded-lg bg-[#C84B18] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A93D12]"
            >
              Browse menu <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {items.map((item) => (
              <div
                key={item._id}
                className={`flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                  item.isAvailable
                    ? 'border-[#E6DFD3] bg-[#FFFDF9]'
                    : 'border-rose-200 bg-rose-50/50'
                }`}
              >
                <div className="flex items-center gap-4">
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.name}
                    className="h-18 w-18 shrink-0 rounded-lg object-cover"
                  />
                  <div>
                    <h3 className="font-display text-base font-bold text-[#1C1917]">
                      {item.name}
                    </h3>
                    <p className="font-mono text-xs text-[#78716C] tabular-nums">
                      {formatCurrency(item.price)} each · ~{item.preparationTime} min
                    </p>
                    {!item.isAvailable && (
                      <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800">
                        <AlertTriangle className="h-3.5 w-3.5" /> Sold out — remove to continue
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-5 sm:justify-end">
                  <div className="inline-flex items-center rounded-lg border border-[#DDD4C6] bg-[#FAF7F2]">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      className="p-2 text-[#57534E] hover:text-[#1C1917]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center font-mono text-sm font-bold tabular-nums text-[#1C1917]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={!item.isAvailable}
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      className="p-2 text-[#57534E] hover:text-[#1C1917] disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="w-20 text-right font-mono text-base font-bold tabular-nums text-[#1C1917]">
                    {formatCurrency(item.price * item.quantity)}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeItem(item._id)}
                    className="rounded-lg p-2 text-[#78716C] transition-colors hover:bg-rose-50 hover:text-rose-700"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4">
            <div className="sticky top-24 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6">
              <h2 className="font-display text-lg font-bold text-[#1C1917]">Summary</h2>

              <div className="mt-4 space-y-3 border-b border-[#EFE8DC] pb-4 text-sm">
                <div className="flex justify-between text-[#57534E]">
                  <span>Items ({summary.totalItems})</span>
                  <span className="font-mono font-semibold tabular-nums text-[#1C1917]">
                    {formatCurrency(summary.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#57534E]">
                  <span>Counter pickup</span>
                  <span className="font-semibold text-emerald-700">Free</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-[#292524]">Subtotal</span>
                <span className="font-mono text-xl font-bold tabular-nums text-[#1C1917]">
                  {formatCurrency(summary.subtotal)}
                </span>
              </div>

              {summary.hasUnavailable && (
                <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  Remove sold-out items before checkout.
                </div>
              )}

              <PrimaryButton
                disabled={summary.hasUnavailable}
                onClick={() => navigate('/student/checkout')}
                className="mt-5 w-full py-3"
              >
                Continue to checkout <ArrowRight className="h-4 w-4" />
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
};
