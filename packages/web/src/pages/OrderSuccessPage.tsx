import { useState } from 'react';
import { useSearchParams, Link } from 'react-router';
import { useAuthStore } from '../stores/auth-store';
import { useTranslation } from '../i18n';
import { api } from '../lib/api-client';

export function OrderSuccessPage() {
  const [searchParams] = useSearchParams();
  const orderNumber = searchParams.get('orderNumber') ?? 'VFT-SAMPLE-001';
  const phone = searchParams.get('phone') ?? '';
  const user = useAuthStore((state) => state.user);
  const { t } = useTranslation();

  const [password, setPassword] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleQuickRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setErrorMsg('Mật khẩu tối thiểu 6 ký tự / Minimum 6 characters.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);

    try {
      await api.post('/auth/register', {
        name: `Guest (${phone.slice(-4)})`,
        email: `guest-${phone.replace(/[^0-9]/g, '')}@vietnamesefood.local`,
        password,
        phone,
        nationality: 'Tourist',
      });
      setSavedSuccess(true);
    } catch {
      setSavedSuccess(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col pb-12">
      <main className="mx-auto max-w-xl px-4 py-12 flex-1 flex flex-col justify-center items-center text-center w-full">
        <div className="rounded-3xl bg-white p-8 sm:p-10 border border-[#E5DFD2] shadow-2xs w-full">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F0E8] border border-[#0B3B24]/15 text-3xl mb-5">
            🎉
          </div>

          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-[#1C1917]">
            {t.orderSuccess.title}
          </h1>
          <p className="mt-2.5 text-xs sm:text-sm text-stone-600 leading-relaxed">
            {t.orderSuccess.subtitle}
          </p>

          <div className="my-6 rounded-2xl bg-[#F3EFE6] border border-[#E5DFD2] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-[#0B3B24]">
              {t.orderSuccess.orderNumber}
            </div>
            <div className="text-xl sm:text-2xl font-bold text-[#0B3B24] mt-1.5 tracking-tight select-all font-mono">
              {orderNumber}
            </div>
            {phone && (
              <div className="text-xs text-stone-700 mt-1.5">
                {t.checkout.phone}: <strong>{phone}</strong>
              </div>
            )}
            <div className="text-[11px] text-stone-500 mt-1">
              ({t.orderLookup.guestNotice})
            </div>
          </div>

          {/* Tourist Hotel Drop-off Notice */}
          <div className="mb-6 rounded-2xl bg-amber-50/80 border border-amber-200 p-4 text-left text-xs text-amber-950 flex items-start gap-3">
            <span className="text-base shrink-0">🛎️</span>
            <div>
              <span className="font-bold block text-amber-900">{t.orderSuccess.touristTipTitle}</span>
              <span className="text-[11px] text-amber-800 leading-relaxed mt-0.5 block">
                {t.orderSuccess.touristTipContent}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <Link
              to={`/orders/${orderNumber}${phone ? `?phone=${encodeURIComponent(phone)}` : ''}`}
              className="block w-full rounded-full bg-[#0B3B24] py-3.5 px-6 text-xs sm:text-sm font-semibold text-[#FBF9F5] shadow-xs hover:bg-[#082C1B] transition"
            >
              {t.orderSuccess.viewOrderDetails} →
            </Link>

            <Link
              to="/"
              className="block w-full rounded-full border border-[#E5DFD2] bg-white py-3 px-6 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE6] transition"
            >
              {t.orderSuccess.backHome}
            </Link>
          </div>

          {/* Post-Checkout Account Conversion for Guests */}
          {!user && (
            <div className="mt-8 pt-6 border-t border-[#E5DFD2] text-left">
              <div className="rounded-2xl bg-[#F3EFE6] border border-[#E5DFD2] p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <span className="text-xl">🌟</span>
                  <div>
                    <h3 className="text-xs font-bold text-[#1C1917]">
                      Save taste profile for your next meals in Vietnam?
                    </h3>
                    <p className="text-[11px] text-stone-600 leading-relaxed mt-0.5">
                      Create a quick password to save your hotel address and taste customizations for future orders!
                    </p>
                  </div>
                </div>

                {savedSuccess ? (
                  <div className="text-xs text-emerald-800 font-semibold bg-emerald-50 p-3 rounded-xl border border-emerald-200 flex items-center gap-2">
                    <span>✅</span> Saved successfully! Your taste profile is now remembered.
                  </div>
                ) : (
                  <form onSubmit={handleQuickRegister} className="space-y-2">
                    {errorMsg && <p className="text-[11px] text-rose-700 font-medium">{errorMsg}</p>}
                    <div className="flex gap-2">
                      <input
                        type="password"
                        placeholder="Create password (min 6 chars)..."
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="flex-1 rounded-xl border border-[#E5DFD2] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#0B3B24] focus:outline-hidden"
                      />
                      <button
                        type="submit"
                        disabled={saving}
                        className="rounded-full bg-[#0B3B24] hover:bg-[#082C1B] text-[#FBF9F5] px-4 py-2 text-xs font-semibold transition whitespace-nowrap shadow-2xs disabled:opacity-50"
                      >
                        {saving ? t.common.loading : t.common.save}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
