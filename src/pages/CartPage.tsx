import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Tag,
  CheckCircle2,
  Truck,
  Building2,
  CreditCard,
  ChevronRight,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatVnd } from '../utils/format';
import { Order } from '../types';

export const CartPage: React.FC = () => {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { settings, refreshStore } = useStore();

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState('');
  const [promoError, setPromoError] = useState('');

  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    shippingAddress: '',
    paymentMethod: 'Thanh toán khi nhận hàng (COD)',
    needInvoice: false,
    companyName: '',
    taxCode: '',
    note: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const freeShipThreshold = settings?.freeShippingThreshold || 300000;
  const baseShippingFee =
    subtotal >= freeShipThreshold || subtotal === 0 ? 0 : settings?.defaultShippingFee || 25000;

  // Compute promo discount
  const activePromo = (settings?.promoCodes || []).find(
    (c) => c.active && c.code.toUpperCase() === appliedPromoCode.toUpperCase()
  );

  let discount = 0;
  let shippingFee = baseShippingFee;
  if (activePromo && subtotal >= activePromo.minOrder) {
    if (activePromo.type === 'percent') {
      discount = Math.round((subtotal * activePromo.value) / 100);
    } else if (activePromo.type === 'fixed') {
      discount = Math.min(subtotal, activePromo.value);
    } else if (activePromo.type === 'shipping') {
      shippingFee = Math.max(0, shippingFee - activePromo.value);
    }
  }
  const grandTotal = Math.max(0, subtotal - discount + shippingFee);

  const handleApplyPromo = (codeToTry?: string) => {
    const code = (codeToTry ?? promoInput).trim().toUpperCase();
    setPromoError('');
    if (!code) {
      setAppliedPromoCode('');
      return;
    }
    const found = (settings?.promoCodes || []).find(
      (c) => c.active && c.code.toUpperCase() === code
    );
    if (!found) {
      setPromoError('Mã khuyến mãi không tồn tại hoặc đã hết hạn.');
      return;
    }
    if (subtotal < found.minOrder) {
      setPromoError(
        `Mã ${found.code} áp dụng cho đơn từ ${formatVnd(found.minOrder)} (hiện tại ${formatVnd(subtotal)}).`
      );
      return;
    }
    setPromoInput(found.code);
    setAppliedPromoCode(found.code);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (items.length === 0) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          promoCode: appliedPromoCode,
          items: items.map((i) => ({
            productId: i.productId,
            sku: i.sku,
            name: i.name,
            price: i.price,
            quantity: i.quantity,
            image: i.image,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Đặt hàng thất bại, vui lòng thử lại.');
      setPlacedOrder(data);
      clearCart();
      refreshStore();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ORDER SUCCESS SCREEN
  if (placedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 sm:p-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900">Đặt hàng thành công!</h1>
            <p className="text-sm text-gray-500">
              Cảm ơn <strong>{placedOrder.customerName}</strong> đã mua sắm tại{' '}
              {settings?.storeName || 'VPP Huyền Trang'}.
            </p>
            <div className="inline-block mt-2 px-4 py-1.5 rounded-full bg-brand-lightRed text-brand-red font-mono font-bold text-sm">
              Mã đơn hàng: {placedOrder.orderCode}
            </div>
          </div>

          {/* Customer Confirmation Info */}
          <div className="p-4 rounded-xl border bg-emerald-50 border-emerald-200 text-emerald-900 text-sm">
            <div className="font-bold">Đơn hàng đã được tiếp nhận!</div>
            <p className="text-xs mt-1 text-emerald-800">
              Nhân viên của {settings?.storeName || 'VPP Huyền Trang'} sẽ liên hệ qua số điện thoại{' '}
              <strong>{placedOrder.customerPhone}</strong> để xác nhận và giao hàng sớm nhất.
              Cần hỗ trợ gấp vui lòng gọi Hotline <strong>{settings?.hotline || '1900 6886'}</strong>.
            </p>
          </div>

          {/* Bank Transfer Details if customer chose Bank Transfer */}
          {placedOrder.paymentMethod.includes('Chuyển khoản') && settings?.bankInfo && (
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-900 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="font-bold text-xs uppercase text-blue-700">
                  Thông tin chuyển khoản thanh toán
                </div>
                <div className="font-bold">{settings.bankInfo.bankName}</div>
                <div>
                  Số tài khoản:{' '}
                  <strong className="font-mono">{settings.bankInfo.accountNumber}</strong>
                </div>
                <div>
                  Chủ tài khoản: <strong>{settings.bankInfo.accountHolder}</strong>
                </div>
                <div className="text-xs text-blue-700 pt-1">
                  Nội dung CK: <strong className="font-mono">{placedOrder.orderCode}</strong>
                </div>
              </div>
              {settings.bankInfo.qrImage && (
                <img
                  src={settings.bankInfo.qrImage}
                  alt="Mã QR chuyển khoản"
                  className="w-28 h-28 rounded-xl object-contain bg-white p-1.5 border border-blue-200 shrink-0"
                />
              )}
            </div>
          )}

          {/* Order Details Summary */}
          <div className="bg-gray-50 rounded-xl p-5 space-y-3 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-gray-200">
              <div>
                <div className="text-xs text-gray-500">Người nhận</div>
                <div className="font-bold text-gray-800">
                  {placedOrder.customerName} — {placedOrder.customerPhone}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Phương thức thanh toán</div>
                <div className="font-bold text-gray-800">{placedOrder.paymentMethod}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs text-gray-500">Địa chỉ giao hàng</div>
                <div className="font-medium text-gray-800">{placedOrder.shippingAddress}</div>
              </div>
            </div>

            <div className="space-y-2">
              {placedOrder.items.map((it, idx) => (
                <div key={idx} className="flex justify-between gap-4">
                  <span className="text-gray-700">
                    {it.name} <strong className="text-gray-900">x{it.quantity}</strong>
                  </span>
                  <span className="font-semibold text-gray-900 shrink-0">
                    {formatVnd(it.price * it.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-gray-200 space-y-1.5">
              <div className="flex justify-between text-gray-600">
                <span>Tạm tính</span>
                <span>{formatVnd(placedOrder.subtotal)}</span>
              </div>
              {placedOrder.discount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Giảm giá ({placedOrder.promoCode})</span>
                  <span>-{formatVnd(placedOrder.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <span>Phí vận chuyển</span>
                <span>{placedOrder.shippingFee === 0 ? 'Miễn phí' : formatVnd(placedOrder.shippingFee)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-brand-red pt-2 border-t border-gray-200">
                <span>Tổng thanh toán</span>
                <span>{formatVnd(placedOrder.total)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/san-pham"
              className="px-6 py-3 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-bold text-sm transition"
            >
              Tiếp tục mua sắm
            </Link>
            <Link
              to="/"
              className="px-6 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-sm transition"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <nav className="flex items-center gap-1.5 text-xs text-gray-500 mb-5">
        <Link to="/" className="hover:text-brand-red">
          Trang chủ
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-gray-800">Giỏ hàng & Đặt hàng</span>
      </nav>

      <h1 className="text-2xl font-extrabold text-gray-900 mb-6">
        Giỏ hàng & Thanh toán
      </h1>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <ShoppingBag className="w-8 h-8 text-gray-400" />
          </div>
          <h2 className="text-lg font-bold text-gray-800 mb-1">Giỏ hàng của bạn đang trống</h2>
          <p className="text-sm text-gray-500 mb-6">
            Hãy thêm sản phẩm vào giỏ hàng để tiến hành đặt hàng nhanh chóng.
          </p>
          <Link
            to="/san-pham"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-bold text-sm transition"
          >
            Khám phá sản phẩm ngay <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Cart Items + Promo Codes */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden">
              <div className="px-5 py-3.5 bg-gray-50 border-b border-gray-100 flex items-center justify-between text-xs font-bold text-gray-600 uppercase">
                <span>Sản phẩm ({items.length})</span>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-red-600 hover:underline font-semibold normal-case"
                >
                  Xóa tất cả
                </button>
              </div>
              <ul className="divide-y divide-gray-100">
                {items.map((item) => (
                  <li key={item.productId} className="p-4 sm:p-5 flex gap-4">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-20 rounded-xl object-cover bg-gray-50 border border-gray-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Link
                            to={`/san-pham/${item.slug}`}
                            className="font-bold text-sm text-gray-900 hover:text-brand-red line-clamp-2"
                          >
                            {item.name}
                          </Link>
                          <div className="text-xs text-gray-400 mt-0.5">
                            SKU: {item.sku} • Đơn vị: {item.unit}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId)}
                          className="p-1.5 text-gray-400 hover:text-red-600 shrink-0"
                          title="Xóa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-baseline gap-2">
                          <span className="font-extrabold text-brand-red text-sm">
                            {formatVnd(item.price)}
                          </span>
                          {item.originalPrice > item.price && (
                            <span className="text-xs text-gray-400 line-through">
                              {formatVnd(item.originalPrice)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="inline-flex items-center border border-gray-200 rounded-lg">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                              className="p-1.5 hover:bg-gray-100 text-gray-600"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 text-xs font-bold">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                              className="p-1.5 hover:bg-gray-100 text-gray-600"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="font-extrabold text-sm text-gray-900 min-w-[90px] text-right">
                            {formatVnd(item.price * item.quantity)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Promo Code Box */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm text-gray-900">
                <Tag className="w-4 h-4 text-brand-red" />
                Mã giảm giá / Khuyến mãi
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="Nhập mã khuyến mãi (VD: VPP10)..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm uppercase focus:outline-none focus:border-brand-red"
                />
                <button
                  type="button"
                  onClick={() => handleApplyPromo()}
                  className="px-5 py-2.5 rounded-xl bg-[#1B2A4A] hover:bg-brand-red text-white font-bold text-sm transition"
                >
                  Áp dụng
                </button>
              </div>
              {promoError && <p className="text-xs text-red-600 font-medium">{promoError}</p>}
              {appliedPromoCode && (
                <p className="text-xs text-emerald-700 font-semibold">
                  Đã áp dụng mã <strong>{appliedPromoCode}</strong> thành công!
                </p>
              )}

              {/* Quick clickable vouchers */}
              <div className="flex flex-wrap gap-2 pt-1">
                {(settings?.promoCodes || [])
                  .filter((c) => c.active)
                  .map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => handleApplyPromo(c.code)}
                      className={`px-3 py-1.5 rounded-lg border border-dashed text-xs font-semibold transition ${
                        appliedPromoCode === c.code
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                          : 'border-brand-red/40 bg-brand-lightRed/50 text-brand-red hover:bg-brand-lightRed'
                      }`}
                    >
                      <span className="font-mono font-bold">{c.code}</span> — {c.label}
                    </button>
                  ))}
              </div>
            </div>
          </div>

          {/* Right: Checkout Form + Order Summary */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handleCheckout}
              className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 sm:p-6 space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h2 className="text-lg font-extrabold text-gray-900">Thông tin đặt hàng</h2>
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {submitError}
                </div>
              )}

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Họ và tên người nhận <span className="text-brand-red">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    placeholder="Nguyễn Minh Anh"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-red"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Số điện thoại <span className="text-brand-red">*</span>
                    </label>
                    <input
                      required
                      type="tel"
                      value={form.customerPhone}
                      onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                      placeholder="0912 345 678"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-red"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={form.customerEmail}
                      onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                      placeholder="khachhang@email.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-red"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Địa chỉ giao hàng chi tiết <span className="text-brand-red">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={form.shippingAddress}
                    onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                    placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-red"
                  />
                </div>

                {/* Payment Method */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Phương thức thanh toán
                  </label>
                  <div className="space-y-2">
                    {[
                      'Thanh toán khi nhận hàng (COD)',
                      'Chuyển khoản ngân hàng',
                    ].map((method) => (
                      <label
                        key={method}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer text-sm transition ${
                          form.paymentMethod === method
                            ? 'border-brand-red bg-brand-lightRed/40 font-semibold text-gray-900'
                            : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={form.paymentMethod === method}
                          onChange={() => setForm({ ...form, paymentMethod: method })}
                          className="accent-brand-red"
                        />
                        {method.includes('COD') ? (
                          <Truck className="w-4 h-4 text-brand-red" />
                        ) : (
                          <CreditCard className="w-4 h-4 text-brand-red" />
                        )}
                        <span>{method}</span>
                      </label>
                    ))}
                  </div>

                  {form.paymentMethod.includes('Chuyển khoản') && settings?.bankInfo && (
                    <div className="mt-2 p-3.5 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-900 flex items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="font-bold text-sm">{settings.bankInfo.bankName}</div>
                        <div>
                          STK: <strong className="font-mono text-sm">{settings.bankInfo.accountNumber}</strong>
                        </div>
                        <div>Chủ TK: <strong>{settings.bankInfo.accountHolder}</strong></div>
                      </div>
                      {settings.bankInfo.qrImage && (
                        <img
                          src={settings.bankInfo.qrImage}
                          alt="Mã QR chuyển khoản"
                          className="w-24 h-24 rounded-lg object-contain bg-white p-1 border border-blue-200 shrink-0"
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* VAT Invoice Toggle */}
                <div className="pt-1">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.needInvoice}
                      onChange={(e) => setForm({ ...form, needInvoice: e.target.checked })}
                      className="rounded accent-brand-red"
                    />
                    <Building2 className="w-3.5 h-3.5 text-brand-red" />
                    Xuất hóa đơn đỏ VAT cho công ty / tổ chức
                  </label>
                  {form.needInvoice && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-2.5">
                      <input
                        type="text"
                        value={form.companyName}
                        onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                        placeholder="Tên công ty / đơn vị"
                        className="px-3 py-2 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-brand-red"
                      />
                      <input
                        type="text"
                        value={form.taxCode}
                        onChange={(e) => setForm({ ...form, taxCode: e.target.value })}
                        placeholder="Mã số thuế"
                        className="px-3 py-2 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-brand-red"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Ghi chú đơn hàng
                  </label>
                  <textarea
                    rows={2}
                    value={form.note}
                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                    placeholder="Ví dụ: Giao giờ hành chính, chọn bút mực xanh..."
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-red"
                  />
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="pt-4 border-t border-gray-100 space-y-2 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Tạm tính</span>
                  <span className="font-semibold text-gray-900">{formatVnd(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Giảm giá ({appliedPromoCode})</span>
                    <span className="font-semibold">-{formatVnd(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Phí vận chuyển</span>
                  <span className="font-semibold text-gray-900">
                    {shippingFee === 0 ? (
                      <span className="text-emerald-600">Miễn phí</span>
                    ) : (
                      formatVnd(shippingFee)
                    )}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-3 border-t border-gray-100">
                  <span className="font-bold text-gray-900">Tổng thanh toán</span>
                  <span className="text-2xl font-extrabold text-brand-red">
                    {formatVnd(grandTotal)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-extrabold text-sm shadow-lg transition disabled:opacity-50"
              >
                {submitting ? 'Đang xử lý đơn hàng...' : 'HOÀN TẤT ĐẶT HÀNG'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
