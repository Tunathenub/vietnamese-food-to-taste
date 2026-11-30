import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from '../i18n';

export function OrderLookupPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim()) {
      setError(t.orderLookup.orderNumberPlaceholder);
      return;
    }
    if (!phone.trim()) {
      setError(t.orderLookup.phonePlaceholder);
      return;
    }

    navigate(`/orders/${orderNumber.trim()}?phone=${encodeURIComponent(phone.trim())}`);
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col">
      <main className="mx-auto max-w-lg px-4 py-16 flex-1 flex flex-col justify-center w-full">
        <div className="rounded-3xl bg-white p-8 sm:p-10 border border-[#E5DFD2] shadow-2xs">
          <div className="text-center mb-7">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F0E8] border border-[#0B3B24]/15 text-2xl">
              🔍
            </div>
            <h1 className="font-serif-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-[#1C1917]">
              {t.orderLookup.title}
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 mt-2 leading-relaxed">
              {t.orderLookup.subtitle}
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800 font-semibold">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                {t.orderLookup.orderNumberLabel}
              </label>
              <input
                type="text"
                required
                placeholder={t.orderLookup.orderNumberPlaceholder}
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                className="w-full rounded-xl border border-[#E5DFD2] bg-[#FBF9F5] p-3 text-xs text-[#1C1917] placeholder:text-stone-400 focus:border-[#0B3B24] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3B24]/15 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                {t.orderLookup.phoneLabel}
              </label>
              <input
                type="tel"
                required
                placeholder={t.orderLookup.phonePlaceholder}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[#E5DFD2] bg-[#FBF9F5] p-3 text-xs text-[#1C1917] placeholder:text-stone-400 focus:border-[#0B3B24] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3B24]/15 transition"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-[#0B3B24] py-3.5 px-6 text-xs sm:text-sm font-semibold text-[#FBF9F5] shadow-xs hover:bg-[#082C1B] transition mt-2"
            >
              {t.orderLookup.lookupButton} →
            </button>

            <p className="text-[11px] text-stone-500 text-center pt-1">
              💡 {t.orderLookup.guestNotice}
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
