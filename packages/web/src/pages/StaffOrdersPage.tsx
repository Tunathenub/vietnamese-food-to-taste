import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router';
import { api } from '../lib/api-client';
import { useOrderEvents, playOrderNotificationChime } from '../lib/use-order-events';

interface StaffOrderItem {
  id: string;
  orderNumber: string;
  status: 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
  paymentStatus: string;
  fulfillmentType: 'DELIVERY' | 'PICKUP';
  customerName: string;
  customerPhone?: string;
  customerDialCode?: string;
  preferredContactChannel?: string;
  hotelOrBuildingName?: string;
  roomOrFloorNumber?: string;
  deliveryAddress?: string;
  total: number;
  currency: string;
  itemCount: number;
  createdAt: string;
}

const FALLBACK_STAFF_ORDERS: StaffOrderItem[] = [
  {
    id: 'ord-101',
    orderNumber: 'VFT-20261117-001',
    status: 'PENDING',
    paymentStatus: 'UNPAID',
    fulfillmentType: 'DELIVERY',
    customerName: 'Min-jun Kim (Hàn Quốc)',
    customerPhone: '1087654321',
    customerDialCode: '+82',
    preferredContactChannel: 'WHATSAPP',
    hotelOrBuildingName: 'Tòa nhà Lancaster',
    roomOrFloorNumber: 'Phòng 402',
    deliveryAddress: '20 Núi Trúc, Ba Đình, Hà Nội',
    total: 145000,
    currency: 'VND',
    itemCount: 2,
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  },
  {
    id: 'ord-102',
    orderNumber: 'VFT-20261117-002',
    status: 'CONFIRMED',
    paymentStatus: 'PAID',
    fulfillmentType: 'PICKUP',
    customerName: 'Sarah Jenkins (Mỹ)',
    customerPhone: '0912345678',
    deliveryAddress: undefined,
    total: 70000,
    currency: 'VND',
    itemCount: 1,
    createdAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
  },
  {
    id: 'ord-103',
    orderNumber: 'VFT-20261117-003',
    status: 'PREPARING',
    paymentStatus: 'UNPAID',
    fulfillmentType: 'DELIVERY',
    customerName: 'Kenji Sato (Nhật Bản)',
    customerPhone: '0933221144',
    deliveryAddress: 'Khách sạn Daewoo, 360 Kim Mã, Ba Đình, Hà Nội',
    total: 210000,
    currency: 'VND',
    itemCount: 3,
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'ord-104',
    orderNumber: 'VFT-20261117-004',
    status: 'READY',
    paymentStatus: 'PAID',
    fulfillmentType: 'DELIVERY',
    customerName: 'Nguyễn Văn Hùng',
    customerPhone: '0904556677',
    deliveryAddress: '15 Tạ Hiện, Hoàn Kiếm, Hà Nội',
    total: 120000,
    currency: 'VND',
    itemCount: 2,
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
  {
    id: 'ord-105',
    orderNumber: 'VFT-20261117-005',
    status: 'COMPLETED',
    paymentStatus: 'PAID',
    fulfillmentType: 'PICKUP',
    customerName: 'David Lee (Singapore)',
    customerPhone: '0944112233',
    deliveryAddress: undefined,
    total: 65000,
    currency: 'VND',
    itemCount: 1,
    createdAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
  },
];

const STATUS_FILTERS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'PENDING', label: '⏳ Chờ duyệt' },
  { key: 'CONFIRMED', label: '✅ Đã nhận' },
  { key: 'PREPARING', label: '🍳 Đang nấu' },
  { key: 'READY', label: '📦 Sẵn sàng' },
  { key: 'COMPLETED', label: '🎉 Hoàn tất' },
  { key: 'CANCELLED', label: '❌ Đã hủy' },
];

let cachedStaffOrders: StaffOrderItem[] | null = null;

