import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

export const PageTransition = ({ children, className = '' }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.15, ease: 'easeOut' }}
    className={className}
  >
    {children}
  </motion.div>
);

export const AnimatedCard = ({ children, className = '', onClick }) => (
  <div
    onClick={onClick}
    className={`rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] transition-colors ${
      onClick ? 'cursor-pointer hover:border-[#CFC4B2]' : ''
    } ${className}`}
  >
    {children}
  </div>
);

export const PrimaryButton = ({
  children,
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  ...rest
}) => (
  <button
    type={type}
    disabled={disabled}
    onClick={onClick}
    className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#C84B18] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A93D12] active:translate-y-[0.5px] focus:outline-none focus:ring-2 focus:ring-[#C84B18]/25 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export const SecondaryButton = ({
  children,
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  ...rest
}) => (
  <button
    type={type}
    disabled={disabled}
    onClick={onClick}
    className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] px-4 py-2.5 text-sm font-semibold text-[#292524] transition-colors hover:border-[#C5B9A5] hover:bg-[#F5EFE6] focus:outline-none focus:ring-2 focus:ring-[#D6CCB9] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export const Modal = ({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#1C1917]/40"
        />
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className={`relative z-10 w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-6 shadow-xl`}
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-[#1C1917]">{title}</h3>
              {subtitle && <p className="mt-1 text-sm text-[#78716C]">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#78716C] transition-colors hover:bg-[#F3EDE3] hover:text-[#1C1917]"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {children}
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

export const SkeletonGrid = ({ count = 6, cols = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' }) => (
  <div className={`grid gap-5 ${cols}`}>
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="animate-pulse overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-4"
      >
        <div className="h-44 w-full rounded-lg bg-[#EFE8DC]" />
        <div className="mt-4 h-4 w-2/3 rounded bg-[#EFE8DC]" />
        <div className="mt-2 h-3 w-full rounded bg-[#EFE8DC]" />
        <div className="mt-4 flex justify-between">
          <div className="h-6 w-16 rounded bg-[#EFE8DC]" />
          <div className="h-9 w-24 rounded-lg bg-[#EFE8DC]" />
        </div>
      </div>
    ))}
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DDD4C6] bg-[#FFFDF9] px-6 py-14 text-center">
    {Icon && (
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] text-[#C84B18]">
        <Icon className="h-5 w-5" />
      </div>
    )}
    <h3 className="text-base font-bold text-[#1C1917]">{title}</h3>
    {description && <p className="mt-1.5 max-w-md text-sm text-[#78716C]">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
