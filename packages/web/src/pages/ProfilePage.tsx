import { Link } from 'react-router';
import { useAuthStore } from '../stores/auth-store';
import { useTasteStore } from '../stores/taste-store';

export function ProfilePage() {
  const { user, logout } = useAuthStore();
  const { activeProfile } = useTasteStore();

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#E5DFD2] p-8 sm:p-10 text-center shadow-sm">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8F0E8] border border-[#CFE0D1] text-3xl mb-2">
            🔐
          </div>
          <h2 className="font-serif-editorial text-2xl font-medium text-[#1A1D1A] mt-3">
            Yêu cầu đăng nhập
          </h2>
          <p className="text-sm text-[#5F665E] mt-2 mb-7 leading-relaxed">
            Vui lòng đăng nhập để xem thông tin hồ sơ và khẩu vị cá nhân của bạn.
          </p>
          <Link
            to="/auth"
            className="inline-flex items-center justify-center rounded-full bg-[#0B3B24] px-7 py-3 text-xs font-semibold text-[#FBF9F5] hover:bg-[#072A19] transition"
          >
            Đến trang Đăng nhập / Đăng ký →
          </Link>
        </div>
      </div>
    );
  }

  // Parse taste preferences
  // Parse taste preferences safely
  let tastePrefs: Record<string, number> = {
    spice_level: 2,
    sweetness: 3,
    sourness: 2,
    fish_sauce_intensity: 2,
    herb_intensity: 3,
    oil_richness: 2,
  };

  try {
    if (user.tastePreferences) {
      const parsed = typeof user.tastePreferences === 'string'
        ? JSON.parse(user.tastePreferences)
        : user.tastePreferences;
      if (parsed && typeof parsed === 'object') {
        tastePrefs = { ...tastePrefs, ...parsed };
      }
    }
  } catch {
    // Keep fallback
  }

  // Parse dietary restrictions safely
  let dietaryTags: string[] = [];
  try {
    if (user.dietaryRestrictions) {
      const parsed = typeof user.dietaryRestrictions === 'string'
        ? JSON.parse(user.dietaryRestrictions)
        : user.dietaryRestrictions;
      if (Array.isArray(parsed)) {
        dietaryTags = parsed;
      }
    }
  } catch {
    // Keep fallback
  }

  const tasteLabels: Record<string, { label: string; icon: string }> = {
    spice_level: { label: 'Độ cay', icon: '🌶️' },
    sweetness: { label: 'Độ ngọt', icon: '🍯' },
    sourness: { label: 'Độ chua', icon: '🍋' },
    fish_sauce_intensity: { label: 'Độ đậm nước mắm', icon: '🐟' },
    herb_intensity: { label: 'Rau thơm & rau mùi', icon: '🌿' },
    oil_richness: { label: 'Độ béo / dầu mỡ', icon: '🥑' },
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8">
        {/* Profile Header Card */}
        <div className="bg-white rounded-3xl border border-[#E5DFD2] p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
            <div className="h-20 w-20 rounded-2xl bg-[#E8F0E8] border border-[#CFE0D1] flex items-center justify-center text-3xl">
              🥢
            </div>
            <div>
              <div className="flex items-center gap-2.5 justify-center sm:justify-start flex-wrap">
                <h1 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-[#1A1D1A]">
                  {user.name}
                </h1>
                <span className="text-[11px] font-semibold px-3 py-0.5 rounded-full bg-[#E8F0E8] text-[#0B3B24] border border-[#CFE0D1]">
                  {user.role || 'CUSTOMER'}
                </span>
              </div>
              <p className="text-xs text-[#5F665E] mt-1.5">📧 {user.email}</p>
              {user.phone && <p className="text-xs text-[#5F665E] mt-0.5">📞 {user.phone}</p>}
              {user.nationality && (
                <div className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#F3EFE6] border border-[#E5DFD2] text-[#1A1D1A] text-xs font-medium">
                  <span>🌍 Quốc tịch:</span>
                  <span className="text-[#0B3B24] font-semibold">{user.nationality}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex sm:flex-col gap-2.5 w-full sm:w-auto">
            {(user.role === 'STAFF' || user.role === 'ADMIN') && (
              <Link
                to="/staff/orders"
                className="flex-1 sm:flex-none text-center rounded-full bg-[#0B1410] hover:bg-[#101C15] border border-[#1E3328] px-5 py-2.5 text-xs font-semibold text-[#D4F06D] transition"
              >
                👨‍🍳 Đến trang Quản trị Bếp →
              </Link>
            )}
            <Link
              to="/taste-profiles"
              className="flex-1 sm:flex-none text-center rounded-full bg-[#0B3B24] hover:bg-[#072A19] px-5 py-2.5 text-xs font-semibold text-[#FBF9F5] transition"
            >
              Chỉnh sửa gu khẩu vị ⚡
            </Link>
            <button
              onClick={logout}
              className="flex-1 sm:flex-none rounded-full border border-[#E5DFD2] bg-white hover:bg-[#F3EFE6] hover:text-[#C84B24] hover:border-[#C84B24]/30 px-5 py-2 text-xs font-semibold text-[#5F665E] transition"
            >
              Đăng xuất
            </button>
          </div>
        </div>

        {/* Taste Profile AI Insights Card */}
        <div className="bg-white rounded-3xl border border-[#E5DFD2] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5DFD2] pb-5">
            <div>
              <h2 className="font-serif-editorial text-xl sm:text-2xl font-medium text-[#1A1D1A] flex items-center gap-2">
                <span>🤖</span> Khẩu vị cá nhân hóa theo AI
              </h2>
              <p className="text-xs text-[#5F665E] mt-1">
                Các món ăn bạn chọn trên thực đơn sẽ tự động tinh chỉnh theo thang điểm này
              </p>
            </div>
            {activeProfile && (
              <span className="self-start sm:self-auto text-xs font-semibold text-[#0B3B24] bg-[#E8F0E8] px-3.5 py-1.5 rounded-full border border-[#CFE0D1]">
                Gu đang kích hoạt: {activeProfile.name}
              </span>
            )}
          </div>

          {/* Taste Sliders Display */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.entries(tastePrefs).map(([key, val]) => {
              const meta = tasteLabels[key] || { label: key, icon: '✨' };
              const percent = Math.min(Math.max((val / 5) * 100, 0), 100);

              return (
                <div
                  key={key}
                  className="rounded-2xl border border-[#E5DFD2] bg-[#FBF9F5] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1A1D1A] flex items-center gap-1.5">
                      <span>{meta.icon}</span> {meta.label}
                    </span>
                    <span className="font-bold text-[#0B3B24] font-mono text-sm">
                      {val} / 5
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#E5DFD2] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0B3B24] rounded-full transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dietary Restrictions */}
          <div className="pt-5 border-t border-[#E5DFD2]">
            <h3 className="text-[11px] font-semibold text-[#5F665E] uppercase tracking-wider mb-3">
              Chế độ &amp; Hạn chế ăn kiêng (Dietary Restrictions)
            </h3>
            {dietaryTags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {dietaryTags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-3.5 py-1 text-xs font-semibold rounded-full bg-[#E8F0E8] text-[#0B3B24] border border-[#CFE0D1]"
                  >
                    🌱 {tag}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#5F665E] italic">
                Không ghi nhận hạn chế ăn kiêng đặc biệt (không kiêng thịt bò, thịt heo, hải sản).
              </p>
            )}
          </div>
        </div>

        {/* Quick Actions / Orders Link */}
        <div className="rounded-3xl border border-[#CFE0D1] bg-[#E8F0E8] p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <h3 className="font-serif-editorial text-lg font-medium text-[#0B3B24]">
              Bạn muốn kiểm tra tình trạng đơn hàng?
            </h3>
            <p className="text-xs text-[#3F4A3E] mt-1">
              Tra cứu nhanh đơn hàng gần đây với mã đơn hàng và số điện thoại của bạn
            </p>
          </div>
          <Link
            to="/orders/lookup"
            className="rounded-full bg-[#0B3B24] hover:bg-[#072A19] px-6 py-2.5 text-xs font-semibold text-[#FBF9F5] transition whitespace-nowrap"
          >
            Tra cứu đơn hàng →
          </Link>
        </div>
      </div>
    </div>
  );
}
