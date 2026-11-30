import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router';
import { useAuthStore } from '../stores/auth-store';
import { api } from '../lib/api-client';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Mã liên kết xác thực không tồn tại hoặc không hợp lệ.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không trùng khớp.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.post<{ user?: any; message?: string }>('/auth/reset-password', { token, newPassword });

      if (res.error) {
        throw new Error(res.error.message || 'Có lỗi xảy ra khi đặt lại mật khẩu.');
      }

      setSuccess(true);
      if (res.data?.user) {
        login(res.data.user);
      }

      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FBF9F5] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 bg-white p-8 sm:p-10 rounded-3xl border border-[#E5DFD2]">
        <div className="text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F0E8] border border-[#CFE0D1] text-3xl mb-3">
            🔐
          </div>
          <h2 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-[#1A1D1A]">
            Đặt lại mật khẩu mới
          </h2>
          <p className="mt-2 text-sm text-[#5F665E]">
            Nhập mật khẩu mới an toàn cho tài khoản của bạn
          </p>
        </div>

        {error && (
          <div className="text-[#C84B24] text-sm bg-[#C84B24]/8 p-3.5 rounded-2xl border border-[#C84B24]/25">
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="text-[#0B3B24] text-sm bg-[#E8F0E8] p-4 rounded-2xl border border-[#CFE0D1] text-center font-medium">
            ✅ Đặt lại mật khẩu thành công! Đang chuyển hướng về trang chủ...
          </div>
        )}

        {!token ? (
          <div className="text-center space-y-4">
            <p className="text-[#C84B24] text-sm">
              Không tìm thấy token hợp lệ trên URL. Vui lòng yêu cầu lại liên kết quên mật khẩu.
            </p>
            <Link
              to="/auth"
              className="inline-flex items-center justify-center rounded-full bg-[#0B3B24] px-6 py-2.5 text-xs font-semibold text-[#FBF9F5] hover:bg-[#072A19] transition"
            >
              ← Quay lại trang đăng nhập
            </Link>
          </div>
        ) : !success && (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-[11px] font-semibold text-[#5F665E] uppercase tracking-wider mb-1.5">
                Mật khẩu mới
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full px-4 py-2.5 border border-[#E5DFD2] bg-[#FBF9F5]/60 rounded-2xl text-[#1A1D1A] focus:outline-none focus:ring-2 focus:ring-[#0B3B24] focus:border-[#0B3B24] text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#5F665E] uppercase tracking-wider mb-1.5">
                Xác nhận mật khẩu mới
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="w-full px-4 py-2.5 border border-[#E5DFD2] bg-[#FBF9F5]/60 rounded-2xl text-[#1A1D1A] focus:outline-none focus:ring-2 focus:ring-[#0B3B24] focus:border-[#0B3B24] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-5 rounded-full text-[#FBF9F5] font-semibold bg-[#0B3B24] hover:bg-[#072A19] transition focus:outline-none focus:ring-2 focus:ring-[#0B3B24] disabled:opacity-50 text-sm"
            >
              {loading ? 'Đang cập nhật...' : 'Xác nhận đặt lại mật khẩu'}
            </button>

            <div className="text-center pt-2">
              <Link
                to="/auth"
                className="text-xs font-semibold text-[#5F665E] hover:text-[#0B3B24]"
              >
                ← Quay lại đăng nhập
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
