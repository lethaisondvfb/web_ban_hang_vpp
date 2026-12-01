import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  Building2,
  ChevronRight,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const ContactPage: React.FC = () => {
  const { settings } = useStore();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    subject: 'Báo giá doanh nghiệp (B2B)',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<any>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gửi liên hệ thất bại');
      setSubmitted(data);
      setForm({
        name: '',
        phone: '',
        email: '',
        subject: 'Báo giá doanh nghiệp (B2B)',
        message: '',
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
      <nav className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link to="/" className="hover:text-brand-red">
          Trang chủ
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-gray-800">Liên hệ</span>
      </nav>

      {/* Hero Header */}
      <div className="bg-gradient-to-r from-[#1B2A4A] to-[#293E6A] text-white rounded-2xl p-6 sm:p-10">
        <span className="inline-block px-3 py-1 rounded-full bg-brand-red text-xs font-bold mb-3">
          HỖ TRỢ KHÁCH HÀNG & ĐỐI TÁC B2B
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          Liên hệ với {settings?.storeName || 'VPP Huyền Trang'}
        </h1>
        <p className="text-sm sm:text-base text-gray-200 mt-2 max-w-2xl">
          Đội ngũ tư vấn sẵn sàng hỗ trợ đặt hàng sỉ/lẻ, gửi bảng báo giá doanh nghiệp có chiết khấu
          và giải đáp chính sách giao nhận toàn quốc.
        </p>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Contact Info & Branches */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-gray-900">Thông tin liên hệ trực tiếp</h2>

            <div className="space-y-3.5 text-sm">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-brand-lightRed text-brand-red flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs text-gray-500">Hotline đặt hàng & CSKH</div>
                  <div className="font-bold text-gray-900">
                    {settings?.hotline || '1900 6886'}{' '}
                    {settings?.hotlineSub && (
                      <span className="text-gray-500 font-normal">/ {settings.hotlineSub}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-brand-lightRed text-brand-red flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs text-gray-500">Email hỗ trợ & Báo giá</div>
                  <div className="font-bold text-gray-900">
                    {settings?.email || 'cskh@vpphuyentrang.vn'}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-brand-lightRed text-brand-red flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs text-gray-500">Trụ sở chính</div>
                  <div className="font-semibold text-gray-800">
                    {settings?.headquarters || '25 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội'}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-brand-lightRed text-brand-red flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs text-gray-500">Giờ làm việc</div>
                  <div className="font-semibold text-gray-800">
                    {settings?.workingHours || '08:00 - 20:00 (Thứ 2 - Chủ nhật)'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {(settings?.branches || []).length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-brand-red" />
                Hệ thống chi nhánh / Cửa hàng
              </h2>
              <div className="space-y-3">
                {(settings?.branches || []).map((br, i) => (
                  <div key={i} className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
                    <span className="text-[11px] font-bold uppercase text-brand-red">
                      {br.region}
                    </span>
                    <div className="font-bold text-sm text-gray-900 mt-0.5">{br.name}</div>
                    <div className="text-xs text-gray-600 mt-1">{br.address}</div>
                    {br.phone && (
                      <div className="text-xs font-semibold text-gray-800 mt-1">ĐT: {br.phone}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Contact / Quote Form */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 sm:p-8">
            <h2 className="text-xl font-extrabold text-gray-900 mb-1">
              Gửi tin nhắn / Yêu cầu báo giá
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              Điền thông tin bên dưới, đội ngũ tư vấn sẽ liên hệ phản hồi trong vòng 30 phút.
            </p>

            {submitted && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-sm text-emerald-900">
                  <div className="font-bold">
                    Đã gửi liên hệ thành công! (Mã: {submitted.id})
                  </div>
                  <p className="text-emerald-700 mt-0.5">
                    Cảm ơn bạn đã liên hệ {settings?.storeName}. Chúng tôi sẽ gọi lại tư vấn sớm
                    nhất.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Họ và tên <span className="text-brand-red">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Nguyễn Văn A"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-red"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Số điện thoại <span className="text-brand-red">*</span>
                  </label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="0912 345 678"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-red"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="email@congty.vn"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-red"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">Chủ đề</label>
                  <select
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:border-brand-red"
                  >
                    <option value="Báo giá doanh nghiệp (B2B)">Báo giá doanh nghiệp (B2B)</option>
                    <option value="Đăng ký làm đại lý phân phối">Đăng ký làm đại lý phân phối</option>
                    <option value="Tư vấn sản phẩm & đơn hàng">Tư vấn sản phẩm & đơn hàng</option>
                    <option value="Góp ý / Khiếu nại dịch vụ">Góp ý / Khiếu nại dịch vụ</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Nội dung chi tiết <span className="text-brand-red">*</span>
                </label>
                <textarea
                  required
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Nhập danh sách sản phẩm cần báo giá, số lượng dự kiến hoặc câu hỏi của bạn..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-red"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-7 py-3 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md transition disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Đang gửi thông tin...' : 'Gửi yêu cầu liên hệ'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
