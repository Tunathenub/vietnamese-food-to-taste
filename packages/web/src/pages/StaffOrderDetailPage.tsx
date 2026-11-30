import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router';
import { api } from '../lib/api-client';
import { useOrderEvents } from '../lib/use-order-events';

interface KitchenTasteItem {
  attribute: string;
  chosenValue: number;
  customerLabel?: string;
  kitchenInstruction?: string;
}

interface KitchenIngredientItem {
  ingredient: string;
  action: string;
  selectedQuantity: number;
  unit: string;
  kitchenInstruction?: string;
}

interface KitchenSubstitutionItem {
  original: string;
  substitute: string;
  kitchenInstruction?: string;
}

interface StaffOrderItemDetail {
  dish: string;
  quantity: number;
  finalUnitPrice: number;
  lineTotal: number;
  specialNotes?: string;
  tasteCustomizations: KitchenTasteItem[];
  ingredientCustomizations: KitchenIngredientItem[];
  substitutions: KitchenSubstitutionItem[];
}

interface StaffOrderDetail {
  orderNumber: string;
  status: 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
  paymentStatus: string;
  fulfillmentType: 'DELIVERY' | 'PICKUP';
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: string;
  customerName: string;
  customerPhone?: string;
  customerDialCode?: string;
  customerCountryCode?: string;
  preferredContactChannel?: string;
  isWhatsAppAvailable?: boolean;
  hotelOrBuildingName?: string;
  roomOrFloorNumber?: string;
  whatsAppDirectUrl?: string | null;
  customerEmail?: string;
  deliveryAddress?: string;
  customerNotes?: string;
  cancellationReason?: string | null;
  items: StaffOrderItemDetail[];
  statusHistory: Array<{
    fromStatus: string | null;
    toStatus: string;
    actor: string;
    actorType: string;
    reason?: string | null;
    createdAt: string;
  }>;
}

const FALLBACK_DETAIL: StaffOrderDetail = {
  orderNumber: 'VFT-20261117-001',
  status: 'PENDING',
  paymentStatus: 'UNPAID',
  fulfillmentType: 'DELIVERY',
  subtotal: 130000,
  deliveryFee: 15000,
  total: 145000,
  currency: 'VND',
  customerName: 'Min-jun Kim (Hàn Quốc)',
  customerPhone: '1087654321',
  customerDialCode: '+82',
  customerCountryCode: 'KR',
  preferredContactChannel: 'WHATSAPP',
  isWhatsAppAvailable: true,
  hotelOrBuildingName: 'Tòa nhà Lancaster',
  roomOrFloorNumber: 'Phòng 402, Tầng 4',
  whatsAppDirectUrl: 'https://wa.me/821087654321',
  customerEmail: 'minjun.kim@example.kr',
  deliveryAddress: '20 Núi Trúc, Ba Đình, Hà Nội',
  customerNotes: 'Vui lòng gửi lễ tân khách sạn nếu không gọi được, cho nhiều ớt tươi.',
  cancellationReason: null,
  items: [
    {
      dish: 'Phở Bò Hà Nội',
      quantity: 1,
      finalUnitPrice: 85000,
      lineTotal: 85000,
      specialNotes: 'Bánh phở chần kỹ mềm tay',
      tasteCustomizations: [
        {
          attribute: 'Độ cay (Spice level)',
          chosenValue: 4,
          customerLabel: 'Cay nồng (Gu Hàn Quốc)',
          kitchenInstruction: '🌶️ KITCHEN: Cho 1 muỗng ớt sa tế + 5 lát ớt tươi',
        },
        {
          attribute: 'Độ mặn mắm (Fish sauce)',
          chosenValue: 2,
          customerLabel: 'Mắm nhẹ thanh',
          kitchenInstruction: '🐟 KITCHEN: Giảm 30% nước cốt mắm trong tô, chan nước dùng thanh',
        },
        {
          attribute: 'Rau thơm (Herbs)',
          chosenValue: 4,
          customerLabel: 'Đầy đủ rau thơm',
          kitchenInstruction: '🌿 KITCHEN: Full hành hoa, ngò gai, húng quế',
        },
      ],
      ingredientCustomizations: [
        {
          ingredient: 'Thịt bò tươi thái mỏng',
          action: 'INCREASED',
          selectedQuantity: 2,
          unit: 'phần',
          kitchenInstruction: '🥩 KITCHEN: Thêm 1 phần bò tái mềm (+25.000đ)',
        },
      ],
      substitutions: [],
    },
    {
      dish: 'Bánh Mì Kẹp Đặc Biệt',
      quantity: 1,
      finalUnitPrice: 45000,
      lineTotal: 45000,
      specialNotes: 'Nướng thật giòn vỏ bánh',
      tasteCustomizations: [
        {
          attribute: 'Độ cay (Spice level)',
          chosenValue: 3,
          customerLabel: 'Cay vừa',
          kitchenInstruction: '🌶️ KITCHEN: 1 đường tương ớt cay nồng',
        },
      ],
      ingredientCustomizations: [
        {
          ingredient: 'Rau mùi (Ngò rí)',
          action: 'REMOVED',
          selectedQuantity: 0,
          unit: 'phần',
          kitchenInstruction: '🚫 KITCHEN: Không cho rau mùi / ngò rí',
        },
      ],
      substitutions: [
        {
          original: 'Thịt ba chỉ nướng',
          substitute: 'Đậu phụ nấm chiên giòn',
          kitchenInstruction: '🌱 KITCHEN: Thay thịt lợn bằng đậu phụ áp chảo xốt nấm',
        },
      ],
    },
  ],
  statusHistory: [
    {
      fromStatus: null,
      toStatus: 'PENDING',
      actor: 'CUSTOMER',
      actorType: 'CUSTOMER',
      reason: 'Khách hàng hoàn tất gửi đơn online',
      createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    },
  ],
};

