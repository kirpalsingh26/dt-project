import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { getRoleHomePath } from '../utils/format';
import { CartDrawer } from '../components/CartDrawer';
import { MobileCartBar } from '../components/MobileCartBar';

export const PublicLayout = () => {
  const { isAuthenticated, user } = useAuth();
  const { summary, setIsDrawerOpen } = useCart();
  const location = useLocation();
  const showMobileCartBar =
    ['/', '/menu'].includes(location.pathname) || location.pathname.startsWith('/food/');

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F2] text-[#1C1917]">
      <header className="sticky top-0 z-40 border-b border-[#E6DFD3] bg-[#FAF7F2]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <BrandLogo to="/" />

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#57534E] md:flex">
            <Link to="/menu" className="transition-colors hover:text-[#1C1917]">
              Menu
            </Link>
            <a href="/#categories" className="transition-colors hover:text-[#1C1917]">
              Categories
            </a>
            <a href="/#pickup-info" className="transition-colors hover:text-[#1C1917]">
              Pickup Info
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] text-[#292524] transition-colors hover:border-[#C5B9A5] hover:bg-[#F5EFE6]"
              aria-label="Open cart"
            >
              <ShoppingBag className="h-4.5 w-4.5" />
              {summary.totalItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#C84B18] px-1 font-mono text-[10px] font-bold text-white">
                  {summary.totalItems}
                </span>
              )}
            </button>

            {isAuthenticated && user ? (
              <Link
                to={getRoleHomePath(user.role)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C84B18] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A93D12] sm:px-4 sm:text-sm"
              >
                Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-2.5 py-2 text-xs font-semibold text-[#44403C] transition-colors hover:bg-[#EFE8DC] sm:px-3.5 sm:text-sm"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] px-3 py-2 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#292524] sm:px-4 sm:text-sm"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#E6DFD3] bg-[#F4EFE6]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <BrandLogo to="/" />
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#57534E]">
                Order from the main block kitchen between classes and pick up at Counter 1 when your
                token is called.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1C1917]">
                Links
              </h4>
              <ul className="mt-3 space-y-2 text-sm text-[#57534E]">
                <li>
                  <Link to="/menu" className="hover:text-[#C84B18]">
                    Today&apos;s menu
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-[#C84B18]">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[#C84B18]">
                    Student registration
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1C1917]">
                Counter Hours
              </h4>
              <ul className="mt-3 space-y-2 text-sm text-[#57534E]">
                <li>Mon – Sat · 8:00 AM – 8:00 PM</li>
                <li>Main Block, Ground Floor</li>
                <li>canteen@campus.edu</li>
              </ul>
            </div>
          </div>
          <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-[#E6DFD3] pt-5 text-xs text-[#78716C] sm:flex-row sm:items-center">
            <p>&copy; {new Date().getFullYear()} Campus Canteen</p>
            <p>Pay online via UPI or cash at pickup.</p>
          </div>
        </div>
      </footer>

      {showMobileCartBar && <MobileCartBar bottomOffsetClass="bottom-4 pb-safe" />}
      <CartDrawer />
    </div>
  );
};
