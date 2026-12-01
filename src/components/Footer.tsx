import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Clock, ShieldCheck, Truck, FileText, Award } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { settings, categories } = useStore();

  return (
    <footer className="bg-[#151D2B] text-gray-300 mt-16">
      {/* Top Commitment Strip */}
      <div className="border-b border-white/10 bg-[#1B263B]">
        <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-brand-red/20 text-brand-red flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">Hàng chính hãng 100%</div>
              <div className="text-xs text-gray-400">Đạt chuẩn chất lượng Quốc gia</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-brand-red/20 text-brand-red flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">Giao hàng toàn quốc</div>
              <div className="text-xs text-gray-400">
                Freeship đơn từ {(settings?.freeShippingThreshold || 300000).toLocaleString('vi-VN')}đ
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-brand-red/20 text-brand-red flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">Hỗ trợ hóa đơn VAT</div>
              <div className="text-xs text-gray-400">Chiết khấu ưu đãi doanh nghiệp</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-brand-red/20 text-brand-red flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">Đổi trả dễ dàng 7 ngày</div>
              <div className="text-xs text-gray-400">Kiểm tra hàng trước khi thanh toán</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div
        className={`max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-2 ${
          (settings?.branches || []).length > 0 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
        } gap-8`}
      >
        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-lg bg-brand-red text-white flex items-center justify-center font-extrabold">
              {settings?.logoText || 'HM'}
            </div>
            <div className="text-lg font-bold text-white">
              {settings?.storeName || 'VPP Hồng Minh'}
            </div>
          </div>
          <p className="text-sm text-gray-400 leading-relaxed mb-4">
            {settings?.tagline ||
              'Hệ thống phân phối văn phòng phẩm, dụng cụ học sinh và giải pháp vật tư văn phòng chính hãng toàn quốc.'}
          </p>
          <div className="space-y-2 text-xs text-gray-400">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-brand-red shrink-0 mt-0.5" />
              <span>{settings?.headquarters || '25 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-brand-red shrink-0" />
              <span>
                Hotline: <strong className="text-white">{settings?.hotline || '1900 6886'}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-brand-red shrink-0" />
              <span>{settings?.email || 'cskh@vpphongminh.vn'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-red shrink-0" />
              <span>{settings?.workingHours || '08:00 - 20:00 (T2 - CN)'}</span>
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
            Danh mục ngành hàng
          </h4>
          <ul className="space-y-2 text-sm">
            {categories.slice(0, 6).map((cat) => (
              <li key={cat.id}>
                <Link
                  to={`/san-pham?category=${cat.slug}`}
                  className="text-gray-400 hover:text-white transition"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
            Hỗ trợ khách hàng
          </h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/san-pham" className="text-gray-400 hover:text-white transition">
                Tất cả sản phẩm
              </Link>
            </li>
            <li>
              <Link to="/san-pham?sale=true" className="text-gray-400 hover:text-white transition">
                Chương trình khuyến mãi
              </Link>
            </li>
            <li>
              <Link to="/gio-hang" className="text-gray-400 hover:text-white transition">
                Giỏ hàng & Thanh toán
              </Link>
            </li>
            <li>
              <Link to="/lien-he" className="text-gray-400 hover:text-white transition">
                Yêu cầu báo giá doanh nghiệp (B2B)
              </Link>
            </li>
          </ul>
        </div>

        {(settings?.branches || []).length > 0 && (
          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Hệ thống chi nhánh
            </h4>
            <div className="space-y-3 text-xs">
              {(settings?.branches || []).map((br, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <div className="font-semibold text-white">
                    {br.region} {br.name && `— ${br.name}`}
                  </div>
                  <div className="text-gray-400 mt-0.5">{br.address}</div>
                  {br.phone && <div className="text-amber-400 mt-0.5">ĐT: {br.phone}</div>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10 py-4 text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            © {new Date().getFullYear()} {settings?.storeName || 'VPP Hồng Minh'}. All rights reserved.
          </div>
          <div>{settings?.businessLicense || 'MST: 0100100216'}</div>
        </div>
      </div>
    </footer>
  );
};
