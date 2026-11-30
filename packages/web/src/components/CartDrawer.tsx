import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { useCartStore } from '../stores/cart-store';
import { useTranslation } from '../i18n';
import { getLocalDishImage, handleDishImageError } from '../lib/dish-helpers';

export function CartDrawer() {
  const navigate = useNavigate();
  const { items, isDrawerOpen, closeDrawer, updateQuantity, removeItem, totalItems } = useCartStore();
  const { t, formatPrice } = useTranslation();

  useEffect(() => {
    if (!isDrawerOpen || typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDrawer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.basePrice * item.quantity, 0);
  const itemCount = totalItems();

  const getTasteLabel = (key: string) => {
    const attr = t.taste.attributes[key as keyof typeof t.taste.attributes];
    return attr ? attr.name.split(' (')[0] : key;
  };

  const handleCheckout = () => {
    closeDrawer();
    navigate('/checkout');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t.cart.title}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label={t.common.close}
        onClick={closeDrawer}
        className="fixed inset-0 bg-[#1A1D1A]/35 backdrop-blur-xs transition-opacity"
      />

      {/* Slide-over panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#FBF9F5] border-l border-[#E5DFD2] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E5DFD2]">
          <div className="flex items-center gap-2.5">
            <h2 className="font-serif-editorial text-2xl font-medium tracking-tight text-[#1A1D1A]">
              {t.cart.title}
            </h2>
            {itemCount > 0 && (
              <span className="rounded-full bg-[#E8F0E8] px-2.5 py-0.5 text-xs font-bold text-[#0B3B24]">
                {itemCount}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label={t.common.close}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5DFD2] bg-white text-sm font-semibold text-[#4B554D] hover:bg-[#F3EFE6] hover:text-[#1A1D1A] transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F0E8] text-3xl">
                🥢
              </div>
              <h3 className="font-serif-editorial text-xl font-medium text-[#1A1D1A] mb-2">
                {t.cart.emptyTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#4B554D] max-w-xs mb-6 leading-relaxed">
                {t.cart.emptySubtitle}
              </p>
              <Link
                to="/menu"
                onClick={closeDrawer}
                className="inline-flex items-center justify-center rounded-full bg-[#0B3B24] px-6 py-3 text-xs sm:text-sm font-semibold text-[#FBF9F5] hover:bg-[#082D1B] transition-colors"
              >
                {t.cart.exploreMenu} →
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item, idx) => {
                const slug = item.dishSlug || 'pho-bo';
                const tasteEntries = Object.entries(item.tasteValues || {});

                return (
                  <div
                    key={`${item.dishId}-${idx}`}
                    className="rounded-2xl bg-white p-4 border border-[#E5DFD2] transition-colors"
                  >
                    <div className="flex gap-3.5">
                      <Link
                        to={`/menu/${slug}`}
                        onClick={closeDrawer}
                        className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#E5DFD2] bg-[#F3EFE6]"
                      >
                        <img
                          src={getLocalDishImage(slug)}
                          alt={item.dishName}
                          onError={(e) => handleDishImageError(e, slug)}
                          className="h-full w-full object-cover"
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/menu/${slug}`}
                            onClick={closeDrawer}
                            className="font-serif-editorial text-base font-medium text-[#1A1D1A] hover:text-[#0B3B24] leading-snug line-clamp-1"
                          >
                            {item.dishName}
                          </Link>
                          <span className="shrink-0 text-sm font-bold text-[#0B3B24]">
                            {formatPrice(item.basePrice * item.quantity)}
                          </span>
                        </div>

                        <div className="mt-0.5 text-[11px] text-[#6B726C]">
                          {formatPrice(item.basePrice, false)}
                        </div>

                        {tasteEntries.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {tasteEntries.map(([k, v]) => (
                              <span
                                key={k}
                                className="rounded-full bg-[#E8F0E8] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B3B24]"
                              >
                                {getTasteLabel(k)}: {v}/5
                              </span>
                            ))}
                          </div>
                        )}

                        {item.substitutionIds.length > 0 && (
                          <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#F3EFE6] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B3B24] border border-[#E5DFD2]">
                            <span>🌿</span>
                            <span>{t.dish.substitutionsTitle}</span>
                          </div>
                        )}

                        {item.notes && (
                          <p className="mt-2 text-[11px] italic text-[#6B726C] line-clamp-2">
                            “{item.notes}”
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="mt-3.5 flex items-center justify-between pt-3 border-t border-[#E5DFD2]/70">
                      <div className="inline-flex items-center rounded-full border border-[#E5DFD2] bg-[#FBF9F5] p-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (item.quantity > 1) updateQuantity(idx, item.quantity - 1);
                            else removeItem(idx);
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-[#1A1D1A] hover:bg-[#E8F0E8] transition-colors"
                          aria-label="Decrease quantity"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-[#1A1D1A]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(idx, item.quantity + 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-[#1A1D1A] hover:bg-[#E8F0E8] transition-colors"
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="text-xs font-semibold text-[#C84B24] hover:underline"
                      >
                        {t.cart.removeItem}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-[#E5DFD2] bg-[#F3EFE6]/70 px-6 py-5 space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-[#4B554D]">{t.common.subtotal}</span>
              <span className="text-lg font-extrabold text-[#1A1D1A]">
                {formatPrice(subtotal)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full rounded-full bg-[#0B3B24] py-3.5 px-6 text-sm font-semibold text-[#FBF9F5] hover:bg-[#082D1B] transition-colors shadow-sm cursor-pointer"
            >
              {t.cart.proceedCheckout} →
            </button>

            <Link
              to="/cart"
              onClick={closeDrawer}
              className="block text-center text-xs font-semibold text-[#0B3B24] hover:underline"
            >
              {t.cart.title} →
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
