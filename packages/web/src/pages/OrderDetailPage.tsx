import { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router';
import { useTranslation } from '../i18n';
import { api } from '../lib/api-client';
import { useOrderEvents } from '../lib/use-order-events';
import { useCartStore } from '../stores/cart-store';

interface OrderDetailItem {
  dishId?: string;
  dishSlug?: string;
  dishName: string;
  quantity: number;
  basePrice?: number;
  finalUnitPrice: number;
  lineTotal: number;
  notes?: string;
  specialNotes?: string;
  tasteSelections: Array<{ code?: string; name: string; value: number; label: string }>;
  ingredientChanges: Array<{ name: string; action: string; selectedQuantity: number; unit: string }>;
}

interface OrderDetailResponse {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  fulfillmentType: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: string;
  items: OrderDetailItem[];
  createdAt: string;
  updatedAt: string;
}

const DISH_NAME_TO_SLUG: Array<{ keywords: string[]; slug: string }> = [
  { keywords: ['phở chay', 'pho chay'], slug: 'pho-chay' },
  { keywords: ['phở bò', 'pho bo', 'pho'], slug: 'pho-bo' },
  { keywords: ['bún bò', 'bun bo'], slug: 'bun-bo-hue' },
  { keywords: ['bún chả', 'bun cha'], slug: 'bun-cha' },
  { keywords: ['bánh mì', 'banh mi'], slug: 'banh-mi' },
  { keywords: ['cơm tấm', 'com tam'], slug: 'com-tam' },
  { keywords: ['gỏi cuốn', 'goi cuon'], slug: 'goi-cuon' },
  { keywords: ['bánh xèo', 'banh xeo'], slug: 'banh-xeo' },
];

function resolveDishSlug(dishName: string, explicitSlug?: string): string {
  if (explicitSlug && explicitSlug.trim()) return explicitSlug.trim();
  const lower = dishName.toLowerCase();
  for (const entry of DISH_NAME_TO_SLUG) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.slug;
    }
  }
  return lower.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pho-bo';
}

function resolveTasteCode(name: string, explicitCode?: string): string {
  if (explicitCode && explicitCode.trim()) return explicitCode.trim();
  const lower = name.toLowerCase();
  if (
    lower.includes('spice') ||
    lower.includes('cay') ||
    lower.includes('매운') ||
    lower.includes('辛') ||
    lower.includes('辣')
  ) {
    return 'spice_level';
  }
  if (
    lower.includes('sweet') ||
    lower.includes('ngọt') ||
    lower.includes('ngot') ||
    lower.includes('단') ||
    lower.includes('甘') ||
    lower.includes('甜')
  ) {
    return 'sweetness';
  }
  if (lower.includes('sour') || lower.includes('chua') || lower.includes('신') || lower.includes('酸')) {
    return 'sourness';
  }
  if (
    lower.includes('fish') ||
    lower.includes('mắm') ||
    lower.includes('mam') ||
    lower.includes('seasoning') ||
    lower.includes('액젓') ||
    lower.includes('ナンプラー') ||
    lower.includes('鱼露')
  ) {
    return 'fish_sauce_intensity';
  }
  if (
    lower.includes('herb') ||
    lower.includes('coriander') ||
    lower.includes('rau') ||
    lower.includes('허브') ||
    lower.includes('고수') ||
    lower.includes('香草') ||
    lower.includes('香菜')
  ) {
    return 'herb_intensity';
  }
  if (
    lower.includes('oil') ||
    lower.includes('rich') ||
    lower.includes('béo') ||
    lower.includes('beo') ||
    lower.includes('giòn') ||
    lower.includes('pâté') ||
    lower.includes('pate') ||
    lower.includes('기름') ||
    lower.includes('脂') ||
    lower.includes('油')
  ) {
    return 'oil_richness';
  }
  return lower.replace(/[^a-z0-9_]+/g, '_').replace(/^_|_$/g, '') || 'spice_level';
}

