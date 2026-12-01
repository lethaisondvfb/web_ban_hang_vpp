import React from 'react';
import { Link } from 'react-router-dom';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatVnd } from '../utils/format';

export const CartDrawer: React.FC = () => {
  const {
    items,
    totalItems,
    subtotal,
    drawerOpen,
    toastMessage,
    setDrawerOpen,
    updateQuantity,
    removeItem,
  } = useCart();
  const { settings } = useStore();
  const freeShipThreshold = settings?.freeShippingThreshold || 300000;
  const remainingForFreeShip = Math.max(0, freeShipThreshold - subtotal);

  return (
    <>
      {/* Floating Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#1B2A4A] text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-sm font-medium border border-white/10">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="ml-2 text-xs font-bold text-amber-300 hover:underline shrink-0"
          >
            Xem giỏ
          </button>
        </div>
      )}

      {/* Drawer Backdrop */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10">
            {/* Header */}
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-brand-red" />
                <h3 className="font-bold text-gray-900">
                  Giỏ hàng của bạn <span className="text-brand-red">({totalItems})</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Ship Progress */}
            {items.length > 0 && (
              <div className="px-5 py-2.5 bg-brand-lightRed/60 border-b border-red-100 text-xs">
                {remainingForFreeShip > 0 ? (
                  <p className="text-gray-700">
                    Mua thêm{' '}
                    <strong className="text-brand-red">{formatVnd(remainingForFreeShip)}</strong> để
                    được <strong className="text-emerald-700">Miễn phí vận chuyển</strong>!
                  </p>
                ) : (
                  <p className="text-emerald-700 font-semibold">
                    Chúc mừng! Đơn hàng của bạn đã đủ điều kiện Miễn phí giao hàng toàn quốc.
                  </p>
                )}
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-5">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                    <ShoppingBag className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="font-semibold text-gray-800 mb-1">Giỏ hàng đang trống</p>
                  <p className="text-sm text-gray-500 mb-5">
                    Khám phá hàng trăm sản phẩm văn phòng phẩm chính hãng giá tốt.
                  </p>
                  <Link
                    to="/san-pham"
                    onClick={() => setDrawerOpen(false)}
                    className="px-5 py-2.5 rounded-lg bg-brand-red text-white text-sm font-semibold hover:bg-brand-darkRed transition"
                  >
                    Tiếp tục mua sắm
                  </Link>
                </div>
              ) : (
                <ul className="space-y-4">
                  {items.map((item) => (
                    <li
                      key={item.productId}
                      className="flex gap-3.5 pb-4 border-b border-gray-100 last:border-0"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-18 h-18 w-[72px] h-[72px] rounded-lg object-cover bg-gray-50 border border-gray-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/san-pham/${item.slug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="text-sm font-semibold text-gray-800 hover:text-brand-red line-clamp-2"
                        >
                          {item.name}
                        </Link>
                        <div className="text-xs text-gray-400 mt-0.5">{item.sku}</div>
                        <div className="flex items-center justify-between mt-2">
                          <div className="font-bold text-brand-red text-sm">
                            {formatVnd(item.price)}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="inline-flex items-center border border-gray-200 rounded-lg">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                                className="p-1 hover:bg-gray-100 text-gray-600"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                                className="p-1 hover:bg-gray-100 text-gray-600"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.productId)}
                              className="p-1.5 text-gray-400 hover:text-red-600"
                              title="Xóa sản phẩm"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer Actions */}
            {items.length > 0 && (
              <div className="p-5 border-t border-gray-100 bg-gray-50 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Tạm tính:</span>
                  <span className="text-lg font-extrabold text-brand-red">
                    {formatVnd(subtotal)}
                  </span>
                </div>
                <Link
                  to="/gio-hang"
                  onClick={() => setDrawerOpen(false)}
                  className="w-full py-3 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition"
                >
                  Tiến hành đặt hàng
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
