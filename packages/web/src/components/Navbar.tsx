import { Link, useLocation } from 'react-router';
import { useCartStore } from '../stores/cart-store';
import { useTasteStore } from '../stores/taste-store';
import { useAuthStore } from '../stores/auth-store';
import { useTranslation } from '../i18n';
import { LanguageSelector } from './LanguageSelector';

export function Navbar() {
  const location = useLocation();
  const { t } = useTranslation();
  const totalCartItems = useCartStore((state) => state.totalItems());
  const openDrawer = useCartStore((state) => state.openDrawer);
  const activeProfile = useTasteStore((state) => state.activeProfile);
  const { user, logout } = useAuthStore();

  const isStaffOrAdmin = Boolean(user && (user.role === 'STAFF' || user.role === 'ADMIN'));

  const navLinks = [
    { to: '/', label: t.nav.home },
    { to: '/taste-profiles', label: t.nav.tasteProfile },
    { to: '/menu', label: t.nav.menu },
    { to: '/orders/lookup', label: t.nav.orderLookup },
    ...(isStaffOrAdmin ? [{ to: '/staff/orders', label: t.nav.staffPortal }] : []),
  ];

  // Localize active profile name if it matches preset code
  const localizedProfileName =
    t.taste.presetProfiles[activeProfile.code as keyof typeof t.taste.presetProfiles]?.name ||
    activeProfile.name.split(' (')[0];

  return (
    <header className="sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur-md border-b border-[#E5DFD2]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F0E8] text-lg border border-[#0B3B24]/15 shrink-0">
            🍜
          </span>
          <div className="min-w-0">
            <div className="font-serif-editorial text-xl sm:text-2xl font-semibold tracking-tight text-[#1A1D1A] leading-none whitespace-nowrap">
              Vietnamese<span className="text-[#0B3B24] italic">Taste</span>
            </div>
            <div className="mt-0.5 text-[10px] font-semibold tracking-wider text-[#6B726C] uppercase max-w-[180px] xl:max-w-[250px] truncate">
              {t.nav.brandTagline}
            </div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 lg:gap-1.5">
          {navLinks.map((link) => {
            const isActive =
              link.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(link.to);
            const isStaffLink = link.to.startsWith('/staff');

            return (
              <Link
                key={link.to}
                to={link.to}
                className={`inline-flex items-center justify-center h-9 rounded-full px-3 lg:px-3.5 text-xs lg:text-[13px] font-semibold leading-none whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#0B3B24] text-[#FBF9F5]'
                    : isStaffLink
                      ? 'bg-[#E8F0E8] text-[#0B3B24] hover:bg-[#D8E7D8]'
                      : 'text-[#4B554D] hover:bg-[#F3EFE6] hover:text-[#1A1D1A]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language Switcher */}
          <LanguageSelector />

          {user ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 h-9 rounded-full border border-[#E5DFD2] bg-white px-3 text-xs font-semibold text-[#1A1D1A] hover:border-[#0B3B24]/40 whitespace-nowrap shrink-0 transition-colors"
              >
                <span className="max-w-[85px] xl:max-w-[120px] truncate">{user.name}</span>
                {(user.role === 'STAFF' || user.role === 'ADMIN') && (
                  <span className="rounded-full bg-[#E8F0E8] px-2 py-0.5 text-[10px] font-bold text-[#0B3B24] border border-[#0B3B24]/20 shrink-0">
                    {user.role === 'ADMIN' ? t.nav.roleAdmin : t.nav.roleStaff}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center h-9 text-xs font-semibold text-[#6B726C] hover:text-[#C84B24] transition-colors px-2 whitespace-nowrap shrink-0 cursor-pointer"
                title={t.nav.logout}
              >
                {t.nav.logout}
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 h-9 rounded-full border border-[#E5DFD2] bg-white px-3.5 text-xs font-semibold text-[#1A1D1A] hover:border-[#0B3B24]/40 hover:bg-[#F3EFE6] whitespace-nowrap shrink-0 transition-colors"
            >
              <span>{t.nav.login}</span>
            </Link>
          )}

          {/* Active Taste Badge */}
          <Link
            to="/taste-profiles"
            className="inline-flex items-center gap-1.5 h-9 rounded-full bg-[#E8F0E8] px-2.5 sm:px-3 text-xs font-semibold text-[#0B3B24] border border-[#0B3B24]/15 hover:bg-[#DCE8DC] whitespace-nowrap shrink-0 transition-colors"
            title={t.nav.changeTaste}
          >
            <span>{activeProfile.flag}</span>
            <span className="hidden xl:inline max-w-[110px] truncate">{localizedProfileName}</span>
          </Link>

          {/* Bag / Cart Drawer Trigger */}
          <button
            type="button"
            onClick={openDrawer}
            className="relative inline-flex items-center gap-1.5 h-9 rounded-full bg-[#0B3B24] px-3.5 text-xs font-semibold text-[#FBF9F5] hover:bg-[#082D1B] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            title={t.nav.cart}
            aria-label={t.nav.cart}
          >
            <span className="text-sm leading-none">🛍️</span>
            <span className="hidden lg:inline">{t.nav.cart}</span>
            {totalCartItems > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#C84B24] px-1.5 text-[11px] font-bold text-white">
                {totalCartItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Compact Mobile Navigation */}
      <nav className="flex md:hidden items-center gap-1.5 overflow-x-auto px-4 pb-2.5 pt-0.5">
        {navLinks.map((link) => {
          const isActive =
            link.to === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(link.to);
          const isStaffLink = link.to.startsWith('/staff');

          return (
            <Link
              key={link.to}
              to={link.to}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-[#0B3B24] text-[#FBF9F5]'
                  : isStaffLink
                    ? 'bg-[#E8F0E8] text-[#0B3B24]'
                    : 'bg-[#F3EFE6] text-[#4B554D]'
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
