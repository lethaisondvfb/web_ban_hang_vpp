import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Flame } from 'lucide-react';
import { Product } from '../types';
import { useCart } from '../context/CartContext';
import { formatVnd, calcDiscountPercent } from '../utils/format';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { addToCart } = useCart();
  const discountPct = calcDiscountPercent(product.price, product.originalPrice);

  return (
    <div className="group bg-white rounded-xl border border-gray-100 shadow-card hover:shadow-cardHover hover:border-red-100 transition-all duration-200 flex flex-col overflow-hidden">
      {/* Image Box */}
      <Link
        to={`/san-pham/${product.slug}`}
        className="relative aspect-square bg-[#F8F9FA] overflow-hidden block"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
          {discountPct > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-brand-red text-white text-[11px] font-bold shadow-sm">
              -{discountPct}%
            </span>
          )}
          {product.isFlashSale && (
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-amber-500 text-white text-[10px] font-bold shadow-sm">
              <Flame className="w-3 h-3" /> HOT
            </span>
          )}
        </div>

        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-white/90 backdrop-blur-sm text-[10px] font-semibold text-gray-600 border border-gray-200/70">
          {product.brandLine}
        </span>

        {product.stock <= 0 && (
          <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
            <span className="px-3 py-1 rounded-full bg-white text-gray-900 font-bold text-xs">
              Tạm hết hàng
            </span>
          </div>
        )}
      </Link>

      {/* Info Body */}
      <div className="p-3.5 flex flex-col flex-1">
        <div className="text-[11px] text-gray-400 font-mono mb-1 flex items-center justify-between">
          <span>SKU: {product.sku}</span>
          <span>{product.unit}</span>
        </div>

        <Link
          to={`/san-pham/${product.slug}`}
          className="text-sm font-semibold text-gray-800 hover:text-brand-red line-clamp-2 min-h-[40px] transition"
        >
          {product.name}
        </Link>

        {/* Stock / Real Sold Count */}
        <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
          {product.sold > 0 ? (
            <span>Đã bán {product.sold.toLocaleString('vi-VN')}</span>
          ) : (
            <span className="truncate">{product.shortDesc || `Đơn vị: ${product.unit}`}</span>
          )}
        </div>

        {/* Price + Action */}
        <div className="mt-auto pt-3 flex items-end justify-between gap-2">
          <div>
            <div className="text-base font-extrabold text-brand-red leading-tight">
              {formatVnd(product.price)}
            </div>
            {product.originalPrice > product.price && (
              <div className="text-xs text-gray-400 line-through">
                {formatVnd(product.originalPrice)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1, false)}
            title="Thêm vào giỏ hàng"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-brand-lightRed text-brand-red hover:bg-brand-red hover:text-white disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold transition shrink-0"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Thêm</span>
          </button>
        </div>
      </div>
    </div>
  );
};