const ALLOWED_TRANSITIONS: Record<string, Array<{ status: StaffOrderDetail['status']; label: string; color: string }>> = {
  PENDING: [
    { status: 'CONFIRMED', label: '✅ Xác nhận đơn', color: 'bg-[#D4F06D] hover:bg-[#C6E558] text-[#0B3B24]' },
    { status: 'CANCELLED', label: '❌ Hủy đơn', color: 'bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FBF9F5]' },
  ],
  CONFIRMED: [
    { status: 'PREPARING', label: '🍳 Bắt đầu nấu', color: 'bg-[#D4F06D] hover:bg-[#C6E558] text-[#0B3B24]' },
    { status: 'CANCELLED', label: '❌ Hủy đơn', color: 'bg-[#C84B24] hover:bg-[#AD3E1B] text-[#FBF9F5]' },
  ],
  PREPARING: [
    { status: 'READY', label: '📦 Món đã sẵn sàng', color: 'bg-[#D4F06D] hover:bg-[#C6E558] text-[#0B3B24]' },
  ],
  READY: [
    { status: 'COMPLETED', label: '🎉 Hoàn tất đơn hàng', color: 'bg-[#FBF9F5] hover:bg-[#EDE7DA] text-[#0B3B24]' },
  ],
  COMPLETED: [],
  CANCELLED: [],
};

