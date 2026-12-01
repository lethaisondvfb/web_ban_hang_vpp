import React, { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search, X, ChevronRight, PackageOpen } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { CategoryIcon } from '../components/CategoryIcon';

const PRICE_RANGES = [
  { id: 'all', label: 'Tất cả mức giá', min: 0, max: Infinity },
  { id: 'under-60', label: 'Dưới 60.000đ', min: 0, max: 60000 },
  { id: '60-150', label: '60.000đ - 150.000đ', min: 60000, max: 150000 },
  { id: '150-300', label: '150.000đ - 300.000đ', min: 150000, max: 300000 },
  { id: 'over-300', label: 'Trên 300.000đ', min: 300000, max: Infinity },
];

export const ProductsPage: React.FC = () => {
  const { categories, products, loading } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlCat = searchParams.get('category') || 'all';
  const urlQuery = searchParams.get('q') || '';
  const urlSale = searchParams.get('sale') === 'true';

  const [selectedCategory, setSelectedCategory] = useState(urlCat);
  const [selectedLine, setSelectedLine] = useState('all');
  const [priceRange, setPriceRange] = useState('all');
  const [onlySale, setOnlySale] = useState(urlSale);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [keyword, setKeyword] = useState(urlQuery);
  const [sortBy, setSortBy] = useState<'featured' | 'bestseller' | 'price-asc' | 'price-desc'>('featured');

  useEffect(() => {
    setSelectedCategory(urlCat);
    setKeyword(urlQuery);
    setOnlySale(urlSale);
  }, [urlCat, urlQuery, urlSale]);

  const brandLines = useMemo(() => {
    const set = new Set(products.map((p) => p.brandLine).filter(Boolean));
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const range = PRICE_RANGES.find((r) => r.id === priceRange) || PRICE_RANGES[0];
    const q = keyword.trim().toLowerCase();

    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      if (selectedLine !== 'all' && p.brandLine !== selectedLine) return false;
      if (p.price < range.min || p.price > range.max) return false;
      if (onlySale && !(p.originalPrice > p.price || p.isFlashSale)) return false;
      if (onlyInStock && p.stock <= 0) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q) &&
        !p.shortDesc.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'bestseller') return [...list].sort((a, b) => b.sold - a.sold);
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, selectedCategory, selectedLine, priceRange, onlySale, onlyInStock, keyword, sortBy]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);

  const handleCategoryChange = (slug: string) => {
    setSelectedCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedLine('all');
    setPriceRange('all');
    setOnlySale(false);
    setOnlyInStock(false);
    setKeyword('');
    setSortBy('featured');
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-gray-500 mb-5">
        <Link to="/" className="hover:text-brand-red">
          Trang chủ
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/san-pham" onClick={resetFilters} className="hover:text-brand-red">
          Sản phẩm
        </Link>
        {activeCategoryObj && (
          <>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-gray-800">{activeCategoryObj.name}</span>
          </>
        )}
      </nav>

      {/* Page Banner Header */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            {activeCategoryObj
              ? activeCategoryObj.name
              : onlySale
              ? 'Chương trình Khuyến mãi Hot'
              : 'Tất cả sản phẩm Văn phòng phẩm'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {activeCategoryObj?.description ||
              'Đầy đủ vở viết, sổ da, bút ký, giấy in A4 và dụng cụ văn phòng chính hãng giá tốt.'}
          </p>
        </div>
        <div className="text-sm font-semibold text-gray-600 bg-gray-50 px-4 py-2 rounded-xl border border-gray-100 shrink-0">
          Hiển thị <span className="text-brand-red font-extrabold">{filteredProducts.length}</span>{' '}
          sản phẩm
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-3 space-y-5">
          {/* Categories Filter */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-4">
            <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2 pb-3 border-b border-gray-100 mb-3">
              <SlidersHorizontal className="w-4 h-4 text-brand-red" />
              Danh mục sản phẩm
            </h3>
            <ul className="space-y-1">
              <li>
                <button
                  type="button"
                  onClick={() => handleCategoryChange('all')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition ${
                    selectedCategory === 'all'
                      ? 'bg-brand-lightRed text-brand-red font-bold'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span>Tất cả sản phẩm</span>
                  <span className="text-xs opacity-75">{products.length}</span>
                </button>
              </li>
              {categories.map((cat) => {
                const count = products.filter((p) => p.categorySlug === cat.slug).length;
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => handleCategoryChange(cat.slug)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition ${
                        selectedCategory === cat.slug
                          ? 'bg-brand-lightRed text-brand-red font-bold'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <CategoryIcon name={cat.icon} className="w-3.5 h-3.5 text-brand-red shrink-0" />
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <span className="text-xs opacity-75">{count}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Price Range Filter */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-4">
            <h3 className="font-bold text-sm text-gray-900 pb-3 border-b border-gray-100 mb-3">
              Khoảng giá
            </h3>
            <div className="space-y-1.5">
              {PRICE_RANGES.map((r) => (
                <label
                  key={r.id}
                  className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-gray-50 cursor-pointer text-sm text-gray-700"
                >
                  <input
                    type="radio"
                    name="priceRange"
                    checked={priceRange === r.id}
                    onChange={() => setPriceRange(r.id)}
                    className="accent-brand-red"
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Brand Line & Checkboxes */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-4 space-y-4">
            <div>
              <h3 className="font-bold text-sm text-gray-900 pb-2.5 border-b border-gray-100 mb-2.5">
                Dòng sản phẩm
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedLine('all')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                    selectedLine === 'all'
                      ? 'bg-brand-red text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Tất cả
                </button>
                {brandLines.map((line) => (
                  <button
                    key={line}
                    type="button"
                    onClick={() => setSelectedLine(line)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                      selectedLine === line
                        ? 'bg-brand-red text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {line}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-gray-100">
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlySale}
                  onChange={(e) => setOnlySale(e.target.checked)}
                  className="rounded accent-brand-red"
                />
                Chỉ hiện sản phẩm đang giảm giá
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  className="rounded accent-brand-red"
                />
                Chỉ hiện sản phẩm còn hàng
              </label>
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="w-full py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 flex items-center justify-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Xóa bộ lọc
            </button>
          </div>
        </aside>

        {/* Product Grid Area */}
        <div className="lg:col-span-9 space-y-4">
          {/* Toolbar */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-card p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Lọc nhanh theo tên hoặc mã SKU..."
                className="w-full pl-9 pr-8 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:bg-white focus:border-brand-red"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => setKeyword('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 whitespace-nowrap">Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-sm font-medium bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-red"
              >
                <option value="featured">Nổi bật nhất</option>
                <option value="bestseller">Bán chạy nhất</option>
                <option value="price-asc">Giá: Thấp đến Cao</option>
                <option value="price-desc">Giá: Cao đến Thấp</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-80 bg-gray-200 animate-pulse rounded-xl" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <PackageOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-800 mb-1">
                Không tìm thấy sản phẩm phù hợp
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                Hãy thử bỏ bớt điều kiện lọc hoặc tìm với từ khóa khác.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-darkRed"
              >
                Xem tất cả sản phẩm
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