export function StaffOrdersPage() {
  const [orders, setOrders] = useState<StaffOrderItem[]>(() => cachedStaffOrders || FALLBACK_STAFF_ORDERS);
  const [loading, setLoading] = useState(!cachedStaffOrders);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [newOrderNumbers, setNewOrderNumbers] = useState<Set<string>>(new Set());
  const [recentAlertBanner, setRecentAlertBanner] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const query = activeFilter !== 'ALL' ? `?status=${activeFilter}` : '';
      const res = await api.get<{ items: StaffOrderItem[] }>(`/staff/orders${query}`);
      if (res.data?.items && res.data.items.length > 0) {
        setOrders(res.data.items);
        cachedStaffOrders = res.data.items;
      } else if (res.error) {
        console.warn('API staff orders fallback to mock:', res.error);
        if (activeFilter === 'ALL') {
          setOrders(FALLBACK_STAFF_ORDERS);
        } else {
          setOrders(FALLBACK_STAFF_ORDERS.filter((o) => o.status === activeFilter));
        }
      }
    } catch (err) {
      console.warn('Error fetching staff orders, using fallback:', err);
      if (activeFilter === 'ALL') {
        setOrders(FALLBACK_STAFF_ORDERS);
      } else {
        setOrders(FALLBACK_STAFF_ORDERS.filter((o) => o.status === activeFilter));
      }
    } finally {
      setLoading(false);
      setLastRefreshed(new Date());
    }
  }, [activeFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Handle incoming new order event
  const handleOrderCreated = useCallback((created: any) => {
    if (!created) return;

    const normalizedOrder: StaffOrderItem = {
      id: created.id || `ord-${Date.now()}`,
      orderNumber: created.orderNumber || `VFT-${Date.now()}`,
      status: (created.status as StaffOrderItem['status']) || 'PENDING',
      paymentStatus: created.paymentStatus || 'UNPAID',
      fulfillmentType: created.fulfillmentType || 'DELIVERY',
      customerName: created.customerName || 'Khách hàng mới',
      customerPhone: created.customerPhone,
      customerDialCode: created.customerDialCode,
      preferredContactChannel: created.preferredContactChannel,
      hotelOrBuildingName: created.hotelOrBuildingName,
      roomOrFloorNumber: created.roomOrFloorNumber,
      deliveryAddress: created.deliveryAddress,
      total: Number(created.total) || 0,
      currency: created.currency || 'VND',
      itemCount: Number(created.itemCount) || (Array.isArray(created.items) ? created.items.length : 1),
      createdAt: created.createdAt || new Date().toISOString(),
    };

    // Prepend order immediately to list (avoid duplicates)
    setOrders((prev) => {
      const next = [
        normalizedOrder,
        ...prev.filter((o) => o.orderNumber !== normalizedOrder.orderNumber),
      ];
      cachedStaffOrders = next;
      return next;
    });

    // Mark as newly arrived for visual highlight badge
    setNewOrderNumbers((prev) => new Set(prev).add(normalizedOrder.orderNumber));

    // Show visual banner notification
    setRecentAlertBanner(`🔔 Đơn hàng mới: ${normalizedOrder.orderNumber} (${normalizedOrder.customerName})`);

    // Play crisp Web Audio API chime (ting ting)
    playOrderNotificationChime();

    // Auto-clear alert banner after 8 seconds
    setTimeout(() => {
      setRecentAlertBanner((curr) =>
        curr?.includes(normalizedOrder.orderNumber) ? null : curr
      );
    }, 8000);
  }, []);

  // Handle incoming status update event
  const handleStatusUpdated = useCallback((update: any) => {
    if (!update || !update.orderNumber || !update.status) return;

    setOrders((prev) => {
      const next = prev.map((o) =>
        o.orderNumber === update.orderNumber
          ? { ...o, status: update.status as StaffOrderItem['status'] }
          : o
      );
      cachedStaffOrders = next;
      return next;
    });
  }, []);

  // Connect to SSE stream for all orders (/api/events/orders)
  const { isConnected, isConnecting } = useOrderEvents({
    url: '/events/orders',
    onOrderCreated: handleOrderCreated,
    onStatusUpdated: handleStatusUpdated,
    onFallbackPoll: () => {
      fetchOrders();
    },
  });

  const getStatusBadge = (status: StaffOrderItem['status']) => {
    switch (status) {
      case 'PENDING':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-amber-100 text-amber-800 border border-amber-200">⏳ Chờ duyệt</span>;
      case 'CONFIRMED':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-blue-100 text-blue-800 border border-blue-200">✅ Đã nhận đơn</span>;
      case 'PREPARING':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-orange-100 text-orange-800 border border-orange-200 animate-pulse">🍳 Đang nấu</span>;
      case 'READY':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-purple-100 text-purple-800 border border-purple-200">📦 Đã xong món</span>;
      case 'COMPLETED':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">🎉 Hoàn tất</span>;
      case 'CANCELLED':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-red-100 text-red-800 border border-red-200">❌ Đã hủy</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-gray-100 text-gray-800">{status}</span>;
    }
  };

  const filteredOrders = activeFilter === 'ALL'
    ? orders
    : orders.filter((o) => o.status === activeFilter);

  return (
    <div className="min-h-screen bg-[#0B1410] text-[#FBF9F5]">
      {/* Top Header Bar */}
      <div className="border-b border-[#1F3428] bg-[#0F1B15]/90 backdrop-blur px-4 py-4 sm:px-8">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-2xl">👨‍🍳</span>
              <h1 className="font-serif-editorial text-2xl sm:text-3xl font-medium tracking-tight text-[#FBF9F5]">
                Bếp & Quản trị Đơn Hàng <span className="font-sans text-[#D4F06D] text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#162D20] border border-[#2C563E] ml-2">Kitchen Portal</span>
              </h1>
            </div>
            <p className="text-xs text-[#9AB3A4] mt-1">
              Theo dõi đơn hàng, tiếp nhận chỉ dẫn bếp (Kitchen Instructions) và điều phối trạng thái chế biến
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* View Switcher Tabs */}
            <div className="flex rounded-full bg-[#13221A] p-1 border border-[#243D2F]">
              <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-[#D4F06D] text-[#0B3B24] shadow-xs">
                <span>📋</span>
                <span>Bếp & KDS</span>
              </span>
              <Link
                to="/staff/analytics"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-[#9AB3A4] hover:text-[#FBF9F5] transition"
              >
                <span>📊</span>
                <span>Phân tích</span>
              </Link>
            </div>

            {/* Real-time SSE Connection Status */}
            {isConnected ? (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#D4F06D] bg-[#142B1F] px-3 py-1 rounded-full border border-[#2A533C]">
                <span className="h-2 w-2 rounded-full bg-[#D4F06D] animate-pulse" />
                KDS Trực tiếp
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs font-medium text-[#9AB3A4] bg-[#13221A] px-3 py-1 rounded-full border border-[#243D2F]">
                <span className="h-2 w-2 rounded-full bg-[#5F7668]" />
                {isConnecting ? 'Đang kết nối...' : 'Ngoại tuyến'}
              </span>
            )}

            <span className="text-xs text-[#8DA597] hidden sm:inline">
              Cập nhật: {lastRefreshed.toLocaleTimeString('vi-VN')}
            </span>

            <button
              onClick={() => {
                playOrderNotificationChime();
                setRecentAlertBanner('🔔 Đã kích hoạt & thử chuông thông báo bếp!');
                setTimeout(() => setRecentAlertBanner(null), 3000);
              }}
              className="flex items-center gap-1.5 rounded-full bg-[#162D20] hover:bg-[#1E3B2B] px-3.5 py-2 text-xs font-bold text-[#D4F06D] border border-[#2C563E] transition shadow-xs cursor-pointer"
              title="Bấm để kích hoạt quyền phát âm thanh & thử chuông bếp"
            >
              🔔 Thử chuông
            </button>

            <button
              onClick={() => fetchOrders()}
              className="flex items-center gap-2 rounded-full bg-[#13221A] hover:bg-[#1B2F24] px-3.5 py-2 text-xs font-bold text-[#E8F0E8] border border-[#243D2F] transition cursor-pointer"
            >
              🔄 Làm mới
            </button>
          </div>
        </div>
      </div>

      {/* Real-time Alert Banner */}
      {recentAlertBanner && (
        <div className="bg-[#0B3B24] text-[#FBF9F5] px-4 py-3 shadow-lg border-b border-[#D4F06D]/30 animate-in slide-in-from-top duration-300">
          <div className="mx-auto max-w-7xl flex items-center justify-between">
            <div className="flex items-center gap-3 text-sm font-bold">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D4F06D] opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-[#D4F06D]" />
              </span>
              <span>{recentAlertBanner}</span>
            </div>
            <button
              onClick={() => setRecentAlertBanner(null)}
              className="text-xs bg-white/15 hover:bg-white/25 text-[#FBF9F5] font-bold px-3 py-1 rounded-full transition cursor-pointer"
            >
              Đóng ✕
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
        {/* Status Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 pb-6 border-b border-[#1F3428]">
          {STATUS_FILTERS.map((f) => {
            const isActive = activeFilter === f.key;
            const count = f.key === 'ALL'
              ? orders.length
              : orders.filter((o) => o.status === f.key).length;

            return (
              <button
                key={f.key}
                onClick={() => setActiveFilter(f.key)}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-[#D4F06D] text-[#0B3B24] font-extrabold shadow-sm'
                    : 'bg-[#13221A] text-[#C8D7CE] hover:bg-[#1B2F24] hover:text-white border border-[#243D2F]'
                }`}
              >
                <span>{f.label}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                  isActive ? 'bg-[#0B3B24] text-[#D4F06D]' : 'bg-[#0B1410] text-[#8DA597]'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Orders Grid / List */}
        {loading && orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-[#9AB3A4]">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#D4F06D] border-t-transparent mb-3" />
            <p className="text-sm">Đang tải danh sách đơn...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#243D2F] bg-[#101C15] p-12 text-center text-[#9AB3A4] my-8">
            <p className="text-4xl mb-3">🍽️</p>
            <p className="text-base font-semibold text-[#FBF9F5]">Không có đơn hàng nào ở trạng thái này</p>
            <p className="text-xs text-[#8DA597] mt-1">Đơn hàng mới từ khách sẽ tự động hiển thị tại đây.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 my-6">
            {filteredOrders.map((order) => {
              const isNewlyArrived = newOrderNumbers.has(order.orderNumber);

              return (
                <div
                  key={order.id}
                  className={`rounded-3xl border p-5 shadow-lg transition-all duration-500 flex flex-col justify-between overflow-hidden ${
                    isNewlyArrived
                      ? 'border-[#D4F06D] bg-[#101E17] ring-2 ring-[#D4F06D]/30'
                      : 'border-[#1F3428] bg-[#101C15] hover:border-[#2F4E3C]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 min-w-0 shrink">
                        <span className="font-mono text-[11px] font-bold text-[#D4F06D] bg-[#162D20] px-2.5 py-0.5 rounded-full border border-[#2C563E] truncate max-w-[160px]" title={order.orderNumber}>
                          {order.orderNumber}
                        </span>

                        {/* Visual Alert Badge for newly arrived orders */}
                        {isNewlyArrived && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide bg-[#C84B24] text-[#FBF9F5] animate-pulse shadow shrink-0">
                            🔔 Mới
                          </span>
                        )}
                      </div>

                      <div className="shrink-0">{getStatusBadge(order.status)}</div>
                    </div>

                    <div className="mb-4">
                      <div className="text-sm font-bold text-[#FBF9F5] flex items-center justify-between gap-2">
                        <span className="truncate min-w-0">{order.customerName}</span>
                        <span className="text-xs font-normal text-[#9AB3A4] shrink-0 whitespace-nowrap">
                          {order.fulfillmentType === 'DELIVERY' ? '🛵 Giao hàng' : '🛍️ Lấy tại quán'}
                        </span>
                      </div>
                      {order.customerPhone && (
                        <div className="text-xs text-[#9AB3A4] mt-0.5 flex items-center justify-between">
                          <span className="truncate min-w-0">📞 {order.customerDialCode ? `${order.customerDialCode} ` : ''}{order.customerPhone}</span>
                          {order.preferredContactChannel === 'WHATSAPP' && (
                            <span className="text-[10px] font-bold text-[#D4F06D] bg-[#162D20] px-2 py-0.5 rounded-full border border-[#2C563E] shrink-0">
                              💬 WhatsApp
                            </span>
                          )}
                        </div>
                      )}
                      {(order.hotelOrBuildingName || order.roomOrFloorNumber) && (
                        <div className="text-[11px] text-[#F3EFE6] mt-1.5 font-medium bg-[#182B20] px-2.5 py-1 rounded-xl border border-[#2A4736] truncate">
                          🏨 {order.hotelOrBuildingName}{order.roomOrFloorNumber ? ` - ${order.roomOrFloorNumber}` : ''}
                        </div>
                      )}
                      {order.deliveryAddress && (
                        <div className="text-xs text-[#9AB3A4] mt-1.5 truncate">📍 {order.deliveryAddress}</div>
                      )}
                    </div>

                    <div className="flex items-center justify-between py-2.5 border-t border-[#1F3428] text-xs text-[#C8D7CE]">
                      <span>Số lượng món: <strong>{order.itemCount} món</strong></span>
                      <span className="font-extrabold text-[#D4F06D] text-sm">
                        {order.total.toLocaleString('vi-VN')} {order.currency}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#1F3428] flex items-center justify-between">
                    <span className="text-[11px] text-[#8DA597]">
                      {new Date(order.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <Link
                      to={`/staff/orders/${order.orderNumber}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#D4F06D] hover:bg-[#C6E558] px-4 py-1.5 text-xs font-extrabold text-[#0B3B24] shadow-xs transition"
                    >
                      Xem chi tiết bếp →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
