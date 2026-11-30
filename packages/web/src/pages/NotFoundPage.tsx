import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="min-h-[75vh] bg-[#FBF9F5] flex items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="inline-flex h-24 w-24 items-center justify-center rounded-3xl bg-[#E8F0E8] border border-[#CFE0D1] text-5xl">
          🍜
        </div>
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#0B3B24] tracking-[0.2em] uppercase">
            404 - Lỗi đường dẫn
          </p>
          <h1 className="font-serif-editorial text-3xl font-medium text-[#1A1D1A] tracking-tight sm:text-4xl">
            Không tìm thấy trang
          </h1>
          <p className="text-sm text-[#5F665E] leading-relaxed">
            Món ăn hoặc trang bạn đang tìm kiếm không tồn tại hoặc đã được chuyển sang địa chỉ khác.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#0B3B24] text-[#FBF9F5] font-semibold text-sm hover:bg-[#072A19] transition"
          >
            ← Về Trang chủ
          </Link>
          <Link
            to="/menu"
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-white border border-[#E5DFD2] text-[#1A1D1A] font-semibold text-sm hover:bg-[#F3EFE6] transition"
          >
            Xem Thực đơn món 🍲
          </Link>
        </div>
      </div>
    </div>
  );
}
