import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/format';

export const MobileCartBar = ({ bottomOffsetClass = 'bottom-4' }) => {
  const { summary, setIsDrawerOpen } = useCart();

  return (
    <AnimatePresence>
      {summary.totalItems > 0 && (
        <motion.div
          initial={{ y: 72, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 72, opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className={`fixed inset-x-3 z-30 lg:hidden ${bottomOffsetClass}`}
        >
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="flex w-full items-center justify-between rounded-xl bg-[#1C1917] px-4 py-3 text-[#FAF7F2] shadow-lg"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                <ShoppingBag className="h-4.5 w-4.5" />
              </div>
              <div className="text-left">
                <p className="text-xs text-[#D6CCB9]">
                  {summary.totalItems} {summary.totalItems === 1 ? 'item' : 'items'}
                </p>
                <p className="font-mono text-sm font-bold tabular-nums text-white">
                  {formatCurrency(summary.subtotal)}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 rounded-lg bg-[#C84B18] px-3.5 py-2 text-xs font-semibold text-white">
              View Tray <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
