import { Check, ChefHat, Clock, PackageCheck, ShoppingBag, XCircle } from 'lucide-react';

const STEPS = [
  { key: 'Pending', label: 'Placed', icon: ShoppingBag },
  { key: 'Accepted', label: 'Accepted', icon: Check },
  { key: 'Preparing', label: 'Cooking', icon: ChefHat },
  { key: 'Ready for Pickup', label: 'Ready', icon: PackageCheck },
  { key: 'Completed', label: 'Picked up', icon: Clock },
];

export const OrderTimeline = ({ status }) => {
  if (status === 'Rejected' || status === 'Cancelled') {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
        <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
        <div>
          <p className="text-sm font-bold">Order {status}</p>
          <p className="text-xs text-rose-700">
            {status === 'Cancelled'
              ? 'Cancelled before kitchen preparation started.'
              : 'Declined by the kitchen counter.'}
          </p>
        </div>
      </div>
    );
  }

  const currentIndex = Math.max(
    0,
    STEPS.findIndex((s) => s.key === status)
  );

  return (
    <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      {STEPS.map((step, idx) => {
        const Icon = step.icon;
        const done = idx <= currentIndex;
        const active = idx === currentIndex;

        return (
          <div
            key={step.key}
            className="relative flex flex-1 items-center gap-3 sm:flex-col sm:text-center"
          >
            {idx < STEPS.length - 1 && (
              <div className="hidden sm:block absolute top-4.5 left-1/2 h-0.5 w-full bg-[#E6DFD3]">
                <div
                  className="h-full bg-[#C84B18] transition-all duration-300"
                  style={{ width: idx < currentIndex ? '100%' : '0%' }}
                />
              </div>
            )}
            <div
              className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                done
                  ? 'border-[#C84B18] bg-[#C84B18] text-white'
                  : 'border-[#DDD4C6] bg-[#FFFDF9] text-[#A8A29E]'
              } ${active ? 'ring-4 ring-[#FCE7DC]' : ''}`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <p
              className={`text-xs font-semibold ${
                done ? 'text-[#1C1917]' : 'text-[#A8A29E]'
              }`}
            >
              {step.label}
            </p>
          </div>
        );
      })}
    </div>
  );
};
