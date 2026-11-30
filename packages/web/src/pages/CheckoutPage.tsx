import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router';
import { useCartStore } from '../stores/cart-store';
import { useAuthStore } from '../stores/auth-store';
import { useTasteStore } from '../stores/taste-store';
import { useTranslation, formatPrice as formatCurrencyForLang } from '../i18n';
import { api } from '../lib/api-client';

const COMMON_DIAL_CODES = [
  { code: '+84', country: 'Việt Nam', flag: '🇻🇳' },
  { code: '+82', country: 'South Korea', flag: '🇰🇷' },
  { code: '+1', country: 'USA / Canada', flag: '🇺🇸' },
  { code: '+81', country: 'Japan', flag: '🇯🇵' },
  { code: '+61', country: 'Australia', flag: '🇦🇺' },
  { code: '+33', country: 'France', flag: '🇫🇷' },
  { code: '+44', country: 'United Kingdom', flag: '🇬🇧' },
  { code: '+49', country: 'Germany', flag: '🇩🇪' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬' },
  { code: '+66', country: 'Thailand', flag: '🇹🇭' },
  { code: '+886', country: 'Taiwan', flag: '🇹🇼' },
  { code: '+86', country: 'China', flag: '🇨🇳' },
];

export function CheckoutPage() {
  const navigate = useNavigate();
  const { items, clearCart } = useCartStore();
  const user = useAuthStore((state) => state.user);
  const activeProfile = useTasteStore((state) => state.activeProfile);
  const { t, language, formatPrice } = useTranslation();

  const [name, setName] = useState(user?.name || '');
  const [dialCode, setDialCode] = useState(activeProfile?.dialCode || '+84');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [preferredContactChannel, setPreferredContactChannel] = useState<'PHONE_CALL' | 'WHATSAPP' | 'ZALO'>(
    activeProfile?.dialCode && activeProfile.dialCode !== '+84' ? 'WHATSAPP' : 'PHONE_CALL'
  );
  const [isWhatsAppAvailable, setIsWhatsAppAvailable] = useState(
    Boolean(activeProfile?.dialCode && activeProfile.dialCode !== '+84')
  );

  const [fulfillmentType, setFulfillmentType] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const [hotelOrBuildingName, setHotelOrBuildingName] = useState('');
  const [roomOrFloorNumber, setRoomOrFloorNumber] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH_ON_DELIVERY' | 'CASH_ON_PICKUP' | 'MOCK_PAYMENT'>(
    'CASH_ON_DELIVERY'
  );
  const [customerNotes, setCustomerNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const phoneRef = useRef(phone);

  useEffect(() => {
    phoneRef.current = phone;
  }, [phone]);

  useEffect(() => {
    if (!user) return;
    const userName = user.name;
    const userPhone = user.phone;
    const userEmail = user.email;
    if (userName) setName((prev) => prev || userName);
    if (userPhone) setPhone((prev) => prev || userPhone);
    if (userEmail) setEmail((prev) => prev || userEmail);
  }, [user]);

  // Synchronize dialCode if activeProfile changes and user hasn't explicitly set phone
  useEffect(() => {
    if (activeProfile?.dialCode && !phoneRef.current) {
      setDialCode(activeProfile.dialCode);
      if (activeProfile.dialCode !== '+84') {
        setPreferredContactChannel('WHATSAPP');
        setIsWhatsAppAvailable(true);
      }
    }
  }, [activeProfile]);

  const subtotal = items.reduce((sum, item) => sum + item.basePrice * item.quantity, 0);
  const deliveryFee = fulfillmentType === 'DELIVERY' ? 15000 : 0;
  const total = subtotal + deliveryFee;

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="rounded-3xl bg-white p-10 border border-[#E5DFD2] shadow-2xs max-w-md w-full">
            <p className="font-serif-editorial text-xl font-semibold text-[#1C1917] mb-4">
              {t.cart.emptyTitle}
            </p>
            <Link
              to="/menu"
              className="inline-flex items-center justify-center rounded-full bg-[#0B3B24] px-7 py-3 text-xs font-semibold text-[#FBF9F5] shadow-xs hover:bg-[#082C1B] transition"
            >
              {t.cart.exploreMenu} →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage(t.checkout.fullNamePlaceholder);
      return;
    }
    if (!phone.trim()) {
      setErrorMessage(t.checkout.phonePlaceholder);
      return;
    }
    if (fulfillmentType === 'DELIVERY' && !deliveryAddress.trim()) {
      setErrorMessage(t.checkout.deliveryAddressPlaceholder);
      return;
    }

    setLoading(true);

    try {
      const idempotencyKey = `vft-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

      const fullDeliveryAddress =
        fulfillmentType === 'DELIVERY'
          ? [
              hotelOrBuildingName.trim()
                ? `[${hotelOrBuildingName.trim()}${roomOrFloorNumber.trim() ? ` - ${roomOrFloorNumber.trim()}` : ''}]`
                : '',
              deliveryAddress.trim(),
            ]
              .filter(Boolean)
              .join(' ')
          : undefined;

      const orderPayload = {
        customer: {
          name: name.trim(),
          dialCode,
          phone: phone.trim(),
          countryCode: activeProfile?.countryCode,
          preferredContactChannel,
          isWhatsAppAvailable,
          hotelOrBuildingName: hotelOrBuildingName.trim() || undefined,
          roomOrFloorNumber: roomOrFloorNumber.trim() || undefined,
          email: email.trim() || undefined,
          deliveryAddress: fullDeliveryAddress,
        },
        fulfillmentType,
        paymentMethod:
          fulfillmentType === 'PICKUP' && paymentMethod === 'CASH_ON_DELIVERY'
            ? 'CASH_ON_PICKUP'
            : paymentMethod,
        customerNotes: customerNotes.trim() || undefined,
        items: items.map((i) => ({
          dishId: i.dishId,
          quantity: i.quantity,
          tasteProfileCode: i.tasteProfileCode,
          tasteValues: i.tasteValues,
          ingredientQuantities: i.ingredientQuantities,
          substitutionIds: i.substitutionIds,
          notes: i.notes || undefined,
        })),
      };

      const res = await api.post<{ orderNumber: string }>('/orders', orderPayload, {
        'idempotency-key': idempotencyKey,
      });

      const fullCustomerPhone = `${dialCode}${phone.trim()}`;

      if (res.data) {
        clearCart();
        navigate(
          `/orders/success?orderNumber=${res.data.orderNumber}&phone=${encodeURIComponent(fullCustomerPhone)}`
        );
        return;
      }

      if (res.error) {
        setErrorMessage(res.error.message || t.common.error);
        return;
      }
    } catch (err: unknown) {
      console.warn('API error, using mock success for offline demo:', err);
      const mockOrderNumber = `VFT-${Date.now().toString().slice(-8)}-${Math.floor(1000 + Math.random() * 9000)}`;
      const fullCustomerPhone = `${dialCode}${phone.trim()}`;
      clearCart();
      navigate(
        `/orders/success?orderNumber=${mockOrderNumber}&phone=${encodeURIComponent(fullCustomerPhone)}`
      );
    } finally {
      setLoading(false);
    }
  };

  const localizedActiveName =
    t.taste.presetProfiles[activeProfile?.code as keyof typeof t.taste.presetProfiles]?.name ||
    activeProfile?.name;

  const inputClassName =
    'w-full rounded-xl border border-[#E5DFD2] bg-[#FBF9F5] p-3 text-xs text-[#1C1917] placeholder:text-stone-400 focus:border-[#0B3B24] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3B24]/15 transition';

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col pb-16">
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
        <div className="mb-6">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0B3B24]">
            VietnameseTaste • Checkout
          </span>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1917] mt-1 mb-1.5">
            {t.checkout.title}
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">{t.checkout.subtitle}</p>
        </div>

        {/* Tourist Notification Banner (semantic amber kept) */}
        <div className="mb-6 rounded-2xl bg-amber-50/90 border border-amber-200 p-4 text-xs text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
          <div>
            <span className="font-bold flex items-center gap-1.5 text-amber-900">
              <span>✈️</span> {t.checkout.touristNoticeTitle}
            </span>
            <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
              {t.checkout.touristNoticeDesc}
            </p>
          </div>
          {!user && (
            <Link
              to="/auth?redirect=/checkout"
              className="rounded-full bg-white border border-amber-300 px-4 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 whitespace-nowrap shadow-2xs transition"
            >
              {t.nav.login}
            </Link>
          )}
        </div>

        {errorMessage && (
          <div className="mb-6 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs font-semibold text-rose-800">
            ⚠️ {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Customer Details & Options */}
          <div className="lg:col-span-7 space-y-6">
            {/* Box 1: Customer Contact */}
            <div className="rounded-3xl bg-white p-6 sm:p-7 border border-[#E5DFD2] shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5DFD2] pb-3 gap-2">
                <h2 className="font-serif-editorial text-lg font-semibold text-[#1C1917] flex items-center gap-2.5">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0B3B24] text-[11px] font-sans font-bold text-[#FBF9F5]">
                    01
                  </span>
                  <span>{t.checkout.customerInfoTitle}</span>
                </h2>
                {activeProfile && (
                  <span className="text-[11px] font-semibold text-[#0B3B24] bg-[#E8F0E8] px-3 py-1 rounded-full border border-[#0B3B24]/15">
                    {activeProfile.flag} {localizedActiveName}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                  {t.checkout.fullName} <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={t.checkout.fullNamePlaceholder}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClassName}
                />
              </div>

              {/* Phone with Country Dial Code */}
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                  {t.checkout.phone} <span className="text-rose-600">*</span>
                </label>
                <div className="flex gap-2">
                  <select
                    value={dialCode}
                    onChange={(e) => {
                      const newDial = e.target.value;
                      setDialCode(newDial);
                      if (newDial !== '+84') {
                        setPreferredContactChannel('WHATSAPP');
                        setIsWhatsAppAvailable(true);
                      } else {
                        setPreferredContactChannel('PHONE_CALL');
                      }
                    }}
                    className="rounded-xl border border-[#E5DFD2] bg-[#F3EFE6] px-3 py-2.5 text-xs font-semibold text-[#1C1917] focus:border-[#0B3B24] focus:outline-hidden"
                  >
                    {COMMON_DIAL_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.code} ({c.country})
                      </option>
                    ))}
                  </select>

                  <input
                    type="tel"
                    required
                    placeholder={t.checkout.phonePlaceholder}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`flex-1 ${inputClassName}`}
                  />
                </div>
                <p className="text-[11px] text-stone-500 mt-1.5">
                  {t.checkout.phoneNotice} ({dialCode})
                </p>
              </div>

              {/* Preferred Contact Channel */}
              <div className="rounded-2xl bg-[#F3EFE6] p-4 border border-[#E5DFD2] space-y-2.5">
                <div className="text-[11px] font-bold text-[#1C1917] uppercase tracking-wider">
                  {t.checkout.contactMethodTitle}:
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 text-xs">
                  <label
                    className={`flex items-center gap-2 cursor-pointer font-medium p-2.5 rounded-xl border transition ${
                      preferredContactChannel === 'WHATSAPP'
                        ? 'bg-[#E8F0E8] border-[#0B3B24] text-[#0B3B24]'
                        : 'bg-white border-[#E5DFD2] text-emerald-800 hover:border-[#0B3B24]/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="contactChannel"
                      checked={preferredContactChannel === 'WHATSAPP'}
                      onChange={() => {
                        setPreferredContactChannel('WHATSAPP');
                        setIsWhatsAppAvailable(true);
                      }}
                      className="accent-[#0B3B24]"
                    />
                    <span>💬 WhatsApp ({t.common.optional})</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 cursor-pointer font-medium p-2.5 rounded-xl border transition ${
                      preferredContactChannel === 'PHONE_CALL'
                        ? 'bg-[#E8F0E8] border-[#0B3B24] text-[#0B3B24]'
                        : 'bg-white border-[#E5DFD2] text-[#1C1917] hover:border-[#0B3B24]/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="contactChannel"
                      checked={preferredContactChannel === 'PHONE_CALL'}
                      onChange={() => setPreferredContactChannel('PHONE_CALL')}
                      className="accent-[#0B3B24]"
                    />
                    <span>📞 Voice Call</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 cursor-pointer font-medium p-2.5 rounded-xl border transition ${
                      preferredContactChannel === 'ZALO'
                        ? 'bg-[#E8F0E8] border-[#0B3B24] text-[#0B3B24]'
                        : 'bg-white border-[#E5DFD2] text-blue-800 hover:border-[#0B3B24]/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="contactChannel"
                      checked={preferredContactChannel === 'ZALO'}
                      onChange={() => setPreferredContactChannel('ZALO')}
                      className="accent-[#0B3B24]"
                    />
                    <span>💬 Zalo</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                  {t.checkout.email} ({t.common.optional})
                </label>
                <input
                  type="email"
                  placeholder={t.checkout.emailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClassName}
                />
              </div>
            </div>

            {/* Box 2: Fulfillment & Address */}
            <div className="rounded-3xl bg-white p-6 sm:p-7 border border-[#E5DFD2] shadow-2xs space-y-4">
              <h2 className="font-serif-editorial text-lg font-semibold text-[#1C1917] pb-3 border-b border-[#E5DFD2] flex items-center gap-2.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0B3B24] text-[11px] font-sans font-bold text-[#FBF9F5]">
                  02
                </span>
                <span>{t.checkout.fulfillmentTitle}</span>
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFulfillmentType('DELIVERY');
                    setPaymentMethod('CASH_ON_DELIVERY');
                  }}
                  className={`rounded-2xl p-4 text-left border-2 transition ${
                    fulfillmentType === 'DELIVERY'
                      ? 'border-[#0B3B24] bg-[#E8F0E8]/60'
                      : 'border-[#E5DFD2] bg-[#FBF9F5] hover:border-[#0B3B24]/40'
                  }`}
                >
                  <div className="font-bold text-xs text-[#1C1917]">🛵 {t.checkout.delivery}</div>
                  <div className="text-[11px] text-stone-600 mt-1">{formatPrice(15000, false)}</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFulfillmentType('PICKUP');
                    setPaymentMethod('CASH_ON_PICKUP');
                  }}
                  className={`rounded-2xl p-4 text-left border-2 transition ${
                    fulfillmentType === 'PICKUP'
                      ? 'border-[#0B3B24] bg-[#E8F0E8]/60'
                      : 'border-[#E5DFD2] bg-[#FBF9F5] hover:border-[#0B3B24]/40'
                  }`}
                >
                  <div className="font-bold text-xs text-[#1C1917]">🥡 {t.checkout.pickup}</div>
                  <div className="text-[11px] text-[#0B3B24] font-semibold mt-1">
                    {t.cart.freeDelivery}
                  </div>
                </button>
              </div>

              {fulfillmentType === 'DELIVERY' && (
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                        🏨 {t.checkout.hotelNotesTitle.split('/')[0]}
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Apricot Hotel, Daewoo..."
                        value={hotelOrBuildingName}
                        onChange={(e) => setHotelOrBuildingName(e.target.value)}
                        className={inputClassName}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                        🚪 {t.checkout.hotelNotesTitle.split('/')[1] || 'Room #'}
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Room 402, Floor 4..."
                        value={roomOrFloorNumber}
                        onChange={(e) => setRoomOrFloorNumber(e.target.value)}
                        className={inputClassName}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                      {t.checkout.deliveryAddress} <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={t.checkout.deliveryAddressPlaceholder}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                  {t.checkout.orderNotes}
                </label>
                <textarea
                  rows={2}
                  placeholder={t.checkout.hotelNotesPlaceholder}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className={inputClassName}
                />
                <p className="text-[11px] text-stone-500 mt-1.5">
                  💡 {t.checkout.hotelNotesHelp}
                </p>
              </div>
            </div>

            {/* Box 3: Payment Method */}
            <div className="rounded-3xl bg-white p-6 sm:p-7 border border-[#E5DFD2] shadow-2xs space-y-3">
              <h2 className="font-serif-editorial text-lg font-semibold text-[#1C1917] pb-3 border-b border-[#E5DFD2] flex items-center gap-2.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0B3B24] text-[11px] font-sans font-bold text-[#FBF9F5]">
                  03
                </span>
                <span>{t.checkout.paymentTitle}</span>
              </h2>

              <label
                className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition ${
                  paymentMethod === 'CASH_ON_DELIVERY' || paymentMethod === 'CASH_ON_PICKUP'
                    ? 'border-[#0B3B24] bg-[#E8F0E8]/45'
                    : 'border-[#E5DFD2] bg-[#FBF9F5] hover:border-[#0B3B24]/40'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'CASH_ON_DELIVERY' || paymentMethod === 'CASH_ON_PICKUP'}
                  onChange={() =>
                    setPaymentMethod(
                      fulfillmentType === 'DELIVERY' ? 'CASH_ON_DELIVERY' : 'CASH_ON_PICKUP'
                    )
                  }
                  className="accent-[#0B3B24]"
                />
                <div className="text-xs">
                  <div className="font-bold text-[#1C1917]">💵 {t.checkout.cod}</div>
                  <div className="text-stone-500 text-[11px] mt-0.5">{t.checkout.codDesc}</div>
                </div>
              </label>

              <label
                className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition ${
                  paymentMethod === 'MOCK_PAYMENT'
                    ? 'border-[#0B3B24] bg-[#E8F0E8]/45'
                    : 'border-[#E5DFD2] bg-[#FBF9F5] hover:border-[#0B3B24]/40'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'MOCK_PAYMENT'}
                  onChange={() => setPaymentMethod('MOCK_PAYMENT')}
                  className="accent-[#0B3B24]"
                />
                <div className="text-xs">
                  <div className="font-bold text-[#1C1917] flex flex-wrap items-center gap-2">
                    <span>💳 {t.checkout.prepaid}</span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                      {t.checkout.prepaidHotelBadge}
                    </span>
                  </div>
                  <div className="text-stone-500 text-[11px] mt-0.5">{t.checkout.prepaidDesc}</div>
                </div>
              </label>

              {paymentMethod === 'MOCK_PAYMENT' && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                      <span>📲</span>
                      <span>Online Payment Sandbox / VietQR Preview</span>
                    </div>
                    <span className="rounded-full bg-emerald-700 text-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                      Simulated QR • Card Test
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl bg-white p-3.5 border border-emerald-100">
                    <div className="shrink-0 rounded-lg border border-gray-200 bg-white p-2 shadow-2xs">
                      <svg
                        width="76"
                        height="76"
                        viewBox="0 0 76 76"
                        role="img"
                        aria-label="Simulated VietQR Sandbox Code"
                        className="block"
                      >
                        <rect width="76" height="76" fill="#ffffff" />
                        <rect x="4" y="4" width="20" height="20" fill="#065f46" />
                        <rect x="8" y="8" width="12" height="12" fill="#ffffff" />
                        <rect x="11" y="11" width="6" height="6" fill="#065f46" />
                        <rect x="52" y="4" width="20" height="20" fill="#065f46" />
                        <rect x="56" y="8" width="12" height="12" fill="#ffffff" />
                        <rect x="59" y="11" width="6" height="6" fill="#065f46" />
                        <rect x="4" y="52" width="20" height="20" fill="#065f46" />
                        <rect x="8" y="56" width="12" height="12" fill="#ffffff" />
                        <rect x="11" y="59" width="6" height="6" fill="#065f46" />
                        <rect x="30" y="6" width="6" height="6" fill="#111827" />
                        <rect x="40" y="10" width="6" height="6" fill="#111827" />
                        <rect x="30" y="20" width="14" height="6" fill="#111827" />
                        <rect x="6" y="30" width="6" height="14" fill="#111827" />
                        <rect x="18" y="34" width="10" height="6" fill="#111827" />
                        <rect x="34" y="34" width="8" height="8" fill="#ea580c" />
                        <rect x="48" y="30" width="10" height="6" fill="#111827" />
                        <rect x="64" y="32" width="8" height="12" fill="#111827" />
                        <rect x="32" y="48" width="8" height="8" fill="#111827" />
                        <rect x="46" y="50" width="10" height="6" fill="#111827" />
                        <rect x="62" y="52" width="10" height="10" fill="#111827" />
                        <rect x="34" y="64" width="18" height="8" fill="#111827" />
                        <rect x="58" y="66" width="14" height="6" fill="#065f46" />
                      </svg>
                    </div>

                    <div className="flex-1 space-y-1.5 text-center sm:text-left">
                      <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                        VietQR • International Card Sandbox
                      </div>
                      <div className="text-sm font-black text-emerald-900">
                        {formatCurrencyForLang(total, 'vi', false)}
                        <span className="ml-2 text-xs font-bold text-emerald-700">
                          (
                          {language === 'vi'
                            ? formatCurrencyForLang(total, 'en', true)
                            : formatPrice(total)}
                          )
                        </span>
                      </div>
                      <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 pt-0.5">
                        <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          💳 Test Card **** 4242
                        </span>
                        <span className="rounded-md bg-emerald-100 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                          🏦 VietQR NAPAS 24/7
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-emerald-900 leading-relaxed flex items-start gap-1.5">
                    <span>✓</span>
                    <span>
                      <strong>Sandbox auto-settlement:</strong> Submitting this order marks payment status as{' '}
                      <code className="rounded bg-emerald-100 px-1 py-0.5 font-bold text-emerald-950">PAID</code>{' '}
                      immediately for hotel lobby drop-off (no real card charge).
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Summary */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-[#F3EFE6] p-6 border border-[#E5DFD2] shadow-2xs sticky top-24">
              <h2 className="font-serif-editorial text-lg font-semibold text-[#1C1917] mb-4 pb-3 border-b border-[#E5DFD2]">
                {t.cart.orderSummary} ({items.length} {t.common.items})
              </h2>

              <div className="max-h-60 overflow-y-auto space-y-3 mb-4 pr-1">
                {items.map((i, idx) => (
                  <div key={idx} className="flex justify-between text-xs pb-2.5 border-b border-[#E5DFD2]/70 last:border-0">
                    <div>
                      <div className="font-semibold text-[#1C1917]">
                        {i.quantity}x {i.dishName}
                      </div>
                      <div className="text-[11px] text-stone-500 mt-0.5">
                        🌶️ {t.taste.attributes.spice_level.name.split(' ')[0]} {i.tasteValues.spice_level ?? 1}/5
                      </div>
                    </div>
                    <span className="font-semibold text-[#0B3B24]">
                      {formatPrice(i.basePrice * i.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 text-xs text-stone-600 pt-3 border-t border-[#E5DFD2] mb-4">
                <div className="flex justify-between">
                  <span>{t.common.subtotal}:</span>
                  <span className="font-semibold text-[#1C1917]">{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{t.cart.deliveryFee}:</span>
                  <span className="font-semibold text-[#1C1917]">
                    {deliveryFee > 0 ? formatPrice(deliveryFee) : t.cart.freeDelivery}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5DFD2] flex justify-between items-baseline mb-6">
                <span className="font-semibold text-sm text-[#1C1917]">{t.common.total}:</span>
                <span className="text-xl sm:text-2xl font-bold text-[#0B3B24]">
                  {formatPrice(total)}
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#0B3B24] py-3.5 px-6 text-sm font-semibold text-[#FBF9F5] shadow-xs hover:bg-[#082C1B] transition disabled:opacity-50"
              >
                {loading ? t.checkout.submitting : `${t.checkout.submitOrder} ✓`}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
