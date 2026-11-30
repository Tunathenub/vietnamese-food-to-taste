import { Link, useNavigate } from 'react-router';
import { useCartStore } from '../stores/cart-store';
import { useAuthStore } from '../stores/auth-store';
import { useTranslation } from '../i18n';

export function CartPage() {
  const navigate = useNavigate();
  const { items, updateQuantity, removeItem, clearCart } = useCartStore();
  const user = useAuthStore((state) => state.user);
  const { t, formatPrice } = useTranslation();

  const handleCheckoutClick = () => {
    navigate('/checkout');
  };

  const subtotal = items.reduce((sum, item) => sum + item.basePrice * item.quantity, 0);

  const getTasteLabel = (k: string) => {
    const attr = t.taste.attributes[k as keyof typeof t.taste.attributes];
    return attr ? attr.name.split(' (')[0] : k;
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col">
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-5 border-b border-[#E5DFD2]">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0B3B24]">
              VietnameseTaste • Bag
            </span>
            <h1 className="font-serif-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1917] mt-1">
              {t.cart.title}
            </h1>
            <p className="text-xs text-stone-500 mt-1.5">
              {t.cart.tasteAdjusted} &amp; {t.cart.ingredientsAdjusted}
            </p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="self-start sm:self-auto rounded-full border border-[#E5DFD2] bg-white px-4 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 hover:border-rose-200 transition"
            >
              {t.taste.resetDefaults}
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-3xl bg-white p-12 sm:p-16 text-center border border-[#E5DFD2] shadow-2xs">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#F3EFE6] text-3xl">
              🥣
            </div>
            <h2 className="font-serif-editorial text-2xl font-semibold text-[#1C1917] mb-2">
              {t.cart.emptyTitle}
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 mb-7 max-w-md mx-auto leading-relaxed">
              {t.cart.emptySubtitle}
            </p>
            <Link
              to="/menu"
              className="inline-flex items-center justify-center rounded-full bg-[#0B3B24] px-7 py-3.5 text-xs font-semibold text-[#FBF9F5] shadow-xs hover:bg-[#082C1B] transition"
            >
              {t.cart.exploreMenu} →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Items list */}
            <div className="lg:col-span-8 space-y-4">
              {items.map((item, idx) => (
                <div
                  key={`${item.dishId}-${idx}`}
                  className="rounded-3xl bg-white p-6 border border-[#E5DFD2] shadow-2xs flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-3 mb-1">
                      <h2 className="font-serif-editorial text-lg font-semibold text-[#1C1917]">
                        {item.dishName}
                      </h2>
                      <span className="font-bold text-[#0B3B24] text-sm shrink-0">
                        {formatPrice(item.basePrice * item.quantity)}
                      </span>
                    </div>

                    <div className="text-xs text-stone-500 mb-3">
                      {t.common.price}: {formatPrice(item.basePrice, false)}
                    </div>

                    {/* Taste customization pills */}
                    {Object.keys(item.tasteValues).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2.5">
                        {Object.entries(item.tasteValues).map(([k, v]) => (
                          <span
                            key={k}
                            className="rounded-full bg-[#E8F0E8] px-3 py-1 text-[11px] font-medium text-[#0B3B24] border border-[#0B3B24]/15"
                          >
                            {getTasteLabel(k)}: {v}/5
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Substitutions or notes */}
                    {item.substitutionIds.length > 0 && (
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EFE6] border border-[#E5DFD2] px-3 py-1 text-[11px] text-[#0B3B24] font-semibold mb-2">
                        <span>🥗</span>
                        <span>{t.dish.substitutionsTitle}</span>
                      </div>
                    )}

                    {item.notes && (
                      <div className="mt-1 rounded-2xl bg-[#FBF9F5] border border-[#E5DFD2]/80 px-3 py-2 text-[11px] text-stone-600 italic">
                        {t.dish.specialNotes}: &ldquo;{item.notes}&rdquo;
                      </div>
                    )}
                  </div>

                  {/* Quantity & Remove */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 pt-3 sm:pt-0 border-t sm:border-0 border-[#E5DFD2]">
                    <div className="flex items-center rounded-full border border-[#E5DFD2] bg-[#FBF9F5] p-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.quantity > 1) updateQuantity(idx, item.quantity - 1);
                          else removeItem(idx);
                        }}
                        className="h-7 w-7 rounded-full font-bold text-[#1C1917] hover:bg-[#E5DFD2]/60 text-xs transition"
                        aria-label="Decrease quantity"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-xs font-bold text-[#1C1917]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(idx, item.quantity + 1)}
                        className="h-7 w-7 rounded-full font-bold bg-[#0B3B24] text-[#FBF9F5] hover:bg-[#082C1B] text-xs transition"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      className="text-[11px] font-medium text-stone-500 hover:text-rose-700 hover:underline transition"
                    >
                      {t.cart.removeItem}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary Box */}
            <div className="lg:col-span-4">
              <div className="rounded-3xl bg-[#F3EFE6] p-6 border border-[#E5DFD2] shadow-2xs sticky top-24">
                <h3 className="font-serif-editorial text-lg font-semibold text-[#1C1917] mb-4 pb-3 border-b border-[#E5DFD2]">
                  {t.cart.orderSummary}
                </h3>

                <div className="space-y-3 text-xs text-stone-600 mb-4">
                  <div className="flex justify-between">
                    <span>{t.common.subtotal}:</span>
                    <span className="font-semibold text-[#1C1917]">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.cart.deliveryFee}:</span>
                    <span className="text-stone-600">
                      {t.checkout.pickup} ({t.cart.freeDelivery}) / 🛵
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E5DFD2] flex justify-between items-baseline mb-6">
                  <span className="font-semibold text-sm text-[#1C1917]">{t.common.total}:</span>
                  <span className="text-xl font-bold text-[#0B3B24]">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCheckoutClick}
                  className="w-full rounded-full bg-[#0B3B24] py-3.5 px-6 text-sm font-semibold text-[#FBF9F5] shadow-xs hover:bg-[#082C1B] transition"
                >
                  {t.cart.proceedCheckout} →
                </button>

                {!user && (
                  <p className="mt-3 text-center text-[11px] text-stone-600 leading-relaxed">
                    💡 {t.orderLookup.guestNotice}
                  </p>
                )}

                <Link
                  to="/menu"
                  className="mt-4 block text-center text-xs font-semibold text-[#0B3B24] hover:underline"
                >
                  {t.common.backToMenu}
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
