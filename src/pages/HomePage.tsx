import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  ChevronLeft,
  Flame,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Truck,
  Building2,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { CategoryIcon } from '../components/CategoryIcon';

export const HomePage: React.FC = () => {
  const { settings, banners, categories, products, loading } = useStore();
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeTab, setActiveTab] = useState<string>('all');

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % banners.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [banners.length]);

  const flashSaleProducts = products.filter((p) => p.isFlashSale).slice(0, 4);
  const bestSellerProducts = [...products].sort((a, b) => b.sold - a.sold).slice(0, 8);

  const tabOptions = [
    { id: 'all', label: 'Bán chạy nhất' },
    { id: 'vo-so', label: 'Vở viết & Sổ tay', slugs: ['vo-viet', 'so-tay'] },
    { id: 'but', label: 'Bút viết & Highlight', slugs: ['but-cac-loai', 'but-da-quang-danh-dau'] },
    { id: 'van-phong', label: 'Văn phòng Pro-Line', slugs: ['giay-in-photo', 'do-dung-van-phong', 'luu-tru-tai-lieu'] },
    { id: 'hoa-pham', label: 'Họa phẩm Wonderline', slugs: ['hoa-pham'] },
  ];

  const filteredTabProducts =
    activeTab === 'all'
      ? bestSellerProducts
      : products
          .filter((p) => {
            const tab = tabOptions.find((t) => t.id === activeTab);
            return tab?.slugs?.includes(p.categorySlug);
          })
          .slice(0, 8);

  const currentBanner = banners[activeSlide] || banners[0];

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-[380px] bg-gray-200 rounded-2xl" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-72 bg-gray-200 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-6">
      {/* HERO SECTION: Left Category Sidebar + Right Slider (Classic vpphonghaonline.com.vn layout) */}
      <section className="max-w-7xl mx-auto px-4 pt-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Vertical Category Menu (Desktop) */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 text-xs font-bold uppercase tracking-wider text-gray-500">
              Ngành hàng văn phòng phẩm
            </div>
            <ul className="divide-y divide-gray-100 flex-1">
              {categories.map((cat) => {
                const count = products.filter((p) => p.categorySlug === cat.slug).length;
                return (
                  <li key={cat.id}>
                    <Link
                      to={`/san-pham?category=${cat.slug}`}
                      className="flex items-center justify-between px-4 py-3 hover:bg-brand-lightRed hover:text-brand-red transition group"
                    >
                      <span className="flex items-center gap-2.5 text-sm font-medium text-gray-700 group-hover:text-brand-red">
                        <CategoryIcon name={cat.icon} className="w-4 h-4 text-brand-red shrink-0" />
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 group-hover:bg-white group-hover:text-brand-red font-medium">
                        {count}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link
              to="/san-pham"
              className="px-4 py-2.5 text-center text-xs font-bold text-brand-red bg-brand-lightRed/60 hover:bg-brand-lightRed transition"
            >
              Xem toàn bộ sản phẩm →
            </Link>
          </aside>

          {/* Right Hero Banner Slider + Sub-promo Strip */}
          <div className="lg:col-span-9 flex flex-col gap-4">
            {currentBanner && (
              <div className="relative rounded-2xl overflow-hidden shadow-card min-h-[320px] sm:min-h-[370px] bg-[#1B2A4A] flex items-center">
                <img
                  src={currentBanner.image}
                  alt={currentBanner.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                {/* Readable left gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#141D2E]/95 via-[#141D2E]/75 to-transparent" />

                <div className="relative z-10 max-w-xl p-6 sm:p-10 text-white space-y-4">
                  {currentBanner.badge && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-red text-white text-xs font-bold tracking-wide shadow">
                      <Sparkles className="w-3.5 h-3.5" />
                      {currentBanner.badge}
                    </span>
                  )}
                  <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight tracking-tight">
                    {currentBanner.title}
                  </h1>
                  <p className="text-sm sm:text-base text-gray-200 leading-relaxed">
                    {currentBanner.subtitle}
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-3">
                    <Link
                      to={currentBanner.ctaLink || '/san-pham'}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-bold text-sm shadow-lg transition"
                    >
                      {currentBanner.ctaText || 'Mua sắm ngay'}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      to="/lien-he"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white font-semibold text-sm border border-white/20 transition"
                    >
                      Nhận báo giá sỉ B2B
                    </Link>
                  </div>
                </div>

                {/* Slider Controls */}
                {banners.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlide((prev) => (prev - 1 + banners.length) % banners.length)
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/35 hover:bg-black/60 text-white flex items-center justify-center transition z-20"
                      aria-label="Banner trước"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev + 1) % banners.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/35 hover:bg-black/60 text-white flex items-center justify-center transition z-20"
                      aria-label="Banner tiếp theo"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
                      {banners.map((b, i) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setActiveSlide(i)}
                          className={`h-2 rounded-full transition-all ${
                            i === activeSlide ? 'w-7 bg-brand-red' : 'w-2 bg-white/50 hover:bg-white'
                          }`}
                          aria-label={`Slide ${i + 1}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 3 Quick USP Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-card flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-brand-lightRed text-brand-red flex items-center justify-center shrink-0">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-800">Giao nhanh toàn quốc</div>
                  <div className="text-xs text-gray-500">
                    Freeship đơn từ {(settings?.freeShippingThreshold || 300000).toLocaleString('vi-VN')}đ
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-card flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-800">Ưu đãi Doanh nghiệp</div>
                  <div className="text-xs text-gray-500">Xuất VAT điện tử, chiết khấu sỉ</div>
                </div>
              </div>
              <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-card flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-800">Chính hãng & Đổi trả 7 ngày</div>
                  <div className="text-xs text-gray-500">Kiểm tra hàng trước khi thanh toán</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VISUAL CATEGORY GRID */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-extrabold text-gray-900">Danh mục nổi bật</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Chọn nhanh theo nhóm ngành hàng Schooline, Pro-Line & Wonderline
            </p>
          </div>
          <Link
            to="/san-pham"
            className="text-sm font-semibold text-brand-red hover:underline inline-flex items-center gap-1"
          >
            Tất cả danh mục <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/san-pham?category=${cat.slug}`}
              className="group bg-white rounded-xl p-3 border border-gray-100 shadow-card hover:shadow-cardHover hover:border-brand-red/30 transition text-center flex flex-col items-center"
            >
              <div className="w-16 h-16 rounded-xl bg-gray-50 overflow-hidden mb-2.5 border border-gray-100 group-hover:scale-105 transition">
                <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
              </div>
              <div className="text-xs font-bold text-gray-800 group-hover:text-brand-red line-clamp-2 leading-snug">
                {cat.name}
              </div>
              <span className="mt-1 text-[10px] font-medium text-gray-400">{cat.line}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* FLASH SALE / KHUYẾN MÃI HOT */}
      {flashSaleProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4">
          <div className="bg-gradient-to-br from-[#D31B22] to-[#9E1117] rounded-2xl p-5 sm:p-6 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3 text-white">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <Flame className="w-6 h-6 text-amber-300" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight">
                    DEAL HOT TRONG TUẦN — GIÁ TỐT TẠI KHO
                  </h2>
                  <p className="text-xs text-red-100">
                    {(settings?.promoCodes || []).filter((c) => c.active).length > 0 ? (
                      <>
                        Ưu đãi mã giảm giá:{' '}
                        {(settings?.promoCodes || [])
                          .filter((c) => c.active)
                          .slice(0, 3)
                          .map((c, idx) => (
                            <span key={c.code}>
                              {idx > 0 && ' • '}
                              <strong className="text-amber-300">{c.code}</strong> ({c.label})
                            </span>
                          ))}
                      </>
                    ) : (
                      'Sản phẩm ưu đãi giá tốt nhất trong tuần'
                    )}
                  </p>
                </div>
              </div>
              <Link
                to="/san-pham?sale=true"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-brand-red font-bold text-xs hover:bg-amber-50 transition self-start sm:self-auto"
              >
                Xem tất cả khuyến mãi <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {flashSaleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TABBED PRODUCT SHOWCASE */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-brand-lightRed text-brand-red flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">Sản phẩm tiêu biểu</h2>
              <p className="text-xs text-gray-500">
                Chọn lọc các dòng văn phòng phẩm và dụng cụ học tập chính hãng
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {tabOptions.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                  activeTab === tab.id
                    ? 'bg-brand-red text-white shadow-sm'
                    : 'bg-white text-gray-600 border border-gray-200 hover:border-brand-red hover:text-brand-red'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredTabProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-7 text-center">
          <Link
            to="/san-pham"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border-2 border-brand-red text-brand-red hover:bg-brand-red hover:text-white font-bold text-sm transition"
          >
            Xem toàn bộ {products.length} sản phẩm
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* B2B / BRAND HERITAGE CALLOUT BANNER */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-lightRed text-brand-red text-xs font-bold">
              <ShieldCheck className="w-4 h-4" />
              {settings?.b2bSection?.badge ||
                'GIẢI PHÁP CUNG ỨNG VĂN PHÒNG PHẨM DOANH NGHIỆP & TRƯỜNG HỌC'}
            </div>
            <h3 className="text-2xl font-extrabold text-gray-900">
              {settings?.b2bSection?.title ||
                'Cần báo giá văn phòng phẩm định kỳ với chiết khấu cao?'}
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              {settings?.b2bSection?.description ||
                `${settings?.storeName || 'VPP Huyền Trang'} cung cấp trọn gói giấy in, sổ da khắc logo, bút viết, lưu trữ hồ sơ và dụng cụ học tập cho doanh nghiệp, cơ quan và trường học. Hỗ trợ giao hàng tận nơi và xuất hóa đơn VAT đầy đủ.`}
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
            <Link
              to="/lien-he"
              className="py-3 px-5 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-bold text-sm text-center shadow transition"
            >
              {settings?.b2bSection?.ctaText || 'Gửi yêu cầu báo giá ngay'}
            </Link>
            {settings?.hotline && (
              <a
                href={`tel:${settings.hotline.replace(/\s/g, '')}`}
                className="py-3 px-5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-sm text-center transition"
              >
                Gọi Hotline: {settings.hotline}
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
