import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { resolveImageUrl } from '../services/api';
import { formatCurrency } from '../utils/format';

export const CartDrawer = () => {
  const { items, summary, isDrawerOpen, setIsDrawerOpen, updateQuantity, removeItem } = useCart();

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setIsDrawerOpen(false)}
            className="fixed inset-0 bg-[#1C1917]/35"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#E6DFD3] bg-[#FFFDF9] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E6DFD3] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] text-[#C84B18]">
                  <ShoppingBag className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#1C1917]">Your Tray</h2>
                  <p className="text-xs text-[#78716C] tabular-nums">
                    {summary.totalItems} {summary.totalItems === 1 ? 'item' : 'items'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="rounded-lg p-2 text-[#78716C] transition-colors hover:bg-[#F3EDE3] hover:text-[#1C1917]"
                aria-label="Close tray"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] text-[#78716C]">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <p className="font-semibold text-[#1C1917]">Your tray is empty</p>
                  <p className="mt-1 max-w-xs text-xs text-[#78716C]">
                    Pick something from the menu to place an order.
                  </p>
                  <Link
                    to="/student/menu"
                    onClick={() => setIsDrawerOpen(false)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#C84B18] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A93D12]"
                  >
                    See Menu <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item) => (
                    <div
                      key={item._id}
                      className={`flex gap-3 rounded-xl border p-3 ${
                        item.isAvailable
                          ? 'border-[#E6DFD3] bg-[#FFFDF9]'
                          : 'border-rose-200 bg-rose-50/50'
                      }`}
                    >
                      <img
                        src={resolveImageUrl(item.image)}
                        alt={item.name}
                        className="h-16 w-16 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-[#1C1917]">
                            {item.name}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeItem(item._id)}
                            className="rounded-md p-1 text-[#78716C] hover:bg-rose-50 hover:text-rose-700"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="font-mono text-xs text-[#78716C] tabular-nums">
                          {formatCurrency(item.price)} each
                        </p>
                        {!item.isAvailable && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700">
                            <AlertTriangle className="h-3 w-3" /> Sold out — remove to continue
                          </p>
                        )}
                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-lg border border-[#E6B8A2] bg-[#FDF2EC] p-0.5">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item._id, item.quantity - 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#C84B18] hover:bg-[#FCE7DC]"
                            >
                              <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
                            </button>
                            <span className="w-7 text-center font-mono text-xs font-bold tabular-nums text-[#9A3412]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item._id, item.quantity + 1)}
                              disabled={!item.isAvailable}
                              className="flex h-7 w-7 items-center justify-center rounded-md bg-[#C84B18] text-white hover:bg-[#A93D12] disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                            </button>
                          </div>
                          <span className="font-mono text-sm font-bold tabular-nums text-[#1C1917]">
                            {formatCurrency(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-[#E6DFD3] bg-[#FAF7F2] p-6">
                <div className="mb-4 flex items-center justify-between text-sm">
                  <span className="text-[#57534E]">Subtotal</span>
                  <span className="font-mono text-lg font-bold tabular-nums text-[#1C1917]">
                    {formatCurrency(summary.subtotal)}
                  </span>
                </div>
                {summary.hasUnavailable && (
                  <p className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    Remove sold-out items before checkout.
                  </p>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/student/cart"
                    onClick={() => setIsDrawerOpen(false)}
                    className="inline-flex items-center justify-center rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] px-4 py-2.5 text-sm font-semibold text-[#292524] hover:bg-[#F4EFE6]"
                  >
                    View Tray
                  </Link>
                  <Link
                    to={summary.hasUnavailable ? '/student/cart' : '/student/checkout'}
                    onClick={() => setIsDrawerOpen(false)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold text-white ${
                      summary.hasUnavailable
                        ? 'bg-stone-400'
                        : 'bg-[#C84B18] hover:bg-[#A93D12]'
                    }`}
                  >
                    Checkout <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