export function OrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);
  const phone = searchParams.get('phone') ?? '';
  const { t, formatPrice } = useTranslation();

  const [order, setOrder] = useState<OrderDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusJustUpdated, setStatusJustUpdated] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!orderNumber) return;
    try {
      if (phone) {
        const res = await api.post<OrderDetailResponse>('/orders/lookup', {
          orderNumber,
          phone,
        });
        if (res.data) {
          setOrder(res.data);
          setLoading(false);
          return;
        }
      }
    } catch (err) {
      console.warn('API error, using mock order for demo:', err);
    }

    // Fallback mock detail for offline testing
    setOrder((prev) => {
      if (prev) return prev;
      return {
        orderNumber: orderNumber,
        status: 'PREPARING',
        paymentStatus: 'UNPAID',
        fulfillmentType: 'DELIVERY',
        subtotal: 65000,
        deliveryFee: 15000,
        total: 80000,
        currency: 'VND',
        items: [
          {
            dishSlug: 'pho-bo',
            dishName: 'Phở Bò Hà Nội',
            quantity: 1,
            finalUnitPrice: 65000,
            lineTotal: 65000,
            tasteSelections: [
              {
                code: 'spice_level',
                name: t.taste.attributes.spice_level.name.split(' ')[0],
                value: 4,
                label: 'Cay nồng / Spicy',
              },
              {
                code: 'fish_sauce_intensity',
                name: t.taste.attributes.fish_sauce_intensity.name.split(' ')[0],
                value: 2,
                label: 'Mắm nhẹ dịu / Mild',
              },
            ],
            ingredientChanges: [
              { name: 'Thịt bò tươi', action: 'UNCHANGED', selectedQuantity: 1, unit: 'phần' },
            ],
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    });
    setLoading(false);
  }, [orderNumber, phone, t]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  // Connect to SSE for real-time status updates on /api/events/orders/:orderNumber
  const { isConnected } = useOrderEvents({
    orderNumber,
    enabled: !!orderNumber,
    onStatusUpdated: (payload) => {
      if (payload.status) {
        setOrder((prev) =>
          prev
            ? {
                ...prev,
                status: payload.status,
                updatedAt: payload.updatedAt || new Date().toISOString(),
              }
            : prev
        );
        setStatusJustUpdated(true);
        setTimeout(() => setStatusJustUpdated(false), 3000);
      }
    },
    onFallbackPoll: () => {
      fetchOrder();
    },
  });

  const handleOrderAgain = () => {
    if (!order) return;
    for (const item of order.items) {
      const slug = resolveDishSlug(item.dishName, item.dishSlug);
      const tasteValues: Record<string, number> = {};
      for (const ts of item.tasteSelections ?? []) {
        const code = resolveTasteCode(ts.name, ts.code);
        tasteValues[code] = Number(ts.value);
      }
      const unitPrice =
        item.basePrice ??
        item.finalUnitPrice ??
        Math.round(item.lineTotal / Math.max(1, item.quantity));

      addItem({
        dishId: item.dishId || slug,
        dishName: item.dishName,
        dishSlug: slug,
        quantity: item.quantity,
        basePrice: unitPrice,
        currency: order.currency || 'VND',
        tasteValues,
        ingredientQuantities: {},
        substitutionIds: [],
        notes: item.notes ?? item.specialNotes ?? '',
      });
    }
    navigate('/cart');
  };

  const steps = [
    { code: 'PENDING', label: t.orderStatus.PENDING },
    { code: 'CONFIRMED', label: t.orderStatus.CONFIRMED },
    { code: 'PREPARING', label: t.orderStatus.PREPARING },
    { code: 'READY', label: t.orderStatus.READY },
    { code: 'COMPLETED', label: t.orderStatus.COMPLETED },
  ];

  const getStepIndex = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 0;
      case 'CONFIRMED':
        return 1;
      case 'PREPARING':
        return 2;
      case 'READY':
      case 'DELIVERING':
        return 3;
      case 'COMPLETED':
        return 4;
      default:
        return 0;
    }
  };

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'CONFIRMED':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'PREPARING':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'READY':
      case 'DELIVERING':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'COMPLETED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'CANCELLED':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      default:
        return 'bg-stone-100 text-stone-800 border-stone-300';
    }
  };

  const getStatusLabel = (status: string) => {
    return (t.orderStatus as Record<string, string>)[status] || status;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] flex flex-col">
        <div className="flex-1 flex items-center justify-center text-stone-500 text-sm">
          {t.common.loading}
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="rounded-3xl bg-white p-10 border border-[#E5DFD2] shadow-2xs max-w-md w-full">
            <p className="text-stone-600 mb-5 text-sm">{t.orderLookup.notFoundError}</p>
            <Link
              to="/orders/lookup"
              className="inline-flex items-center justify-center rounded-full bg-[#0B3B24] px-7 py-3 text-xs font-semibold text-[#FBF9F5] shadow-xs hover:bg-[#082C1B] transition"
            >
              {t.orderLookup.title}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentStep = getStepIndex(order.status);
  const isCancelled = order.status === 'CANCELLED';

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col pb-12">
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
        {/* Header & Live 5-Step Progress Tracker */}
        <div className="rounded-3xl bg-white p-6 sm:p-8 border border-[#E5DFD2] shadow-2xs mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5DFD2]">
            <div>
              <span className="text-[11px] font-semibold text-[#0B3B24] uppercase tracking-widest">
                {t.orderSuccess.orderNumber}
              </span>
              <div className="flex flex-wrap items-center gap-3 mt-1">
                <h1 className="font-serif-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-[#1C1917]">
                  {order.orderNumber}
                </h1>

                {/* Real-time Status Pill */}
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all duration-500 transform ${getStatusBadgeStyle(
                    order.status
                  )} ${statusJustUpdated ? 'ring-4 ring-[#E8F0E8] scale-105' : ''}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      order.status === 'PREPARING' || statusJustUpdated
                        ? 'animate-ping bg-amber-600'
                        : 'bg-current opacity-75'
                    }`}
                  />
                  {getStatusLabel(order.status)}
                </span>

                {/* Real-time connection indicator */}
                {isConnected && (
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0B3B24] bg-[#E8F0E8] px-3 py-1 rounded-full border border-[#0B3B24]/15"
                    title="Đã kết nối theo dõi thời gian thực (SSE)"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    Trực tiếp
                  </span>
                )}
              </div>
            </div>

            <div className="text-xs text-stone-500 sm:text-right">
              <div>
                {t.orderSuccess.orderPlacedAt}: {new Date(order.createdAt).toLocaleTimeString()}{' '}
                {new Date(order.createdAt).toLocaleDateString()}
              </div>
              {statusJustUpdated && (
                <div className="text-[11px] font-semibold text-[#0B3B24] animate-pulse mt-1">
                  ✨ Trạng thái vừa được cập nhật!
                </div>
              )}
            </div>
          </div>

          {/* Sweetgreen Botanical Stepper */}
          <div className="mt-7 pt-2">
            {isCancelled ? (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs font-semibold text-rose-800 text-center">
                {getStatusLabel('CANCELLED')}
              </div>
            ) : (
              <div className="relative px-2 sm:px-4">
                <div className="flex items-start justify-between relative">
                  {/* Track rails positioned at circle center (h-8 -> top-4) */}
                  <div className="absolute top-4 left-4 right-4 h-1 bg-[#E5DFD2] -translate-y-1/2 z-0 rounded-full" />
                  <div
                    className="absolute top-4 left-4 h-1 bg-[#0B3B24] -translate-y-1/2 z-0 transition-all duration-700 ease-in-out rounded-full"
                    style={{
                      width: `calc(${(currentStep / (steps.length - 1)) * 100}% - ${
                        currentStep === steps.length - 1 ? '2rem' : '1rem'
                      })`,
                    }}
                  />

                  {steps.map((s, idx) => {
                    const isCompletedStep = idx < currentStep || order.status === 'COMPLETED';
                    const isCurrent = idx === currentStep && order.status !== 'COMPLETED';
                    const isPassed = idx <= currentStep;

                    return (
                      <div key={s.code} className="relative z-10 flex flex-col items-center flex-1">
                        <div className="relative">
                          <div
                            className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-500 transform ${
                              isCurrent
                                ? 'bg-[#0B3B24] text-[#FBF9F5] ring-4 ring-[#E8F0E8] scale-110 shadow-sm'
                                : isCompletedStep
                                  ? 'bg-[#0B3B24] text-[#FBF9F5]'
                                  : 'bg-[#FBF9F5] border-2 border-[#E5DFD2] text-stone-400'
                            }`}
                          >
                            {isCompletedStep ? '✓' : idx + 1}
                          </div>

                          {/* Live pulse indicator on the active step */}
                          {isCurrent && (
                            <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-white" />
                            </span>
                          )}
                        </div>

                        <span
                          className={`text-[11px] mt-2.5 text-center leading-tight px-1 transition-colors duration-300 ${
                            isCurrent
                              ? 'text-[#0B3B24] font-bold'
                              : isPassed
                                ? 'text-[#1C1917] font-medium'
                                : 'text-stone-400'
                          }`}
                        >
                          {s.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Order Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Items */}
          <div className="lg:col-span-8 rounded-3xl bg-white p-6 sm:p-8 border border-[#E5DFD2] shadow-2xs space-y-5">
            <h2 className="font-serif-editorial text-lg font-semibold text-[#1C1917] pb-3 border-b border-[#E5DFD2]">
              {t.common.items} ({order.items.length})
            </h2>

            {order.items.map((item, idx) => (
              <div key={idx} className="pb-5 border-b border-[#E5DFD2]/70 last:border-0 last:pb-0">
                <div className="flex justify-between items-baseline gap-3 mb-1">
                  <div className="font-semibold text-sm sm:text-base text-[#1C1917]">
                    {item.quantity}x {item.dishName}
                  </div>
                  <span className="font-bold text-[#0B3B24] text-sm shrink-0">
                    {formatPrice(item.lineTotal)}
                  </span>
                </div>

                {/* Taste Selections */}
                {item.tasteSelections.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {item.tasteSelections.map((ts, tidx) => (
                      <span
                        key={tidx}
                        className="rounded-full bg-[#E8F0E8] px-3 py-1 text-[11px] font-medium text-[#0B3B24] border border-[#0B3B24]/15"
                      >
                        {ts.name}: {ts.label}
                      </span>
                    ))}
                  </div>
                )}

                {/* Notes if present */}
                {(item.notes || item.specialNotes) && (
                  <div className="mt-2.5 rounded-2xl bg-[#FBF9F5] border border-[#E5DFD2]/80 px-3 py-2 text-[11px] text-stone-600 italic">
                    {t.dish.specialNotes}: &ldquo;{item.notes || item.specialNotes}&rdquo;
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Payment summary + Order Again with Same Taste */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-3xl bg-[#F3EFE6] p-6 border border-[#E5DFD2] shadow-2xs space-y-3">
              <h2 className="font-serif-editorial text-lg font-semibold text-[#1C1917] pb-3 border-b border-[#E5DFD2]">
                {t.common.total}
              </h2>

              <div className="space-y-2.5 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>{t.common.subtotal}:</span>
                  <span className="font-semibold text-[#1C1917]">{formatPrice(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>{t.cart.deliveryFee}:</span>
                  <span className="font-semibold text-[#1C1917]">
                    {order.deliveryFee > 0 ? formatPrice(order.deliveryFee) : t.cart.freeDelivery}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5DFD2] flex justify-between items-baseline">
                <span className="font-semibold text-sm text-[#1C1917]">{t.common.total}:</span>
                <span className="text-xl font-bold text-[#0B3B24]">
                  {formatPrice(order.total)}
                </span>
              </div>

              <div className="pt-4 border-t border-[#E5DFD2] text-[11px] text-stone-600 space-y-1.5">
                <div>
                  {t.checkout.fulfillmentTitle}:{' '}
                  <strong className="text-[#1C1917]">
                    {order.fulfillmentType === 'DELIVERY' ? t.checkout.delivery : t.checkout.pickup}
                  </strong>
                </div>
                <div>
                  {t.checkout.paymentTitle}:{' '}
                  <strong className="text-[#1C1917]">
                    {order.paymentStatus === 'PAID'
                      ? 'PAID / Đã thanh toán'
                      : 'UNPAID / Chưa thanh toán'}
                  </strong>
                </div>
              </div>

              <div className="pt-3 space-y-2.5">
                <button
                  type="button"
                  onClick={handleOrderAgain}
                  className="w-full rounded-full bg-[#0B3B24] py-3.5 px-5 text-xs font-semibold text-[#FBF9F5] shadow-xs hover:bg-[#082C1B] transition flex items-center justify-center gap-2"
                >
                  <span>↻</span>
                  <span>Order Again with Same Taste</span>
                </button>

                <Link
                  to="/menu"
                  className="block w-full text-center rounded-full border border-[#E5DFD2] bg-white py-2.5 px-4 text-xs font-semibold text-[#1C1917] hover:bg-[#FBF9F5] transition"
                >
                  {t.common.backToMenu}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
