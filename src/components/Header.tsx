import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Phone,
  Mail,
  MapPin,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { formatVnd } from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

export const Header: React.FC = () => {
  const { settings, categories, products } = useStore();
  const { totalItems, setDrawerOpen } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchTerm, setSearchTerm] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setCatDropdownOpen(false);
  }, [location.pathname, location.search]);

  const trimmedQuery = searchTerm.trim().toLowerCase();
  const searchSuggestions = trimmedQuery
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(trimmedQuery) ||
            p.sku.toLowerCase().includes(trimmedQuery) ||
            p.brandLine.toLowerCase().includes(trimmedQuery)
        )
        .slice(0, 6)
    : [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      navigate('/san-pham');
    } else {
      navigate(`/san-pham?q=${encodeURIComponent(searchTerm.trim())}`);
    }
    setSearchFocused(false);
  };

  const navLinks = [
    { label: 'Trang chủ', to: '/' },
    { label: 'Sản phẩm', to: '/san-pham' },
    { label: 'Khuyến mãi', to: '/san-pham?sale=true' },
    { label: 'Liên hệ & Báo giá', to: '/lien-he' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      {/* Top Utility Bar - Inspired by vpphonghaonline.com.vn */}
      <div className="bg-[#1B2A4A] text-white/90 text-xs">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 truncate">
            <span className="hidden md:inline-flex items-center gap-1.5 truncate">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">
                {settings?.announcementText || 'Văn phòng phẩm chính hãng — Giao hàng toàn quốc'}
              </span>
            </span>
            <span className="md:hidden inline-flex items-center gap-1.5">
              <Phone className="w-3 h-3 text-amber-400" />
              Hotline: <strong>{settings?.hotline || '1900 6886'}</strong>
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <a
              href={`mailto:${settings?.email || 'cskh@vpphuyentrang.vn'}`}
              className="hidden sm:inline-flex items-center gap-1 hover:text-white transition"
            >
              <Mail className="w-3.5 h-3.5 text-amber-400" />
              {settings?.email || 'cskh@vpphuyentrang.vn'}
            </a>
            <Link
              to="/lien-he"
              className="hidden lg:inline-flex items-center gap-1 hover:text-white transition"
            >
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              {(settings?.branches || []).length > 0 ? 'Hệ thống cửa hàng' : 'Liên hệ'}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-gray-700 hover:bg-gray-100"
            aria-label="Mở menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-10 h-10 rounded-xl bg-brand-red text-white flex items-center justify-center font-extrabold text-lg shadow-sm group-hover:bg-brand-darkRed transition">
              {settings?.logoText || 'HM'}
            </div>
            <div className="leading-tight">
              <div className="font-extrabold text-lg sm:text-xl tracking-tight text-brand-red">
                {settings?.storeName || 'VPP Huyền Trang'}
              </div>
              <div className="text-[11px] font-medium text-gray-500 hidden sm:block">
                {settings?.logoSubtitle || 'VĂN PHÒNG PHẨM TRỰC TUYẾN'}
              </div>
            </div>
          </Link>

          {/* Search Bar */}
          <div ref={searchBoxRef} className="hidden md:block flex-1 max-w-xl relative">
            <form onSubmit={handleSearchSubmit} className="flex">
              <input
                type="text"
                value={searchTerm}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm kiếm vở viết, bút gel, giấy in A4, mã SKU..."
                className="w-full pl-4 pr-12 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-l-lg focus:outline-none focus:bg-white focus:border-brand-red transition"
              />
              <button
                type="submit"
                className="px-5 bg-brand-red hover:bg-brand-darkRed text-white rounded-r-lg font-medium text-sm inline-flex items-center gap-1.5 transition"
              >
                <Search className="w-4 h-4" />
                <span className="hidden xl:inline">Tìm</span>
              </button>
            </form>

            {/* Live Search Autocomplete */}
            {searchFocused && trimmedQuery.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                {searchSuggestions.length > 0 ? (
                  <div>
                    <div className="px-3.5 py-2 bg-gray-50 text-xs font-semibold text-gray-500 border-b border-gray-100">
                      Sản phẩm phù hợp ({searchSuggestions.length})
                    </div>
                    <ul className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
                      {searchSuggestions.map((p) => (
                        <li key={p.id}>
                          <Link
                            to={`/san-pham/${p.slug}`}
                            onClick={() => setSearchFocused(false)}
                            className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-brand-lightRed/50 transition"
                          >
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-11 h-11 rounded-md object-cover bg-gray-100 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-medium text-gray-800 truncate">
                                {p.name}
                              </div>
                              <div className="text-xs text-gray-500 flex items-center gap-2 mt-0.5">
                                <span className="font-mono">{p.sku}</span>
                                <span>•</span>
                                <span className="font-bold text-brand-red">
                                  {formatVnd(p.price)}
                                </span>
                              </div>
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="w-full py-2 text-center text-xs font-semibold text-brand-red bg-gray-50 hover:bg-gray-100 border-t border-gray-100"
                    >
                      Xem tất cả kết quả cho "{searchTerm}" →
                    </button>
                  </div>
                ) : (
                  <div className="p-4 text-sm text-gray-500 text-center">
                    Không tìm thấy sản phẩm khớp với "{searchTerm}"
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Hotline + Cart Actions */}
          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            <a
              href={`tel:${(settings?.hotline || '19006886').replace(/\s/g, '')}`}
              className="hidden xl:flex items-center gap-2.5 group"
            >
              <div className="w-10 h-10 rounded-full bg-brand-lightRed text-brand-red flex items-center justify-center group-hover:bg-brand-red group-hover:text-white transition">
                <Phone className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <div className="text-[11px] text-gray-500">Tư vấn & Đặt sỉ</div>
                <div className="font-bold text-brand-red text-sm">
                  {settings?.hotline || '1900 6886'}
                </div>
              </div>
            </a>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative flex items-center gap-2 px-3.5 py-2 rounded-lg border border-gray-200 hover:border-brand-red hover:bg-brand-lightRed/40 transition"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5 text-brand-red" />
                <span className="absolute -top-2 -right-2.5 min-w-[20px] h-5 px-1 rounded-full bg-brand-red text-white text-[11px] font-bold flex items-center justify-center">
                  {totalItems}
                </span>
              </div>
              <div className="hidden sm:block text-left leading-tight pl-1">
                <div className="text-[11px] text-gray-500">Giỏ hàng</div>
                <div className="text-xs font-bold text-gray-800">
                  {totalItems > 0 ? `${totalItems} sản phẩm` : 'Chưa có SP'}
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Mobile search bar */}
        <div className="md:hidden px-4 pb-3">
          <form onSubmit={handleSearchSubmit} className="flex">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm vở viết, bút, giấy A4..."
              className="w-full px-3.5 py-2 text-sm bg-gray-50 border border-gray-200 rounded-l-lg focus:outline-none focus:border-brand-red"
            />
            <button
              type="submit"
              className="px-4 bg-brand-red text-white rounded-r-lg flex items-center"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Main Navigation Bar (Crimson Accent like Hồng Hà Online) */}
      <nav className="hidden lg:block bg-brand-red text-white">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center">
            {/* Mega Category Dropdown Trigger */}
            <div
              className="relative"
              onMouseEnter={() => setCatDropdownOpen(true)}
              onMouseLeave={() => setCatDropdownOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatDropdownOpen((v) => !v)}
                className="flex items-center gap-2.5 bg-brand-darkRed hover:bg-[#8E0E14] px-5 py-3 font-semibold text-sm tracking-wide w-64 justify-between transition"
              >
                <span className="flex items-center gap-2">
                  <Menu className="w-4 h-4" />
                  DANH MỤC SẢN PHẨM
                </span>
                <ChevronDown className="w-4 h-4" />
              </button>

              {catDropdownOpen && (
                <div className="absolute left-0 top-full w-64 bg-white text-gray-800 shadow-2xl border border-gray-100 rounded-b-xl overflow-hidden z-50">
                  <ul className="divide-y divide-gray-100">
                    {categories.map((cat) => (
                      <li key={cat.id}>
                        <Link
                          to={`/san-pham?category=${cat.slug}`}
                          className="flex items-center justify-between px-4 py-2.5 hover:bg-brand-lightRed hover:text-brand-red transition text-sm"
                        >
                          <span className="flex items-center gap-2.5 font-medium">
                            <CategoryIcon name={cat.icon} className="w-4 h-4 text-brand-red" />
                            {cat.name}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Horizontal Links */}
            <div className="flex items-center ml-2">
              {navLinks.map((item) => {
                const isActive =
                  item.to === '/'
                    ? location.pathname === '/'
                    : location.pathname + location.search === item.to ||
                      (item.to === '/san-pham' &&
                        location.pathname === '/san-pham' &&
                        !location.search.includes('sale=true'));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-4 py-3 text-sm font-medium transition hover:bg-white/10 ${
                      isActive ? 'bg-white/15 font-semibold' : ''
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                to="/gio-hang"
                className={`px-4 py-3 text-sm font-medium transition hover:bg-white/10 ${
                  location.pathname === '/gio-hang' ? 'bg-white/15 font-semibold' : ''
                }`}
              >
                Giỏ hàng & Đặt hàng
              </Link>
            </div>
          </div>

          <div className="text-xs text-white/90 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-amber-300" />
            {settings?.navHighlightText || 'Hàng chính hãng 100% — Hỗ trợ VAT'}
          </div>
        </div>
      </nav>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-gray-200 shadow-lg">
          <div className="px-4 py-3 space-y-1">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-gray-800 hover:bg-brand-lightRed hover:text-brand-red"
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/gio-hang"
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-gray-800 hover:bg-brand-lightRed hover:text-brand-red"
            >
              Giỏ hàng ({totalItems})
            </Link>
          </div>
          <div className="px-4 py-3 border-t border-gray-100">
            <div className="text-xs font-bold uppercase text-gray-400 mb-2">Danh mục sản phẩm</div>
            <div className="grid grid-cols-2 gap-1.5">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/san-pham?category=${cat.slug}`}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-gray-50 text-xs font-medium text-gray-700 hover:bg-brand-lightRed hover:text-brand-red"
                >
                  <CategoryIcon name={cat.icon} className="w-3.5 h-3.5 text-brand-red shrink-0" />
                  <span className="truncate">{cat.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
