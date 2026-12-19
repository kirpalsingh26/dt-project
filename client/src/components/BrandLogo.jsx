import { Link } from 'react-router-dom';
import { UtensilsCrossed } from 'lucide-react';

export const BrandLogo = ({ to = '/', compact = false }) => {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#C84B18] text-[#FFFDF9] transition-colors duration-150 group-hover:bg-[#A93D12]">
        <UtensilsCrossed className="h-4.5 w-4.5 stroke-[2.2]" />
      </div>
      {!compact && (
        <div className="leading-none">
          <span className="block font-display text-[17px] font-bold tracking-tight text-[#1C1917]">
            Campus Canteen
          </span>
          <span className="mt-0.5 block text-[11px] font-medium text-[#78716C]">
            Main Block · Counter 1
          </span>
        </div>
      )}
    </Link>
  );
};