export function StaffOrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const [order, setOrder] = useState<StaffOrderDetail>(FALLBACK_DETAIL);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [justUpdated, setJustUpdated] = useState(false);

  const fetchOrderDetail = useCallback(async () => {
    if (!orderNumber) return;
    setLoading(true);
    try {
      const res = await api.get<any>(`/staff/orders/${orderNumber}`);
      const raw = res.data?.order ?? res.data;
      if (raw && (raw.orderNumber || raw.customerName)) {
        const normalized: StaffOrderDetail = {
          orderNumber: raw.orderNumber || orderNumber,
          status: raw.status || 'PENDING',
          paymentStatus: raw.paymentStatus || 'UNPAID',
          fulfillmentType: raw.fulfillmentType || 'DELIVERY',
          subtotal: Number(raw.subtotal) || 0,
          deliveryFee: Number(raw.deliveryFee) || 0,
          total: Number(raw.total) || 0,
          currency: raw.currency || 'VND',
          customerName: raw.customerName || 'Khách hàng',
          customerPhone: raw.customerPhone,
          customerDialCode: raw.customerDialCode,
          customerCountryCode: raw.customerCountryCode,
          preferredContactChannel: raw.preferredContactChannel,
          isWhatsAppAvailable: Boolean(raw.isWhatsAppAvailable),
          hotelOrBuildingName: raw.hotelOrBuildingName,
          roomOrFloorNumber: raw.roomOrFloorNumber,
          whatsAppDirectUrl: raw.whatsAppDirectUrl,
          customerEmail: raw.customerEmail,
          deliveryAddress: raw.deliveryAddress,
          customerNotes: raw.customerNotes,
          cancellationReason: raw.cancellationReason,
          items: (raw.items || []).map((i: any) => ({
            dish: i.dish || i.dishName || 'Món ăn',
            quantity: Number(i.quantity) || 1,
            finalUnitPrice: Number(i.finalUnitPrice) || 0,
            lineTotal: Number(i.lineTotal) || 0,
            specialNotes: i.specialNotes || i.notes,
            tasteCustomizations: (i.tasteCustomizations || []).map((tc: any) => ({
              attribute: tc.attribute || tc.name || '',
              chosenValue: Number(tc.chosenValue ?? tc.value ?? 0),
              customerLabel: tc.customerLabel || tc.label || `Mức ${tc.chosenValue ?? tc.value ?? 0}`,
              kitchenInstruction: tc.kitchenInstruction || `Điều chỉnh ${tc.attribute || tc.name}: ${tc.customerLabel || tc.chosenValue}`,
            })),
            ingredientCustomizations: (i.ingredientCustomizations || []).map((ic: any) => ({
              ingredient: ic.ingredient || ic.name || '',
              action: ic.action || 'CUSTOM',
              selectedQuantity: Number(ic.selectedQuantity ?? 0),
              unit: ic.unit || 'phần',
              kitchenInstruction: ic.kitchenInstruction || `${ic.ingredient || ic.name}: ${ic.selectedQuantity}`,
            })),
            substitutions: (i.substitutions || []).map((sub: any) => ({
              original: sub.original || sub.originalIngredient || '',
              substitute: sub.substitute || sub.substituteIngredient || '',
              kitchenInstruction: sub.kitchenInstruction || sub.reason || `Thay bằng ${sub.substitute}`,
            })),
          })),
          statusHistory: (raw.statusHistory || []).map((h: any) => ({
            fromStatus: h.fromStatus ?? null,
            toStatus: h.toStatus || 'PENDING',
            actor: h.actor || 'STAFF',
            actorType: h.actorType || h.actor || 'STAFF',
            reason: h.reason ?? null,
            createdAt: h.createdAt || new Date().toISOString(),
          })),
        };
        setOrder(normalized);
      } else {
        setOrder({
          ...FALLBACK_DETAIL,
          orderNumber,
        });
      }
    } catch (err) {
      console.warn('API error fetching staff order detail, using mock:', err);
      setOrder({
        ...FALLBACK_DETAIL,
        orderNumber,
      });
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    fetchOrderDetail();
  }, [fetchOrderDetail]);

  // Connect to SSE for real-time status updates on /api/events/orders/:orderNumber
  const { isConnected } = useOrderEvents({
    orderNumber,
    enabled: !!orderNumber,
    onStatusUpdated: (payload) => {
      if (!payload || !payload.status) return;

      setOrder((prev) => {
        if (prev.status === payload.status) return prev;

        return {
          ...prev,
          status: payload.status as StaffOrderDetail['status'],
          cancellationReason:
            payload.status === 'CANCELLED'
              ? (payload.reason || prev.cancellationReason || 'Đã hủy đơn')
              : prev.cancellationReason,
          statusHistory: [
            {
              fromStatus: prev.status,
              toStatus: payload.status,
              actor: payload.actor || 'STAFF',
              actorType: payload.actorType || 'STAFF',
              reason: payload.reason || `Cập nhật trạng thái thành ${payload.status}`,
              createdAt: payload.timestamp || payload.updatedAt || new Date().toISOString(),
            },
            ...prev.statusHistory,
          ],
        };
      });

      setJustUpdated(true);
      setTimeout(() => setJustUpdated(false), 3000);
    },
    onFallbackPoll: () => {
      fetchOrderDetail();
    },
  });

  const handleUpdateStatus = async (targetStatus: StaffOrderDetail['status'], reason?: string) => {
    if (!orderNumber) return;
    setUpdating(true);
    try {
      const res = await api.patch<{ success: boolean; status: StaffOrderDetail['status'] }>(
        `/staff/orders/${orderNumber}/status`,
        {
          status: targetStatus,
          reason: reason || `Nhân viên chuyển trạng thái sang ${targetStatus}`,
        }
      );

      if (res.error) {
        alert(`Lỗi: ${res.error.message || 'Không thể chuyển trạng thái đơn'}`);
      }
    } catch (err) {
      console.warn('Offline mode: updating status locally in UI state:', err);
    }

    // Always update local state for responsive demo/testing
    setOrder((prev) => ({
      ...prev,
      status: targetStatus,
      cancellationReason: targetStatus === 'CANCELLED' ? (reason || 'Hủy bởi nhà hàng') : prev.cancellationReason,
      statusHistory: [
        {
          fromStatus: prev.status,
          toStatus: targetStatus,
          actor: 'STAFF',
          actorType: 'STAFF',
          reason: reason || `Nhân viên chuyển sang ${targetStatus}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.statusHistory,
      ],
    }));

    setUpdating(false);
    setCancelModalOpen(false);
    setCancelReason('');
  };

  const getStatusBadge = (status: StaffOrderDetail['status']) => {
    const badgeClasses = `px-3 py-1 text-xs font-bold rounded-full transition-all duration-500 transform ${
      justUpdated ? 'ring-4 ring-orange-500/50 scale-105' : ''
    }`;

    switch (status) {
      case 'PENDING':
        return <span className={`${badgeClasses} bg-amber-900/60 text-amber-300 border border-amber-600`}>⏳ Chờ duyệt</span>;
      case 'CONFIRMED':
        return <span className={`${badgeClasses} bg-blue-900/60 text-blue-300 border border-blue-600`}>✅ Đã nhận đơn</span>;
      case 'PREPARING':
        return <span className={`${badgeClasses} bg-orange-900/60 text-orange-300 border border-orange-600 animate-pulse`}>🍳 Đang nấu</span>;
      case 'READY':
        return <span className={`${badgeClasses} bg-purple-900/60 text-purple-300 border border-purple-600`}>📦 Đã xong món</span>;
      case 'COMPLETED':
        return <span className={`${badgeClasses} bg-emerald-900/60 text-emerald-300 border border-emerald-600`}>🎉 Đã hoàn tất</span>;
      case 'CANCELLED':
        return <span className={`${badgeClasses} bg-red-900/60 text-red-300 border border-red-600`}>❌ Đã hủy đơn</span>;
      default:
        return <span className={`${badgeClasses} bg-slate-800 text-slate-300`}>{status}</span>;
    }
  };

  const transitions = ALLOWED_TRANSITIONS[order.status] || [];

  return (
    <div className="min-h-screen bg-[#0B1410] text-[#FBF9F5] pb-16">
      {/* Top Bar */}
      <div className="border-b border-[#1F3428] bg-[#0F1B15]/90 backdrop-blur px-4 py-4 sm:px-8">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/staff/orders"
              className="rounded-full bg-[#13221A] hover:bg-[#1B2F24] border border-[#243D2F] px-3.5 py-1.5 text-xs font-bold text-[#E8F0E8] transition"
            >
              ← Danh sách đơn
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-[#FBF9F5]">
                  Đơn hàng: <span className="text-[#D4F06D] font-mono text-xl">{order.orderNumber}</span>
                </h1>
                {getStatusBadge(order.status)}

                {/* Real-time SSE Live indicator */}
                {isConnected && (
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#D4F06D] bg-[#142B1F] px-2.5 py-0.5 rounded-full border border-[#2A533C]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D4F06D] animate-pulse" />
                    Trực tiếp
                  </span>
                )}

                {justUpdated && (
                  <span className="text-xs font-bold text-[#D4F06D] animate-pulse">
                    ✨ Vừa cập nhật!
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action Transition Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {transitions.length > 0 ? (
              transitions.map((t) => (
                <button
                  key={t.status}
                  disabled={updating}
                  onClick={() => {
                    if (t.status === 'CANCELLED') {
                      setCancelModalOpen(true);
                    } else {
                      handleUpdateStatus(t.status);
                    }
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-extrabold shadow-sm transition disabled:opacity-50 cursor-pointer ${t.color}`}
                >
                  {updating ? 'Đang cập nhật...' : t.label}
                </button>
              ))
            ) : (
              <span className="text-xs text-[#9AB3A4] bg-[#13221A] px-3.5 py-1.5 rounded-full border border-[#243D2F]">
                🔒 Đơn đã ở trạng thái kết thúc ({order.status})
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Column: Kitchen Instructions & Items (2 Cols) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-3xl border border-[#1F3428] bg-[#101C15] p-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-[#1F3428] pb-4 mb-6">
                <div>
                  <h2 className="text-lg font-bold text-[#FBF9F5] flex items-center gap-2">
                    <span>👨‍🍳</span> CHI TIẾT NẤU NƯỚNG & HƯỚNG DẪN BẾP
                  </h2>
                  <p className="text-xs text-[#9AB3A4] mt-0.5">
                    Mỗi món được gia giảm gia vị, thêm bớt nguyên liệu theo đúng khẩu vị khách yêu cầu
                  </p>
                </div>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#162D20] text-[#D4F06D] border border-[#2C563E]">
                  {order.items.length} món cần làm
                </span>
              </div>

              <div className="space-y-6">
                {order.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#1F3428] bg-[#13221A] p-5 space-y-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-base font-black text-[#FBF9F5]">{item.dish}</span>
                          <span className="rounded-full bg-[#D4F06D] px-2.5 py-0.5 text-xs font-extrabold text-[#0B3B24]">
                            x{item.quantity}
                          </span>
                        </div>
                        {item.specialNotes && (
                          <div className="text-xs text-[#F3EFE6] mt-1 italic flex items-center gap-1">
                            <span>📝 Ghi chú:</span> {item.specialNotes}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-extrabold text-[#D4F06D]">
                          {item.lineTotal.toLocaleString('vi-VN')} {order.currency}
                        </div>
                        <div className="text-[11px] text-[#9AB3A4]">
                          ({item.finalUnitPrice.toLocaleString('vi-VN')} / món)
                        </div>
                      </div>
                    </div>

                    {/* Kitchen Instructions Section */}
                    <div className="rounded-2xl bg-[#0B1410] p-4 border border-[#243D2F] space-y-3">
                      <div className="text-[11px] font-bold text-[#D4F06D] tracking-wider uppercase flex items-center gap-1.5">
                        <span>🔥</span> Chỉ dẫn chế biến cho đầu bếp:
                      </div>

                      {/* Taste Customizations */}
                      {item.tasteCustomizations.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="text-xs font-semibold text-[#C8D7CE]">Gia giảm vị:</div>
                          <div className="grid grid-cols-1 gap-2">
                            {item.tasteCustomizations.map((tc, tcIdx) => (
                              <div
                                key={tcIdx}
                                className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl bg-[#13221A] px-3 py-2 text-xs border border-[#1F3428]"
                              >
                                <div>
                                  <span className="font-medium text-[#E8F0E8]">{tc.attribute}: </span>
                                  <span className="text-[#D4F06D] font-bold">{tc.customerLabel || `Mức ${tc.chosenValue}`}</span>
                                </div>
                                {tc.kitchenInstruction && (
                                  <div className="text-[#FBF9F5] font-bold mt-1 sm:mt-0 font-mono text-[11px] bg-[#1D3527] px-2.5 py-0.5 rounded-full border border-[#2E543E]">
                                    {tc.kitchenInstruction}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Ingredient Customizations */}
                      {item.ingredientCustomizations.length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-[#1A2D22]">
                          <div className="text-xs font-semibold text-[#C8D7CE]">Topping & Nguyên liệu:</div>
                          <div className="grid grid-cols-1 gap-2">
                            {item.ingredientCustomizations.map((ic, icIdx) => (
                              <div
                                key={icIdx}
                                className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl bg-[#13221A] px-3 py-2 text-xs border border-[#1F3428]"
                              >
                                <div>
                                  <span className="font-medium text-[#E8F0E8]">{ic.ingredient}: </span>
                                  <span className="text-[#D4F06D] font-bold">
                                    {ic.action === 'REMOVED' ? 'Bỏ bớt (0)' : `${ic.selectedQuantity} ${ic.unit}`}
                                  </span>
                                </div>
                                {ic.kitchenInstruction && (
                                  <div className="text-[#D4F06D] font-bold mt-1 sm:mt-0 font-mono text-[11px] bg-[#162D20] px-2.5 py-0.5 rounded-full border border-[#2C563E]">
                                    {ic.kitchenInstruction}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Substitutions */}
                      {item.substitutions.length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-[#1A2D22]">
                          <div className="text-xs font-semibold text-[#C8D7CE]">Thay thế nguyên liệu:</div>
                          <div className="grid grid-cols-1 gap-2">
                            {item.substitutions.map((sub, sIdx) => (
                              <div
                                key={sIdx}
                                className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl bg-[#13221A] px-3 py-2 text-xs border border-[#1F3428]"
                              >
                                <div>
                                  <span className="text-[#8DA597] line-through mr-1">{sub.original}</span>
                                  <span className="text-[#D4F06D] font-bold">➔ {sub.substitute}</span>
                                </div>
                                {sub.kitchenInstruction && (
                                  <div className="text-[#D4F06D] font-bold mt-1 sm:mt-0 font-mono text-[11px] bg-[#162D20] px-2.5 py-0.5 rounded-full border border-[#2C563E]">
                                    {sub.kitchenInstruction}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Status History Timeline */}
            <div className="rounded-3xl border border-[#1F3428] bg-[#101C15] p-6 shadow-xl">
              <h2 className="text-base font-bold text-[#FBF9F5] mb-4 flex items-center gap-2">
                <span>⏱️</span> Lịch sử tiến độ đơn hàng
              </h2>
              <div className="space-y-3">
                {order.statusHistory.map((h, i) => (
                  <div key={i} className="flex items-start gap-3 text-xs border-l-2 border-[#D4F06D] pl-3 py-1">
                    <div>
                      <div className="font-bold text-[#E8F0E8]">
                        {h.fromStatus ? `${h.fromStatus} ➔ ` : ''}
                        <span className="text-[#D4F06D]">{h.toStatus}</span>
                        <span className="ml-2 text-[10px] text-[#9AB3A4] font-normal">
                          bởi [{h.actor}]
                        </span>
                      </div>
                      {h.reason && <p className="text-[#9AB3A4] mt-0.5">{h.reason}</p>}
                      <p className="text-[10px] text-[#7D9587] mt-1">
                        {new Date(h.createdAt).toLocaleString('vi-VN')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Side Column: Customer & Delivery Info (1 Col) */}
          <div className="space-y-6">
            {/* Customer Box */}
            <div className="rounded-3xl border border-[#1F3428] bg-[#101C15] p-6 shadow-xl space-y-4">
              <h2 className="text-base font-bold text-[#FBF9F5] border-b border-[#1F3428] pb-3 flex items-center gap-2">
                <span>👤</span> Thông tin khách hàng
              </h2>
              <div className="space-y-3 text-xs">
                <div>
                  <div className="text-[#9AB3A4]">Họ và tên:</div>
                  <div className="font-bold text-[#FBF9F5] text-sm mt-0.5">{order.customerName}</div>
                </div>
                {order.customerPhone && (
                  <div>
                    <div className="text-[#9AB3A4]">Số điện thoại liên hệ:</div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="font-bold text-[#D4F06D] font-mono text-sm">
                        📞 {order.customerDialCode ? `${order.customerDialCode} ` : ''}{order.customerPhone}
                      </span>
                      {order.preferredContactChannel && (
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          order.preferredContactChannel === 'WHATSAPP'
                            ? 'bg-[#162D20] text-[#D4F06D] border border-[#2C563E]'
                            : order.preferredContactChannel === 'ZALO'
                            ? 'bg-[#142736] text-[#93C5FD] border border-[#234561]'
                            : 'bg-[#13221A] text-[#C8D7CE] border border-[#243D2F]'
                        }`}>
                          {order.preferredContactChannel === 'WHATSAPP' ? '💬 WhatsApp' : order.preferredContactChannel === 'ZALO' ? '💬 Zalo' : '📞 Cuộc gọi'}
                        </span>
                      )}
                    </div>

                    {/* One-Click WhatsApp Action Button */}
                    {(order.isWhatsAppAvailable || order.preferredContactChannel === 'WHATSAPP' || (order.customerDialCode && order.customerDialCode !== '+84')) && (
                      <a
                        href={
                          order.whatsAppDirectUrl ||
                          `https://wa.me/${(order.customerDialCode || '').replace(/\+/g, '')}${(order.customerPhone || '').replace(/^0/, '')}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2.5 flex items-center justify-center gap-1.5 w-full rounded-full bg-[#D4F06D] hover:bg-[#C6E558] py-2.5 text-xs font-extrabold text-[#0B3B24] shadow-sm transition"
                      >
                        <span>💬</span> Mở chat WhatsApp với khách →
                      </a>
                    )}
                  </div>
                )}
                {order.customerEmail && (
                  <div>
                    <div className="text-[#9AB3A4]">Email:</div>
                    <div className="text-[#E8F0E8] mt-0.5">{order.customerEmail}</div>
                  </div>
                )}
                <div>
                  <div className="text-[#9AB3A4]">Hình thức nhận hàng:</div>
                  <div className="font-bold text-[#FBF9F5] mt-0.5">
                    {order.fulfillmentType === 'DELIVERY' ? '🛵 Giao hàng tận nơi' : '🛍️ Nhận tại nhà hàng'}
                  </div>
                </div>

                {/* Hotel & Room Structured Drop-off Info */}
                {(order.hotelOrBuildingName || order.roomOrFloorNumber) && (
                  <div className="rounded-2xl bg-[#13221A] p-3.5 border border-[#243D2F] space-y-1">
                    <div className="text-[11px] font-bold text-[#D4F06D] flex items-center gap-1">
                      <span>🏨</span> ĐỊA ĐIỂM LƯU TRÚ CỦA KHÁCH:
                    </div>
                    {order.hotelOrBuildingName && (
                      <div className="text-[#FBF9F5] font-semibold text-xs">
                        Tên Khách sạn / Tòa nhà: <strong className="text-[#D4F06D]">{order.hotelOrBuildingName}</strong>
                      </div>
                    )}
                    {order.roomOrFloorNumber && (
                      <div className="text-[#E8F0E8] text-[11px]">
                        Phòng / Tầng: <strong className="text-[#D4F06D]">{order.roomOrFloorNumber}</strong>
                      </div>
                    )}
                    <p className="text-[10px] text-[#8DA597] mt-1 italic">
                      💡 Được phép gửi tại quầy lễ tân nếu gọi điện khách không bắt máy.
                    </p>
                  </div>
                )}

                {order.deliveryAddress && (
                  <div>
                    <div className="text-[#9AB3A4]">Địa chỉ giao:</div>
                    <div className="text-[#E8F0E8] mt-0.5 font-medium leading-relaxed bg-[#13221A] p-2.5 rounded-xl border border-[#1F3428]">
                      📍 {order.deliveryAddress}
                    </div>
                  </div>
                )}
                {order.customerNotes && (
                  <div>
                    <div className="text-[#9AB3A4]">Ghi chú từ khách:</div>
                    <div className="text-[#F3EFE6] mt-0.5 italic bg-[#182B20] p-2.5 rounded-xl border border-[#2A4736]">
                      "{order.customerNotes}"
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Financial Summary Box */}
            <div className="rounded-3xl border border-[#1F3428] bg-[#101C15] p-6 shadow-xl space-y-3 text-xs">
              <h2 className="text-base font-bold text-[#FBF9F5] border-b border-[#1F3428] pb-3 flex items-center gap-2">
                <span>💳</span> Tổng thanh toán
              </h2>
              <div className="flex justify-between text-[#C8D7CE]">
                <span>Tiền món:</span>
                <span>{order.subtotal.toLocaleString('vi-VN')} {order.currency}</span>
              </div>
              <div className="flex justify-between text-[#C8D7CE]">
                <span>Phí giao hàng:</span>
                <span>{order.deliveryFee.toLocaleString('vi-VN')} {order.currency}</span>
              </div>
              <div className="flex justify-between border-t border-[#1F3428] pt-3 text-sm font-black text-[#FBF9F5]">
                <span>Tổng cộng:</span>
                <span className="text-[#D4F06D]">{order.total.toLocaleString('vi-VN')} {order.currency}</span>
              </div>
              <div className="pt-2">
                <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold ${
                  order.paymentStatus === 'PAID'
                    ? 'bg-[#162D20] text-[#D4F06D] border border-[#2C563E]'
                    : 'bg-[#261B12] text-[#F3EFE6] border border-[#C84B24]/40'
                }`}>
                  Trạng thái: {order.paymentStatus === 'PAID' ? 'Đã thanh toán' : 'Chưa thanh toán (COD)'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cancellation Modal */}
      {cancelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#243D2F] bg-[#101C15] p-6 shadow-2xl">
            <h3 className="font-serif-editorial text-xl font-medium text-[#FBF9F5] flex items-center gap-2">
              <span>⚠️</span> Xác nhận hủy đơn hàng
            </h3>
            <p className="text-xs text-[#9AB3A4] mt-1">
              Vui lòng nhập lý do hủy đơn để thông báo cho khách hàng và lưu lại biên bản.
            </p>
            <div className="mt-4">
              <label className="block text-xs font-semibold text-[#E8F0E8] mb-1">
                Lý do hủy đơn:
              </label>
              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Ví dụ: Hết nguyên liệu bò tươi, quán quá tải giờ cao điểm..."
                className="w-full rounded-2xl border border-[#243D2F] bg-[#0B1410] p-3 text-xs text-[#FBF9F5] focus:border-[#D4F06D] focus:outline-hidden"
              />
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="rounded-full bg-[#13221A] border border-[#243D2F] px-4 py-2 text-xs font-bold text-[#E8F0E8] hover:bg-[#1B2F24] cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={!cancelReason.trim()}
                onClick={() => handleUpdateStatus('CANCELLED', cancelReason)}
                className="rounded-full bg-[#C84B24] px-4 py-2 text-xs font-bold text-[#FBF9F5] hover:bg-[#AD3E1B] disabled:opacity-50 cursor-pointer"
              >
                Xác nhận hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
