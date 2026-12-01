import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronRight,
  ShoppingCart,
  Zap,
  Plus,
  Minus,
  CheckCircle2,
  Truck,
  ShieldCheck,
  FileText,
  ArrowLeft,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { formatVnd, calcDiscountPercent } from '../utils/format';
import { ProductCard } from '../components/ProductCard';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { products, categories, settings } = useStore();
  const { addToCart } = useCart();
  const [qty, setQty] = useState(1);

  const product = products.find((p) => p.slug === slug || p.id === slug);

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-gray-800 mb-2">Không tìm thấy sản phẩm</h2>
        <p className="text-sm text-gray-500 mb-5">
          Sản phẩm có thể đã ngừng kinh doanh hoặc đường dẫn không chính xác.
        </p>
        <Link
          to="/san-pham"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-red text-white font-semibold text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Quay lại danh sách sản phẩm
        </Link>
      </div>
    );
  }

  const category = categories.find((c) => c.slug === product.categorySlug);
  const discountPct = calcDiscountPercent(product.price, product.originalPrice);
  const related = products
    .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
    .slice(0, 4);
  const fallbackRelated =
    related.length > 0 ? related : products.filter((p) => p.id !== product.id).slice(0, 4);

  const handleBuyNow = () => {
    addToCart(product, qty, false);
    navigate('/gio-hang');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
      {/* Breadcrumb */}
      <nav className="flex items-center flex-wrap gap-1.5 text-xs text-gray-500">
        <Link to="/" className="hover:text-brand-red">
          Trang chủ
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/san-pham" className="hover:text-brand-red">
          Sản phẩm
        </Link>
        {category && (
          <>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to={`/san-pham?category=${category.slug}`} className="hover:text-brand-red">
              {category.name}
            </Link>
          </>
        )}
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-gray-800 truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main Product Box */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Image */}
        <div className="lg:col-span-5">
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#F8F9FA] border border-gray-100">
            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
            {discountPct > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-lg bg-brand-red text-white text-xs font-extrabold shadow">
                Giảm {discountPct}%
              </span>
            )}
          </div>
        </div>

        {/* Right Info */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="flex items-center flex-wrap gap-2 text-xs mb-2">
            <span className="px-2.5 py-1 rounded-md bg-brand-lightRed text-brand-red font-bold">
              {product.brandLine}
            </span>
            <span className="text-gray-400 font-mono">Mã SKU: {product.sku}</span>
            <span className="text-gray-300">|</span>
            {product.stock > 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Còn hàng ({product.stock} {product.unit})
              </span>
            ) : (
              <span className="text-red-600 font-semibold">Tạm hết hàng</span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 leading-snug">
            {product.name}
          </h1>

          <div className="flex items-center gap-3 mt-3 text-sm text-gray-500">
            <span>Đơn vị: {product.unit}</span>
            {product.sold > 0 && (
              <>
                <span>•</span>
                <span>Đã bán {product.sold.toLocaleString('vi-VN')}</span>
              </>
            )}
          </div>

          {/* Price Box */}
          <div className="mt-5 p-4 rounded-xl bg-gray-50 border border-gray-100 flex items-baseline flex-wrap gap-3">
            <span className="text-3xl font-extrabold text-brand-red">
              {formatVnd(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <>
                <span className="text-base text-gray-400 line-through">
                  {formatVnd(product.originalPrice)}
                </span>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                  Tiết kiệm {formatVnd(product.originalPrice - product.price)}
                </span>
              </>
            )}
          </div>

          <p className="mt-4 text-sm text-gray-600 leading-relaxed">{product.shortDesc}</p>

          {/* Quantity & Action Buttons */}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <div className="flex items-center border border-gray-200 rounded-xl bg-white">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-3 hover:bg-gray-50 text-gray-600 rounded-l-xl"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                min={1}
                max={Math.max(1, product.stock)}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-14 text-center font-bold text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="p-3 hover:bg-gray-50 text-gray-600 rounded-r-xl"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => addToCart(product, qty, true)}
              className="flex-1 min-w-[170px] py-3.5 px-5 rounded-xl border-2 border-brand-red text-brand-red hover:bg-brand-lightRed font-bold text-sm inline-flex items-center justify-center gap-2 transition disabled:opacity-40"
            >
              <ShoppingCart className="w-4 h-4" />
              Thêm vào giỏ hàng
            </button>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleBuyNow}
              className="flex-1 min-w-[170px] py-3.5 px-5 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md transition disabled:opacity-40"
            >
              <Zap className="w-4 h-4" />
              Đặt mua ngay
            </button>
          </div>

          {/* Commitments */}
          <div className="mt-6 pt-5 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-gray-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-brand-red shrink-0" />
              <span>
                Freeship từ {(settings?.freeShippingThreshold || 300000).toLocaleString('vi-VN')}đ
              </span>
            </div>
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand-red shrink-0" />
              <span>Xuất hóa đơn VAT doanh nghiệp</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-red shrink-0" />
              <span>Chính hãng 100%, đổi trả 7 ngày</span>
            </div>
          </div>
        </div>
      </div>

      {/* Description & Technical Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-100 shadow-card p-6">
          <h2 className="text-lg font-extrabold text-gray-900 pb-3 border-b border-gray-100 mb-4">
            Mô tả chi tiết sản phẩm
          </h2>
          <p className="text-sm text-gray-700 leading-7 whitespace-pre-line">
            {product.description || product.shortDesc}
          </p>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-100 shadow-card p-6">
          <h2 className="text-lg font-extrabold text-gray-900 pb-3 border-b border-gray-100 mb-4">
            Thông số kỹ thuật
          </h2>
          <dl className="divide-y divide-gray-100 text-sm">
            {Object.entries(product.specs || {}).map(([k, v]) => (
              <div key={k} className="py-2.5 flex justify-between gap-4">
                <dt className="text-gray-500 shrink-0">{k}</dt>
                <dd className="font-semibold text-gray-800 text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Related Products */}
      <section>
        <h2 className="text-xl font-extrabold text-gray-900 mb-4">Sản phẩm liên quan</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {fallbackRelated.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
};
