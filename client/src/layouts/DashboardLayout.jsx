import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Bell,
  ChefHat,
  ChevronDown,
  ClipboardList,
  FolderKanban,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Settings,
  ShoppingBag,
  ShoppingCart,
  User,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { CartDrawer } from '../components/CartDrawer';
import { MobileCartBar } from '../components/MobileCartBar';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getSocket } from '../services/socket';

const NAV_BY_ROLE = {
  student: [
    { to: '/student', label: 'Overview', icon: Home, end: true },
    { to: '/student/menu', label: 'Food Menu', icon: Utensils },
    { to: '/student/cart', label: 'Cart', icon: ShoppingCart },
    { to: '/student/orders', label: 'My Orders', icon: ClipboardList },
    { to: '/student/profile', label: 'Profile', icon: User },
  ],
  staff: [
    { to: '/staff', label: 'Live Orders', icon: ChefHat, end: true },
    { to: '/staff/availability', label: 'Stock & Menu', icon: PackageCheck },
    { to: '/staff/history', label: 'Order History', icon: History },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/food', label: 'Menu Items', icon: Utensils },
    { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
    { to: '/admin/orders', label: 'All Orders', icon: ClipboardList },
    { to: '/admin/users', label: 'Users & Staff', icon: Users },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ],
};

const ROLE_LABELS = {
  student: 'Student Account',
  staff: 'Kitchen Desk',
  admin: 'Canteen Admin',
};

export const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const { summary, setIsDrawerOpen } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const navItems = NAV_BY_ROLE[user?.role] || NAV_BY_ROLE.student;
  const mobileBottomItems =
    user?.role === 'admin'
      ? navItems.slice(0, 5).map((item) => ({
          ...item,
          shortLabel:
            item.label === 'Menu Items'
              ? 'Menu'
              : item.label === 'All Orders'
                ? 'Orders'
                : item.label === 'Users & Staff'
                  ? 'Users'
                  : item.label,
        }))
      : navItems.map((item) => ({
          ...item,
          shortLabel:
            item.label === 'Food Menu'
              ? 'Menu'
              : item.label === 'My Orders'
                ? 'Orders'
                : item.label === 'Live Orders'
                  ? 'Live'
                  : item.label === 'Stock & Menu'
                    ? 'Stock'
                    : item.label === 'Order History'
                      ? 'History'
                      : item.label,
        }));

  const showStudentMobileCartBar =
    user?.role === 'student' &&
    (location.pathname === '/student' ||
      location.pathname === '/student/menu' ||
      location.pathname.startsWith('/student/food/'));

  useEffect(() => {
    setMobileNavOpen(false);
    setProfileMenuOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !user) return undefined;

    const pushNotification = (item) => {
      setNotifications((prev) => [{ id: Date.now(), time: new Date(), ...item }, ...prev].slice(0, 12));
    };

    const onOrderReady = (payload) => {
      if (user.role === 'student') {
        showToast({
          title: `Token ${payload.pickupToken} is ready`,
          message: `Order ${payload.orderNumber} is waiting at Counter 1.`,
          type: 'order',
          duration: 7000,
        });
        pushNotification({
          title: `Token ${payload.pickupToken} Ready`,
          message: `${payload.orderNumber} is ready for pickup.`,
          to: `/student/track/${payload.orderId}`,
        });
      }
    };

    const onOrderUpdated = (order) => {
      if (user.role === 'student' && order.orderStatus !== 'Ready for Pickup') {
        showToast({
          title: `Order ${order.orderStatus}`,
          message: `${order.orderNumber} marked ${order.orderStatus}.`,
          type: 'info',
        });
        pushNotification({
          title: `Order ${order.orderStatus}`,
          message: `${order.orderNumber} (${order.pickupToken})`,
          to: `/student/track/${order._id}`,
        });
      }
    };

    const onNewOrder = (order) => {
      if (user.role === 'staff' || user.role === 'admin') {
        showToast({
          title: `New order · ${order.pickupToken}`,
          message: `${order.student?.name || 'Student'} (${order.items?.length || 1} item${
            (order.items?.length || 1) === 1 ? '' : 's'
          })`,
          type: 'order',
          duration: 6000,
        });
        pushNotification({
          title: `New Order ${order.pickupToken}`,
          message: `${order.orderNumber} · ₹${order.totalAmount}`,
          to: user.role === 'staff' ? `/staff/orders/${order._id}` : '/admin/orders',
        });
      }
    };

    socket.on('order:ready', onOrderReady);
    socket.on('order:updated', onOrderUpdated);
    socket.on('order:new', onNewOrder);

    return () => {
      socket.off('order:ready', onOrderReady);
      socket.off('order:updated', onOrderUpdated);
      socket.off('order:new', onNewOrder);
    };
  }, [user, showToast]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#FFFDF9] px-3.5 py-5">
      <div>
        <div className="px-2 pb-5 border-b border-[#EFE8DC]">
          <BrandLogo to={navItems[0].to} />
        </div>

        <p className="mt-5 mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
          {ROLE_LABELS[user?.role] || 'Workspace'}
        </p>

        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                    isActive
                      ? 'bg-[#FCECE4] font-semibold text-[#9A3412]'
                      : 'font-medium text-[#57534E] hover:bg-[#F4EFE6] hover:text-[#1C1917]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4.5 w-4.5 transition-colors ${
                        isActive ? 'text-[#C84B18]' : 'text-[#8A8178] group-hover:text-[#1C1917]'
                      }`}
                    />
                    <span className="flex-1">{item.label}</span>
                    {item.to === '/student/cart' && summary.totalItems > 0 && (
                      <span className="rounded-md bg-[#C84B18] px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                        {summary.totalItems}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#EFE8DC] pt-4">
        <div className="mb-2.5 rounded-lg border border-[#E6DFD3] bg-[#FAF7F2] p-3">
          <p className="truncate text-sm font-semibold text-[#1C1917]">{user?.name}</p>
          <p className="truncate text-xs text-[#78716C]">{user?.email}</p>
          {user?.studentId && (
            <p className="mt-1 font-mono text-[11px] font-semibold text-[#9A3412]">
              {user.studentId}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#57534E] transition-colors hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF7F2] text-[#1C1917]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 lg:border-r lg:border-[#E6DFD3] lg:bg-[#FFFDF9]">
        <div className="h-full overflow-y-auto">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-[#1C1917]/40"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative z-10 h-full w-72 border-r border-[#E6DFD3] bg-[#FFFDF9] shadow-xl"
            >
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="absolute top-4 right-4 rounded-lg p-1.5 text-[#78716C] hover:bg-[#F3EDE3] hover:text-[#1C1917]"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
              <SidebarContent />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E6DFD3] bg-[#FAF7F2]/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] p-2 text-[#44403C] hover:bg-[#F4EFE6] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium text-[#78716C]">
                {ROLE_LABELS[user?.role] || 'Campus Canteen'}
              </p>
              <p className="text-sm font-semibold text-[#1C1917]">Main Block · Counter 1</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user?.role === 'student' && (
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="relative inline-flex items-center gap-2 rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] px-3.5 py-2 text-sm font-semibold text-[#1C1917] transition-colors hover:border-[#C5B9A5] hover:bg-[#F4EFE6]"
              >
                <ShoppingBag className="h-4.5 w-4.5 text-[#C84B18]" />
                <span className="hidden sm:inline">Cart</span>
                {summary.totalItems > 0 && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-md bg-[#C84B18] px-1.5 font-mono text-[11px] font-bold text-white">
                    {summary.totalItems}
                  </span>
                )}
              </button>
            )}

            {/* Notifications Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] text-[#57534E] transition-colors hover:bg-[#F4EFE6]"
                aria-label="Notifications"
              >
                <Bell className="h-4.5 w-4.5" />
                {notifications.length > 0 && (
                  <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#C84B18]" />
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2 w-80 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-3 shadow-lg"
                  >
                    <div className="mb-2 flex items-center justify-between px-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                        Recent Updates
                      </span>
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setNotifications([])}
                          className="text-xs font-medium text-[#C84B18] hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="px-2 py-6 text-center text-xs text-[#78716C]">
                        No new alerts right now. Order status updates will show up here.
                      </p>
                    ) : (
                      <div className="max-h-72 space-y-1 overflow-y-auto">
                        {notifications.map((n) => (
                          <Link
                            key={n.id}
                            to={n.to || '#'}
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-lg p-2.5 transition-colors hover:bg-[#F4EFE6]"
                          >
                            <p className="text-xs font-semibold text-[#1C1917]">{n.title}</p>
                            <p className="mt-0.5 text-xs text-[#57534E]">{n.message}</p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-lg border border-[#DDD4C6] bg-[#FFFDF9] py-1.5 pr-3 pl-2 text-left transition-colors hover:bg-[#F4EFE6]"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#1C1917] text-xs font-bold text-[#FAF7F2]">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <span className="hidden max-w-[120px] truncate text-sm font-semibold text-[#292524] sm:block">
                  {user?.name}
                </span>
                <ChevronDown className="h-4 w-4 text-[#78716C]" />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2 w-56 rounded-xl border border-[#E6DFD3] bg-[#FFFDF9] p-2 shadow-lg"
                  >
                    <div className="border-b border-[#EFE8DC] px-3 py-2">
                      <p className="truncate text-sm font-semibold text-[#1C1917]">{user?.name}</p>
                      <p className="truncate text-xs text-[#78716C]">{user?.email}</p>
                    </div>
                    {user?.role === 'student' && (
                      <Link
                        to="/student/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#44403C] hover:bg-[#F4EFE6]"
                      >
                        <User className="h-4 w-4 text-[#78716C]" /> Profile Settings
                      </Link>
                    )}
                    <Link
                      to="/"
                      onClick={() => setProfileMenuOpen(false)}
                      className="mt-0.5 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#44403C] hover:bg-[#F4EFE6]"
                    >
                      <Home className="h-4 w-4 text-[#78716C]" /> Home Page
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main
          className={`mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 ${
            showStudentMobileCartBar && summary.totalItems > 0 ? 'pb-36 lg:pb-8' : 'pb-24 lg:pb-8'
          }`}
        >
          <Outlet />
        </main>
      </div>

      {showStudentMobileCartBar && (
        <MobileCartBar bottomOffsetClass="bottom-[4.35rem] mb-safe" />
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E6DFD3] bg-[#FFFDF9]/95 backdrop-blur-md pb-safe lg:hidden"
      >
        <div
          className="grid h-16 items-center px-1"
          style={{ gridTemplateColumns: `repeat(${mobileBottomItems.length}, minmax(0, 1fr))` }}
        >
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-semibold transition-colors ${
                    isActive ? 'text-[#C84B18]' : 'text-[#78716C]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="relative">
                      <Icon className="h-5 w-5" />
                      {item.to === '/student/cart' && summary.totalItems > 0 && (
                        <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C84B18] px-1 font-mono text-[9px] font-bold text-white">
                          {summary.totalItems}
                        </span>
                      )}
                    </div>
                    <span className="truncate max-w-[64px]">{item.shortLabel}</span>
                    {isActive && (
                      <span className="absolute top-0 h-0.5 w-8 rounded-full bg-[#C84B18]" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {user?.role === 'student' && <CartDrawer />}
    </div>
  );
};
