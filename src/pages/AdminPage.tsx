import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingBag,
  MessageSquare,
  Settings,
  FileSpreadsheet,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Upload,
  Copy,
  Check,
  ExternalLink,
  Search,
  Lock,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { Banner, Category, ContactEntry, Order, Product, StoreSettings } from '../types';
import { formatVnd } from '../utils/format';
import { useStore } from '../context/StoreContext';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'contacts'
  | 'settings'
  | 'sheets';

interface AdminDb {
  settings: StoreSettings;
  banners: Banner[];
  categories: Category[];
  products: Product[];
  orders: Order[];
  contacts: ContactEntry[];
}

const ORDER_STATUSES = ['Chờ xác nhận', 'Đang xử lý', 'Đang giao', 'Hoàn thành', 'Đã hủy'];

const PRESET_IMAGES = [
  { label: 'Vở viết', url: '/images/prod-notebook.jpg' },
  { label: 'Sổ da & Bút ký', url: '/images/prod-leather-journal.jpg' },
  { label: 'Bút gel & Bút máy', url: '/images/prod-pens.jpg' },
  { label: 'Giấy in A4', url: '/images/prod-paper-a4.jpg' },
  { label: 'Bộ đồ dùng VP', url: '/images/prod-office-set.jpg' },
  { label: 'Bìa còng & Khay', url: '/images/prod-file-cabinet.jpg' },
  { label: 'Họa phẩm màu vẽ', url: '/images/prod-art-colors.jpg' },
  { label: 'Bút dạ quang', url: '/images/prod-highlighters.jpg' },
];

export const AdminPage: React.FC = () => {
  const { refreshStore } = useStore();
  const [token, setToken] = useState<string>(() => sessionStorage.getItem('vpp_admin_token') || '');
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState<AdminTab>('overview');
  const [db, setDb] = useState<AdminDb | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Product modal state
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<Partial<Product> | null>(null);
  const [prodSearch, setProdSearch] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);

  // Category modal state
  const [catForm, setCatForm] = useState<Partial<Category> | null>(null);

  // Order detail modal
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);

  // Settings & Banners edit buffers
  const [settingsForm, setSettingsForm] = useState<StoreSettings | null>(null);
  const [bannersForm, setBannersForm] = useState<Banner[]>([]);

  // Google Sheets helper state
  const [sheetUrlInput, setSheetUrlInput] = useState('');
  const [appsScriptCode, setAppsScriptCode] = useState('');
  const [copiedScript, setCopiedScript] = useState(false);
  const [testingSheet, setTestingSheet] = useState(false);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const apiFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
          ...(options.headers || {}),
        },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        sessionStorage.removeItem('vpp_admin_token');
        setToken('');
        throw new Error('Phiên đăng nhập hết hạn');
      }
      if (!res.ok) throw new Error(data.error || 'Có lỗi xảy ra');
      return data;
    },
    [token]
  );

  const loadAdminData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data: AdminDb = await apiFetch('/api/admin/overview');
      setDb(data);
      setSettingsForm(data.settings);
      setBannersForm(data.banners || []);
      setSheetUrlInput(data.settings.googleSheetsWebhookUrl || '');
      const scriptRes = await apiFetch('/api/admin/google-sheets/script');
      setAppsScriptCode(scriptRes.code || '');
    } catch (err: any) {
      showNotice('err', err.message);
    } finally {
      setLoading(false);
    }
  }, [token, apiFetch]);

  useEffect(() => {
    if (token) loadAdminData();
  }, [token, loadAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Đăng nhập thất bại');
      sessionStorage.setItem('vpp_admin_token', data.token);
      setToken(data.token);
    } catch (err: any) {
      setLoginError(err.message);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('vpp_admin_token');
    setToken('');
    setDb(null);
  };

  // Image upload handler
  const handleImageUpload = async (file: File, onUrl: (url: string) => void) => {
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'x-admin-token': token },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload ảnh thất bại');
      onUrl(data.url);
      showNotice('ok', 'Tải ảnh lên thành công!');
    } catch (err: any) {
      showNotice('err', err.message);
    } finally {
      setUploadingImg(false);
    }
  };

  // Save Product
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProd) return;
    try {
      if (editingProd.id) {
        await apiFetch(`/api/admin/products/${editingProd.id}`, {
          method: 'PUT',
          body: JSON.stringify(editingProd),
        });
        showNotice('ok', 'Đã cập nhật sản phẩm!');
      } else {
        await apiFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(editingProd),
        });
        showNotice('ok', 'Đã thêm sản phẩm mới!');
      }
      setProdModalOpen(false);
      setEditingProd(null);
      await loadAdminData();
      await refreshStore();
    } catch (err: any) {
      showNotice('err', err.message);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Bạn chắc chắn muốn xóa sản phẩm "${name}"?`)) return;
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      showNotice('ok', 'Đã xóa sản phẩm');
      await loadAdminData();
      await refreshStore();
    } catch (err: any) {
      showNotice('err', err.message);
    }
  };

  // Save Category
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm) return;
    try {
      if (catForm.id) {
        await apiFetch(`/api/admin/categories/${catForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(catForm),
        });
        showNotice('ok', 'Đã cập nhật danh mục!');
      } else {
        await apiFetch('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify(catForm),
        });
        showNotice('ok', 'Đã thêm danh mục mới!');
      }
      setCatForm(null);
      await loadAdminData();
      await refreshStore();
    } catch (err: any) {
      showNotice('err', err.message);
    }
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    if (!confirm(`Xóa danh mục "${name}"?`)) return;
    try {
      await apiFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
      showNotice('ok', 'Đã xóa danh mục');
      await loadAdminData();
      await refreshStore();
    } catch (err: any) {
      showNotice('err', err.message);
    }
  };

  // Order Status & Resync
  const handleOrderStatus = async (orderId: string, status: string) => {
    try {
      const updated: Order = await apiFetch(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      if (updated.sheetSynced) {
        showNotice('ok', `Đã cập nhật trạng thái "${status}" và ghi đè lên Google Sheets!`);
      } else {
        showNotice(
          'ok',
          `Đã cập nhật trạng thái "${status}" trên Admin (${updated.sheetSyncMessage || 'chưa đồng bộ Sheet'}).`
        );
      }
      await loadAdminData();
    } catch (err: any) {
      showNotice('err', err.message);
    }
  };

  const handleResyncOrder = async (orderId: string) => {
    setSyncingOrderId(orderId);
    try {
      const updated: Order = await apiFetch(`/api/admin/orders/${orderId}/sync-sheet`, {
        method: 'POST',
      });
      if (updated.sheetSynced) {
        showNotice('ok', `Đã đẩy đơn ${updated.orderCode} lên Google Sheets thành công!`);
      } else {
        showNotice('err', updated.sheetSyncMessage || 'Đồng bộ thất bại');
      }
      await loadAdminData();
    } catch (err: any) {
      showNotice('err', err.message);
    } finally {
      setSyncingOrderId(null);
    }
  };

  // Save Settings & Banners
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    try {
      const { googleSheetsWebhookUrl: _keepSheetUrl, ...restSettings } = settingsForm;
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(restSettings),
      });
      await apiFetch('/api/admin/banners', {
        method: 'PUT',
        body: JSON.stringify(bannersForm),
      });
      if (settingsForm.adminPassword && settingsForm.adminPassword !== token) {
        sessionStorage.setItem('vpp_admin_token', settingsForm.adminPassword);
        setToken(settingsForm.adminPassword);
      }
      showNotice('ok', 'Đã lưu toàn bộ thông tin cửa hàng & banner!');
      await loadAdminData();
      await refreshStore();
    } catch (err: any) {
      showNotice('err', err.message);
    }
  };

  // Save & Test Google Sheets URL
  const handleSaveSheetUrl = async () => {
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ googleSheetsWebhookUrl: sheetUrlInput.trim() }),
      });
      showNotice('ok', 'Đã lưu Google Sheets Web App URL!');
      await loadAdminData();
      await refreshStore();
    } catch (err: any) {
      showNotice('err', err.message);
    }
  };

  const handleTestSheet = async () => {
    setTestingSheet(true);
    try {
      const trimmedUrl = sheetUrlInput.trim();
      const res = await apiFetch('/api/admin/google-sheets/test', {
        method: 'POST',
        body: JSON.stringify({ webhookUrl: trimmedUrl }),
      });
      if (res.synced) {
        await apiFetch('/api/admin/settings', {
          method: 'PUT',
          body: JSON.stringify({ googleSheetsWebhookUrl: trimmedUrl }),
        });
        await loadAdminData();
        await refreshStore();
        showNotice('ok', `Kết nối thành công & đã tự động lưu URL! ${res.message}`);
      } else {
        showNotice('err', res.message || 'Không thể kết nối Google Sheets');
      }
    } catch (err: any) {
      showNotice('err', err.message);
    } finally {
      setTestingSheet(false);
    }
  };

  // LOGIN SCREEN
  if (!token) {
    return (
      <div className="min-h-screen bg-[#151D2B] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-brand-red text-white flex items-center justify-center font-extrabold text-xl mx-auto">
              HM
            </div>
            <h1 className="text-xl font-extrabold text-gray-900">Trang Quản Trị Admin</h1>
            <p className="text-xs text-gray-500">
              Quản lý sản phẩm, thông tin cửa hàng, đơn hàng & Google Sheets
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Tài khoản</label>
              <input
                type="text"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-red"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Mật khẩu</label>
              <input
                type="password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-brand-red"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              <Lock className="w-4 h-4" /> Đăng nhập hệ thống
            </button>
          </form>

          <div className="text-center">
            <Link to="/" className="text-xs font-semibold text-brand-red hover:underline">
              ← Quay về trang chủ bán hàng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalRevenue = (db?.orders || [])
    .filter((o) => o.status !== 'Đã hủy')
    .reduce((sum, o) => sum + Number(o.total || 0), 0);
  const newOrdersCount = (db?.orders || []).filter((o) => o.status === 'Chờ xác nhận').length;
  const lowStockProducts = (db?.products || []).filter((p) => p.stock < 30);

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'products', label: 'Sản phẩm', icon: Package, badge: db?.products.length },
    { id: 'categories', label: 'Danh mục', icon: FolderTree, badge: db?.categories.length },
    { id: 'orders', label: 'Đơn hàng', icon: ShoppingBag, badge: newOrdersCount || undefined },
    {
      id: 'contacts',
      label: 'Liên hệ / B2B',
      icon: MessageSquare,
      badge: (db?.contacts || []).filter((c) => c.status === 'Mới').length || undefined,
    },
    { id: 'settings', label: 'Thông tin & Banner', icon: Settings },
    { id: 'sheets', label: 'Google Sheets', icon: FileSpreadsheet },
  ];

  const filteredAdminProducts = (db?.products || []).filter(
    (p) =>
      !prodSearch.trim() ||
      p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
      p.sku.toLowerCase().includes(prodSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F3F5F9] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#151D2B] text-white flex flex-col shrink-0">
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-brand-red flex items-center justify-center font-extrabold">
              {db?.settings.logoText || 'HM'}
            </div>
            <div className="leading-tight">
              <div className="font-bold text-sm">{db?.settings.storeName || 'VPP Admin'}</div>
              <div className="text-[11px] text-gray-400">Quản trị hệ thống</div>
            </div>
          </div>
        </div>

        <nav className="p-3 flex-1 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                  tab === item.id
                    ? 'bg-brand-red text-white shadow'
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                      tab === item.id ? 'bg-white/20 text-white' : 'bg-white/10 text-amber-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1.5">
          <Link
            to="/"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-300 hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="w-4 h-4" /> Xem trang bán hàng
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-300 hover:bg-red-500/20"
          >
            <LogOut className="w-4 h-4" /> Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-7 overflow-x-hidden">
        {/* Floating Notice */}
        {notice && (
          <div
            className={`mb-5 p-3.5 rounded-xl border text-sm font-semibold flex items-center gap-2 shadow-sm ${
              notice.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {notice.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
            {notice.text}
          </div>
        )}

        {loading && !db ? (
          <div className="p-12 text-center text-gray-500">Đang tải dữ liệu quản trị...</div>
        ) : (
          db && (
            <>
              {/* TAB 1: OVERVIEW */}
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-2xl font-extrabold text-gray-900">Tổng quan cửa hàng</h1>
                      <p className="text-sm text-gray-500">
                        Theo dõi doanh thu, đơn hàng và trạng thái kết nối Google Sheets
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={loadAdminData}
                      className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold hover:bg-gray-50 inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Làm mới
                    </button>
                  </div>

                  {/* KPI Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
                      <div className="text-xs font-semibold text-gray-500">Tổng doanh thu</div>
                      <div className="text-2xl font-extrabold text-brand-red mt-1">
                        {formatVnd(totalRevenue)}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        Từ {db.orders.length} đơn hàng
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
                      <div className="text-xs font-semibold text-gray-500">Đơn chờ xác nhận</div>
                      <div className="text-2xl font-extrabold text-amber-600 mt-1">
                        {newOrdersCount}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">Cần xử lý sớm</div>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
                      <div className="text-xs font-semibold text-gray-500">Sản phẩm đang bán</div>
                      <div className="text-2xl font-extrabold text-gray-900 mt-1">
                        {db.products.length}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        Thuộc {db.categories.length} danh mục
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-card">
                      <div className="text-xs font-semibold text-gray-500">Google Sheets Sync</div>
                      <div className="mt-1.5 flex items-center gap-2">
                        {db.settings.googleSheetsWebhookUrl ? (
                          <span className="inline-flex items-center gap-1 text-sm font-bold text-emerald-600">
                            <CheckCircle2 className="w-4 h-4" /> Đã cấu hình URL
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600">
                            <XCircle className="w-4 h-4" /> Chưa gắn URL
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('sheets')}
                        className="text-xs font-semibold text-brand-red hover:underline mt-1"
                      >
                        Cấu hình Google Sheets →
                      </button>
                    </div>
                  </div>

                  {/* Recent Orders & Low Stock */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    <div className="xl:col-span-8 bg-white rounded-2xl border border-gray-100 shadow-card p-5">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="font-bold text-gray-900">Đơn hàng gần đây</h2>
                        <button
                          type="button"
                          onClick={() => setTab('orders')}
                          className="text-xs font-bold text-brand-red hover:underline"
                        >
                          Xem tất cả →
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        {db.orders.length === 0 ? (
                          <div className="py-10 text-center text-sm text-gray-500">
                            Chưa có đơn hàng nào. Đơn đặt từ khách hàng sẽ hiển thị tại đây.
                          </div>
                        ) : (
                          <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-500 uppercase bg-gray-50">
                              <tr>
                                <th className="px-3 py-2.5">Mã đơn</th>
                                <th className="px-3 py-2.5">Khách hàng</th>
                                <th className="px-3 py-2.5">Tổng tiền</th>
                                <th className="px-3 py-2.5">Google Sheet</th>
                                <th className="px-3 py-2.5">Trạng thái</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {db.orders.slice(0, 6).map((o) => (
                                <tr key={o.id} className="hover:bg-gray-50">
                                  <td className="px-3 py-3 font-mono text-xs font-bold text-brand-red">
                                    {o.orderCode}
                                  </td>
                                  <td className="px-3 py-3">
                                    <div className="font-semibold text-gray-800">{o.customerName}</div>
                                    <div className="text-xs text-gray-400">{o.customerPhone}</div>
                                  </td>
                                  <td className="px-3 py-3 font-bold text-gray-900">
                                    {formatVnd(o.total)}
                                  </td>
                                  <td className="px-3 py-3">
                                    {o.sheetSynced ? (
                                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                                        Đã đồng bộ
                                      </span>
                                    ) : (
                                      <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                                        Chưa đẩy
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-3 text-xs font-semibold text-gray-700">
                                    {o.status}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>

                    <div className="xl:col-span-4 bg-white rounded-2xl border border-gray-100 shadow-card p-5">
                      <h2 className="font-bold text-gray-900 mb-3">
                        Cảnh báo tồn kho thấp ({lowStockProducts.length})
                      </h2>
                      {lowStockProducts.length === 0 ? (
                        <p className="text-sm text-gray-500">
                          Tất cả sản phẩm đều còn đủ hàng tồn kho (≥ 30 sản phẩm).
                        </p>
                      ) : (
                        <ul className="space-y-2.5">
                          {lowStockProducts.map((p) => (
                            <li
                              key={p.id}
                              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-50/70 text-xs"
                            >
                              <span className="font-semibold text-gray-800 truncate">{p.name}</span>
                              <span className="font-bold text-red-600 shrink-0">
                                Còn {p.stock}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PRODUCTS CRUD */}
              {tab === 'products' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-extrabold text-gray-900">Quản lý sản phẩm</h1>
                      <p className="text-sm text-gray-500">
                        Thêm mới, chỉnh giá, cập nhật tồn kho và ảnh sản phẩm trực tiếp
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProd({
                          sku: `HM-${Date.now().toString().slice(-4)}`,
                          name: '',
                          categorySlug: db.categories[0]?.slug || 'vo-viet',
                          brandLine: 'Pro-Line',
                          price: 50000,
                          originalPrice: 65000,
                          unit: 'Cái',
                          stock: 100,
                          featured: false,
                          bestSeller: false,
                          isFlashSale: false,
                          active: true,
                          image: '/images/prod-office-set.jpg',
                          shortDesc: '',
                          description: '',
                        });
                        setProdModalOpen(true);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-bold text-sm inline-flex items-center gap-2 shadow self-start"
                    >
                      <Plus className="w-4 h-4" /> Thêm sản phẩm mới
                    </button>
                  </div>

                  <div className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden">
                    <div className="p-4 border-b border-gray-100">
                      <div className="relative max-w-sm">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={prodSearch}
                          onChange={(e) => setProdSearch(e.target.value)}
                          placeholder="Tìm theo tên hoặc mã SKU..."
                          className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-brand-red"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gray-500 uppercase bg-gray-50">
                          <tr>
                            <th className="px-4 py-3">Sản phẩm</th>
                            <th className="px-4 py-3">Danh mục</th>
                            <th className="px-4 py-3">Giá bán</th>
                            <th className="px-4 py-3">Tồn kho</th>
                            <th className="px-4 py-3">Nhãn</th>
                            <th className="px-4 py-3 text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {filteredAdminProducts.map((p) => {
                            const cat = db.categories.find((c) => c.slug === p.categorySlug);
                            return (
                              <tr key={p.id} className="hover:bg-gray-50">
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-3">
                                    <img
                                      src={p.image}
                                      alt={p.name}
                                      className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0"
                                    />
                                    <div className="min-w-0 max-w-xs">
                                      <div className="font-bold text-gray-900 truncate">
                                        {p.name}
                                      </div>
                                      <div className="text-xs text-gray-400 font-mono">
                                        {p.sku} • {p.unit}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-xs text-gray-600">
                                  {cat?.name || p.categorySlug}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="font-bold text-brand-red">
                                    {formatVnd(p.price)}
                                  </div>
                                  {p.originalPrice > p.price && (
                                    <div className="text-xs text-gray-400 line-through">
                                      {formatVnd(p.originalPrice)}
                                    </div>
                                  )}
                                </td>
                                <td className="px-4 py-3 font-semibold text-gray-800">{p.stock}</td>
                                <td className="px-4 py-3 space-x-1">
                                  {p.isFlashSale && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                                      HOT
                                    </span>
                                  )}
                                  {p.active === false && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-200 text-gray-600">
                                      Đang ẩn
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingProd({ ...p });
                                      setProdModalOpen(true);
                                    }}
                                    className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"
                                    title="Chỉnh sửa"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(p.id, p.name)}
                                    className="p-2 rounded-lg text-red-600 hover:bg-red-50 ml-1"
                                    title="Xóa"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: CATEGORIES CRUD */}
              {tab === 'categories' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-2xl font-extrabold text-gray-900">Quản lý danh mục</h1>
                      <p className="text-sm text-gray-500">
                        Cập nhật nhóm ngành hàng hiển thị trên Menu & Trang chủ
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCatForm({
                          name: '',
                          slug: '',
                          line: 'Pro-Line',
                          description: '',
                          icon: 'Package',
                          image: '/images/prod-office-set.jpg',
                          order: db.categories.length + 1,
                        })
                      }
                      className="px-4 py-2.5 rounded-xl bg-brand-red text-white font-bold text-sm inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" /> Thêm danh mục
                    </button>
                  </div>

                  {catForm && (
                    <form
                      onSubmit={handleSaveCategory}
                      className="bg-white rounded-2xl border border-red-200 shadow-card p-5 space-y-4"
                    >
                      <div className="font-bold text-gray-900">
                        {catForm.id ? 'Chỉnh sửa danh mục' : 'Tạo danh mục mới'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          required
                          placeholder="Tên danh mục *"
                          value={catForm.name || ''}
                          onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                          className="px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                        <input
                          placeholder="Đường dẫn slug (tự tạo nếu để trống)"
                          value={catForm.slug || ''}
                          onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
                          className="px-3.5 py-2 rounded-xl border border-gray-200 text-sm font-mono"
                        />
                        <input
                          placeholder="Dòng sản phẩm (VD: Pro-Line, Schooline)"
                          value={catForm.line || ''}
                          onChange={(e) => setCatForm({ ...catForm, line: e.target.value })}
                          className="px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                        <input
                          type="number"
                          placeholder="Thứ tự hiển thị"
                          value={catForm.order || 1}
                          onChange={(e) =>
                            setCatForm({ ...catForm, order: Number(e.target.value) })
                          }
                          className="px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <input
                        placeholder="Mô tả ngắn hiển thị trên trang sản phẩm"
                        value={catForm.description || ''}
                        onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                      />
                      <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-700">Ảnh danh mục</span>
                          <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-gray-300 text-xs font-semibold cursor-pointer hover:bg-gray-100">
                            <Upload className="w-3.5 h-3.5" />
                            {uploadingImg ? 'Đang tải...' : 'Tải ảnh từ máy'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(file, (url) =>
                                    setCatForm((prev) => (prev ? { ...prev, image: url } : prev))
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                        <div className="flex items-center gap-3">
                          <img
                            src={catForm.image || '/images/prod-office-set.jpg'}
                            alt="Preview danh mục"
                            className="w-12 h-12 rounded-lg object-cover border bg-white shrink-0"
                          />
                          <input
                            value={catForm.image || ''}
                            onChange={(e) => setCatForm({ ...catForm, image: e.target.value })}
                            placeholder="/images/prod-notebook.jpg hoặc https://..."
                            className="flex-1 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-mono"
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {PRESET_IMAGES.map((img) => (
                            <button
                              key={img.url}
                              type="button"
                              onClick={() => setCatForm({ ...catForm, image: img.url })}
                              className="px-2 py-0.5 rounded bg-white border border-gray-200 text-[11px] hover:border-brand-red"
                            >
                              {img.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="px-5 py-2 rounded-xl bg-brand-red text-white text-sm font-bold"
                        >
                          Lưu danh mục
                        </button>
                        <button
                          type="button"
                          onClick={() => setCatForm(null)}
                          className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-sm font-semibold"
                        >
                          Hủy
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {db.categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="bg-white rounded-2xl border border-gray-100 shadow-card p-4 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <img
                            src={cat.image}
                            alt={cat.name}
                            className="w-14 h-14 rounded-xl object-cover bg-gray-100 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-gray-900 truncate">{cat.name}</div>
                            <div className="text-xs text-gray-400">
                              slug: {cat.slug} • {cat.line}
                            </div>
                            <div className="text-xs text-gray-500 truncate mt-0.5">
                              {cat.description}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setCatForm({ ...cat })}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat.id, cat.name)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: ORDERS & GOOGLE SHEETS SYNC */}
              {tab === 'orders' && (
                <div className="space-y-5">
                  <div>
                    <h1 className="text-2xl font-extrabold text-gray-900">Quản lý đơn hàng</h1>
                    <p className="text-sm text-gray-500">
                      Cập nhật trạng thái giao hàng và đồng bộ đơn lên Google Sheets
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden">
                    {db.orders.length === 0 ? (
                      <div className="p-12 text-center text-sm text-gray-500">
                        Chưa có đơn hàng nào được đặt.
                      </div>
                    ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gray-500 uppercase bg-gray-50">
                          <tr>
                            <th className="px-4 py-3">Mã đơn / Ngày</th>
                            <th className="px-4 py-3">Khách hàng</th>
                            <th className="px-4 py-3">Sản phẩm</th>
                            <th className="px-4 py-3">Tổng tiền</th>
                            <th className="px-4 py-3">Trạng thái</th>
                            <th className="px-4 py-3">Google Sheet</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {db.orders.map((o) => (
                            <tr key={o.id} className="hover:bg-gray-50">
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => setViewingOrder(o)}
                                  className="font-mono font-bold text-brand-red hover:underline text-xs"
                                >
                                  {o.orderCode}
                                </button>
                                <div className="text-[11px] text-gray-400">{o.createdAt}</div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="font-bold text-gray-800">{o.customerName}</div>
                                <div className="text-xs text-gray-500">{o.customerPhone}</div>
                              </td>
                              <td className="px-4 py-3 text-xs text-gray-600">
                                {o.items.length} mặt hàng (
                                {o.items.reduce((s, i) => s + i.quantity, 0)} SP)
                                <button
                                  type="button"
                                  onClick={() => setViewingOrder(o)}
                                  className="block text-blue-600 hover:underline mt-0.5"
                                >
                                  Xem chi tiết
                                </button>
                              </td>
                              <td className="px-4 py-3 font-extrabold text-gray-900">
                                {formatVnd(o.total)}
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  value={o.status}
                                  onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                                  className="text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white"
                                >
                                  {ORDER_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  {o.sheetSynced ? (
                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Đã đẩy
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={syncingOrderId === o.id}
                                      onClick={() => handleResyncOrder(o.id)}
                                      className="inline-flex items-center gap-1 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 rounded-lg disabled:opacity-50"
                                    >
                                      <FileSpreadsheet className="w-3.5 h-3.5" />
                                      {syncingOrderId === o.id ? 'Đang đẩy...' : 'Đẩy Sheet'}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: CONTACTS */}
              {tab === 'contacts' && (
                <div className="space-y-5">
                  <h1 className="text-2xl font-extrabold text-gray-900">
                    Yêu cầu liên hệ & Báo giá B2B ({db.contacts.length})
                  </h1>
                  <div className="space-y-3">
                    {db.contacts.length === 0 ? (
                      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-12 text-center text-sm text-gray-500">
                        Chưa có yêu cầu liên hệ hoặc tư vấn nào.
                      </div>
                    ) : (
                    db.contacts.map((c) => (
                      <div
                        key={c.id}
                        className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center flex-wrap gap-2">
                            <span className="font-bold text-gray-900">{c.name}</span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-brand-lightRed text-brand-red font-semibold">
                              {c.subject}
                            </span>
                            <span className="text-xs text-gray-400">{c.createdAt}</span>
                          </div>
                          <div className="text-xs text-gray-600">
                            ĐT: <strong>{c.phone}</strong> {c.email && `• Email: ${c.email}`}
                          </div>
                          <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-xl mt-2">
                            {c.message}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/contacts/${c.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({
                                status: c.status === 'Đã xử lý' ? 'Mới' : 'Đã xử lý',
                              }),
                            });
                            loadAdminData();
                          }}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                            c.status === 'Đã xử lý'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                          }`}
                        >
                          {c.status === 'Đã xử lý' ? '✓ Đã xử lý' : 'Đánh dấu đã xử lý'}
                        </button>
                      </div>
                    ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 6: STORE INFO & BANNERS */}
              {tab === 'settings' && settingsForm && (
                <form onSubmit={handleSaveSettings} className="space-y-6 max-w-4xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-2xl font-extrabold text-gray-900">
                        Cập nhật thông tin cửa hàng & Banner
                      </h1>
                      <p className="text-sm text-gray-500">
                        Mọi thay đổi sẽ hiển thị ngay lập tức trên Trang chủ, Header, Footer & Liên hệ
                      </p>
                    </div>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-bold text-sm shadow"
                    >
                      Lưu tất cả thay đổi
                    </button>
                  </div>

                  {/* Card 1: Brand & Header/Footer Texts */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 space-y-4">
                    <h2 className="font-bold text-gray-900 border-b border-gray-100 pb-2">
                      1. Thương hiệu, Logo & Nội dung Đầu/Chân trang
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Tên cửa hàng / Thương hiệu
                        </label>
                        <input
                          value={settingsForm.storeName}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, storeName: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1">
                            Chữ Logo
                          </label>
                          <input
                            maxLength={4}
                            value={settingsForm.logoText || ''}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                logoText: e.target.value.toUpperCase(),
                              })
                            }
                            placeholder="HT"
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm font-extrabold uppercase text-center"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block text-xs font-bold text-gray-700 mb-1">
                            Chữ nhỏ dưới Logo
                          </label>
                          <input
                            value={settingsForm.logoSubtitle || ''}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, logoSubtitle: e.target.value })
                            }
                            placeholder="VĂN PHÒNG PHẨM TRỰC TUYẾN"
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                          />
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Mô tả thương hiệu (hiển thị dưới Chân trang Footer)
                        </label>
                        <input
                          value={settingsForm.tagline || ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, tagline: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Thanh thông báo trên cùng (Top Bar)
                        </label>
                        <input
                          value={settingsForm.announcementText}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, announcementText: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Dòng cam kết góc phải thanh Menu đỏ
                        </label>
                        <input
                          value={settingsForm.navHighlightText || ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, navHighlightText: e.target.value })
                          }
                          placeholder="Hàng chính hãng 100% — Hỗ trợ VAT"
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Contact, Legal, Shipping & Admin Password */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 space-y-4">
                    <h2 className="font-bold text-gray-900 border-b border-gray-100 pb-2">
                      2. Liên hệ, Địa chỉ, Pháp lý, Vận chuyển & Bảo mật
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Hotline chính
                        </label>
                        <input
                          value={settingsForm.hotline}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, hotline: e.target.value })
                          }
                          placeholder="VD: 0912 345 678"
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Số điện thoại phụ (tùy chọn)
                        </label>
                        <input
                          value={settingsForm.hotlineSub || ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, hotlineSub: e.target.value })
                          }
                          placeholder="Để trống nếu không dùng"
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">Email</label>
                        <input
                          value={settingsForm.email}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, email: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Giờ làm việc
                        </label>
                        <input
                          value={settingsForm.workingHours}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, workingHours: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Địa chỉ trụ sở chính
                        </label>
                        <input
                          value={settingsForm.headquarters}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, headquarters: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Mã số thuế / Thông tin pháp lý (hiển thị đáy chân trang)
                        </label>
                        <input
                          value={settingsForm.businessLicense || ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, businessLicense: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Mức đơn miễn phí ship (VNĐ)
                        </label>
                        <input
                          type="number"
                          value={settingsForm.freeShippingThreshold}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              freeShippingThreshold: Number(e.target.value),
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Phí vận chuyển mặc định (VNĐ)
                        </label>
                        <input
                          type="number"
                          value={settingsForm.defaultShippingFee}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              defaultShippingFee: Number(e.target.value),
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Mật khẩu đăng nhập Admin
                        </label>
                        <input
                          type="text"
                          value={settingsForm.adminPassword || ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, adminPassword: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Bank Transfer Info Editor */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 space-y-4">
                    <h2 className="font-bold text-gray-900 border-b border-gray-100 pb-2">
                      3. Thông tin chuyển khoản ngân hàng & Mã QR
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Tên ngân hàng & Chi nhánh
                        </label>
                        <input
                          value={settingsForm.bankInfo?.bankName || ''}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              bankInfo: {
                                ...settingsForm.bankInfo,
                                bankName: e.target.value,
                              },
                            })
                          }
                          placeholder="VD: Vietcombank - CN Sở Giao Dịch"
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Số tài khoản
                        </label>
                        <input
                          value={settingsForm.bankInfo?.accountNumber || ''}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              bankInfo: {
                                ...settingsForm.bankInfo,
                                accountNumber: e.target.value,
                              },
                            })
                          }
                          placeholder="0011004567890"
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">
                          Tên chủ tài khoản
                        </label>
                        <input
                          value={settingsForm.bankInfo?.accountHolder || ''}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              bankInfo: {
                                ...settingsForm.bankInfo,
                                accountHolder: e.target.value,
                              },
                            })
                          }
                          placeholder="NGUYEN VAN A / CONG TY TNHH..."
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm uppercase"
                        />
                      </div>
                      <div className="sm:col-span-2 p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-gray-700">
                            Ảnh mã QR chuyển khoản (tùy chọn)
                          </label>
                          <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-gray-300 text-xs font-semibold cursor-pointer hover:bg-gray-100">
                            <Upload className="w-3.5 h-3.5" />
                            {uploadingImg ? 'Đang tải...' : 'Tải ảnh QR từ máy'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleImageUpload(file, (url) =>
                                    setSettingsForm((prev) =>
                                      prev
                                        ? {
                                            ...prev,
                                            bankInfo: { ...prev.bankInfo, qrImage: url },
                                          }
                                        : prev
                                    )
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                        <div className="flex items-center gap-3">
                          {settingsForm.bankInfo?.qrImage && (
                            <img
                              src={settingsForm.bankInfo.qrImage}
                              alt="QR chuyển khoản"
                              className="w-20 h-20 rounded-lg object-contain border bg-white p-1 shrink-0"
                            />
                          )}
                          <input
                            value={settingsForm.bankInfo?.qrImage || ''}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                bankInfo: {
                                  ...settingsForm.bankInfo,
                                  qrImage: e.target.value,
                                },
                              })
                            }
                            placeholder="Dán link ảnh QR hoặc bấm nút Tải ảnh QR từ máy..."
                            className="flex-1 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card 4: Branches Editor */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2 border-b border-gray-100 pb-2">
                      <h2 className="font-bold text-gray-900">
                        4. Hệ thống chi nhánh / Cửa hàng ({(settingsForm.branches || []).length})
                      </h2>
                      <div className="flex items-center gap-2">
                        {(settingsForm.branches || []).length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSettingsForm({ ...settingsForm, branches: [] })}
                            className="px-3 py-1.5 rounded-lg bg-gray-100 text-red-600 hover:bg-red-50 text-xs font-bold inline-flex items-center gap-1 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Xóa tất cả
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setSettingsForm({
                              ...settingsForm,
                              branches: [
                                ...(settingsForm.branches || []),
                                { region: 'Chi nhánh mới', name: '', address: '', phone: '' },
                              ],
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-brand-lightRed text-brand-red hover:bg-brand-red hover:text-white text-xs font-bold inline-flex items-center gap-1 transition"
                        >
                          <Plus className="w-3.5 h-3.5" /> Thêm chi nhánh
                        </button>
                      </div>
                    </div>
                    {(settingsForm.branches || []).length === 0 ? (
                      <p className="text-xs text-gray-500">
                        Không có chi nhánh nào (mục Hệ thống chi nhánh sẽ tự động ẩn trên trang bán
                        sau khi bạn bấm <strong>Lưu tất cả thay đổi</strong>).
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {(settingsForm.branches || []).map((br, idx) => (
                          <div
                            key={idx}
                            className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-brand-red uppercase">
                                Chi nhánh #{idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setSettingsForm({
                                    ...settingsForm,
                                    branches: settingsForm.branches.filter((_, i) => i !== idx),
                                  })
                                }
                                className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Xóa
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <input
                                value={br.region}
                                onChange={(e) => {
                                  const next = [...settingsForm.branches];
                                  next[idx] = { ...br, region: e.target.value };
                                  setSettingsForm({ ...settingsForm, branches: next });
                                }}
                                placeholder="Khu vực (VD: Miền Bắc / Hưng Yên)"
                                className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                              />
                              <input
                                value={br.name}
                                onChange={(e) => {
                                  const next = [...settingsForm.branches];
                                  next[idx] = { ...br, name: e.target.value };
                                  setSettingsForm({ ...settingsForm, branches: next });
                                }}
                                placeholder="Tên chi nhánh / Showroom"
                                className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-semibold"
                              />
                              <input
                                value={br.address}
                                onChange={(e) => {
                                  const next = [...settingsForm.branches];
                                  next[idx] = { ...br, address: e.target.value };
                                  setSettingsForm({ ...settingsForm, branches: next });
                                }}
                                placeholder="Địa chỉ chi tiết"
                                className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                              />
                              <input
                                value={br.phone}
                                onChange={(e) => {
                                  const next = [...settingsForm.branches];
                                  next[idx] = { ...br, phone: e.target.value };
                                  setSettingsForm({ ...settingsForm, branches: next });
                                }}
                                placeholder="Số điện thoại chi nhánh"
                                className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Card 5: Promo Codes Editor */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                      <h2 className="font-bold text-gray-900">
                        5. Mã giảm giá / Voucher ({(settingsForm.promoCodes || []).length})
                      </h2>
                      <button
                        type="button"
                        onClick={() =>
                          setSettingsForm({
                            ...settingsForm,
                            promoCodes: [
                              ...(settingsForm.promoCodes || []),
                              {
                                code: `SALE${Date.now().toString().slice(-2)}`,
                                type: 'percent',
                                value: 10,
                                minOrder: 100000,
                                label: 'Giảm 10% đơn từ 100K',
                                active: true,
                              },
                            ],
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-brand-lightRed text-brand-red hover:bg-brand-red hover:text-white text-xs font-bold inline-flex items-center gap-1 transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Thêm mã giảm giá
                      </button>
                    </div>
                    <div className="space-y-3">
                      {(settingsForm.promoCodes || []).map((pc, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={pc.active}
                                onChange={(e) => {
                                  const next = [...settingsForm.promoCodes];
                                  next[idx] = { ...pc, active: e.target.checked };
                                  setSettingsForm({ ...settingsForm, promoCodes: next });
                                }}
                                className="accent-brand-red"
                              />
                              Đang bật mã <span className="font-mono text-brand-red">{pc.code}</span>
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setSettingsForm({
                                  ...settingsForm,
                                  promoCodes: settingsForm.promoCodes.filter((_, i) => i !== idx),
                                })
                              }
                              className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Xóa
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                            <input
                              value={pc.code}
                              onChange={(e) => {
                                const next = [...settingsForm.promoCodes];
                                next[idx] = { ...pc, code: e.target.value.toUpperCase() };
                                setSettingsForm({ ...settingsForm, promoCodes: next });
                              }}
                              placeholder="Mã CODE"
                              className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-mono font-bold uppercase"
                            />
                            <select
                              value={pc.type}
                              onChange={(e) => {
                                const next = [...settingsForm.promoCodes];
                                next[idx] = { ...pc, type: e.target.value as any };
                                setSettingsForm({ ...settingsForm, promoCodes: next });
                              }}
                              className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                            >
                              <option value="percent">Giảm theo %</option>
                              <option value="fixed">Giảm tiền VNĐ</option>
                              <option value="shipping">Giảm phí ship</option>
                            </select>
                            <input
                              type="number"
                              value={pc.value}
                              onChange={(e) => {
                                const next = [...settingsForm.promoCodes];
                                next[idx] = { ...pc, value: Number(e.target.value) };
                                setSettingsForm({ ...settingsForm, promoCodes: next });
                              }}
                              placeholder="Giá trị (% hoặc đ)"
                              className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                            />
                            <input
                              type="number"
                              value={pc.minOrder}
                              onChange={(e) => {
                                const next = [...settingsForm.promoCodes];
                                next[idx] = { ...pc, minOrder: Number(e.target.value) };
                                setSettingsForm({ ...settingsForm, promoCodes: next });
                              }}
                              placeholder="Đơn tối thiểu (đ)"
                              className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                            />
                            <input
                              value={pc.label}
                              onChange={(e) => {
                                const next = [...settingsForm.promoCodes];
                                next[idx] = { ...pc, label: e.target.value };
                                setSettingsForm({ ...settingsForm, promoCodes: next });
                              }}
                              placeholder="Mô tả hiển thị (VD: Giảm 10% đơn từ 150K)"
                              className="sm:col-span-4 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Card 6: Hero Banners Editor */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                      <h2 className="font-bold text-gray-900">
                        6. Banner Slider Trang chủ ({bannersForm.length})
                      </h2>
                      <button
                        type="button"
                        onClick={() =>
                          setBannersForm([
                            ...bannersForm,
                            {
                              id: `bn-${Date.now()}`,
                              badge: 'KHUYẾN MÃI MỚI',
                              title: 'Tiêu đề Banner mới',
                              subtitle: 'Mô tả ngắn chương trình ưu đãi',
                              ctaText: 'Mua ngay',
                              ctaLink: '/san-pham',
                              image: '/images/banner-office.jpg',
                              active: true,
                            },
                          ])
                        }
                        className="px-3 py-1.5 rounded-lg bg-brand-lightRed text-brand-red hover:bg-brand-red hover:text-white text-xs font-bold inline-flex items-center gap-1 transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Thêm banner mới
                      </button>
                    </div>
                    {bannersForm.map((bn, idx) => (
                      <div
                        key={bn.id}
                        className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <label className="inline-flex items-center gap-2 font-bold text-xs text-brand-red uppercase cursor-pointer">
                            <input
                              type="checkbox"
                              checked={bn.active !== false}
                              onChange={(e) => {
                                const next = [...bannersForm];
                                next[idx] = { ...bn, active: e.target.checked };
                                setBannersForm(next);
                              }}
                              className="accent-brand-red"
                            />
                            Banner #{idx + 1} (Hiển thị)
                          </label>
                          <div className="flex items-center gap-3">
                            <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-gray-300 text-xs font-semibold cursor-pointer hover:bg-gray-100">
                              <Upload className="w-3.5 h-3.5" />
                              {uploadingImg ? 'Đang tải...' : 'Tải ảnh nền'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    handleImageUpload(file, (url) =>
                                      setBannersForm((prev) =>
                                        prev.map((item, i) =>
                                          i === idx ? { ...item, image: url } : item
                                        )
                                      )
                                    );
                                  }
                                }}
                              />
                            </label>
                            {bannersForm.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setBannersForm(bannersForm.filter((_, i) => i !== idx))
                                }
                                className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Xóa
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            value={bn.badge}
                            onChange={(e) => {
                              const next = [...bannersForm];
                              next[idx] = { ...bn, badge: e.target.value };
                              setBannersForm(next);
                            }}
                            placeholder="Nhãn nổi bật"
                            className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                          />
                          <input
                            value={bn.title}
                            onChange={(e) => {
                              const next = [...bannersForm];
                              next[idx] = { ...bn, title: e.target.value };
                              setBannersForm(next);
                            }}
                            placeholder="Tiêu đề chính"
                            className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-semibold"
                          />
                          <input
                            value={bn.subtitle}
                            onChange={(e) => {
                              const next = [...bannersForm];
                              next[idx] = { ...bn, subtitle: e.target.value };
                              setBannersForm(next);
                            }}
                            placeholder="Mô tả phụ"
                            className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                          />
                          <input
                            value={bn.ctaText || ''}
                            onChange={(e) => {
                              const next = [...bannersForm];
                              next[idx] = { ...bn, ctaText: e.target.value };
                              setBannersForm(next);
                            }}
                            placeholder="Chữ trên nút bấm (VD: Mua ngay)"
                            className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm"
                          />
                          <input
                            value={bn.ctaLink}
                            onChange={(e) => {
                              const next = [...bannersForm];
                              next[idx] = { ...bn, ctaLink: e.target.value };
                              setBannersForm(next);
                            }}
                            placeholder="Đường dẫn khi bấm nút (VD: /san-pham)"
                            className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-mono"
                          />
                          <input
                            value={bn.image}
                            onChange={(e) => {
                              const next = [...bannersForm];
                              next[idx] = { ...bn, image: e.target.value };
                              setBannersForm(next);
                            }}
                            placeholder="URL ảnh nền banner"
                            className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-mono"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Card 7: Bottom B2B / CTA Section Editor */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 space-y-4">
                    <h2 className="font-bold text-gray-900 border-b border-gray-100 pb-2">
                      7. Khối giới thiệu & Báo giá doanh nghiệp (cuối Trang chủ)
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        value={settingsForm.b2bSection?.badge || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            b2bSection: {
                              badge: e.target.value,
                              title: settingsForm.b2bSection?.title || '',
                              description: settingsForm.b2bSection?.description || '',
                              ctaText: settingsForm.b2bSection?.ctaText || '',
                            },
                          })
                        }
                        placeholder="Nhãn nổi bật (VD: GIẢI PHÁP CUNG ỨNG DOANH NGHIỆP)"
                        className="px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                      />
                      <input
                        value={settingsForm.b2bSection?.ctaText || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            b2bSection: {
                              badge: settingsForm.b2bSection?.badge || '',
                              title: settingsForm.b2bSection?.title || '',
                              description: settingsForm.b2bSection?.description || '',
                              ctaText: e.target.value,
                            },
                          })
                        }
                        placeholder="Chữ nút bấm (VD: Gửi yêu cầu báo giá ngay)"
                        className="px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                      />
                      <input
                        value={settingsForm.b2bSection?.title || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            b2bSection: {
                              badge: settingsForm.b2bSection?.badge || '',
                              title: e.target.value,
                              description: settingsForm.b2bSection?.description || '',
                              ctaText: settingsForm.b2bSection?.ctaText || '',
                            },
                          })
                        }
                        placeholder="Tiêu đề chính khối B2B"
                        className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-gray-200 text-sm font-semibold"
                      />
                      <textarea
                        rows={3}
                        value={settingsForm.b2bSection?.description || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            b2bSection: {
                              badge: settingsForm.b2bSection?.badge || '',
                              title: settingsForm.b2bSection?.title || '',
                              description: e.target.value,
                              ctaText: settingsForm.b2bSection?.ctaText || '',
                            },
                          })
                        }
                        placeholder="Nội dung giới thiệu dịch vụ cung ứng, chiết khấu, hóa đơn VAT..."
                        className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                      />
                    </div>
                  </div>

                  {/* Sticky Bottom Save Button */}
                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      className="px-7 py-3 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-bold text-sm shadow-lg"
                    >
                      Lưu tất cả thay đổi
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 7: GOOGLE SHEETS INTEGRATION */}
              {tab === 'sheets' && (
                <div className="space-y-6 max-w-4xl">
                  <div>
                    <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2.5">
                      <FileSpreadsheet className="w-7 h-7 text-emerald-600" />
                      Kết nối Google Sheets tự động
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                      Mỗi khi khách đặt hàng hoặc gửi liên hệ, hệ thống sẽ tự động ghi thêm 1 dòng
                      mới vào Google Sheet của bạn.
                    </p>
                  </div>

                  {/* Webhook URL Input */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 space-y-4">
                    <label className="block text-sm font-bold text-gray-900">
                      Google Apps Script Web App URL
                    </label>
                    <input
                      type="url"
                      value={sheetUrlInput}
                      onChange={(e) => setSheetUrlInput(e.target.value)}
                      placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-mono focus:outline-none focus:border-emerald-600"
                    />
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleSaveSheetUrl}
                        className="px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-bold text-sm"
                      >
                        Lưu URL kết nối
                      </button>
                      <button
                        type="button"
                        disabled={testingSheet || !sheetUrlInput.trim()}
                        onClick={handleTestSheet}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm disabled:opacity-40"
                      >
                        {testingSheet ? 'Đang gửi đơn kiểm thử...' : 'Kiểm tra kết nối (Gửi đơn mẫu)'}
                      </button>
                    </div>
                  </div>

                  {/* Setup Steps */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 space-y-4">
                    <h2 className="font-bold text-gray-900">
                      Hướng dẫn kết nối Google Sheets trong 2 phút
                    </h2>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                      <li>
                        Mở <strong>Google Sheets</strong> và tạo 1 bảng tính mới (VD:{' '}
                        <em>QuanLyDonHang_VPP</em>).
                      </li>
                      <li>
                        Trên thanh menu chọn <strong>Tiện ích mở rộng (Extensions) → Apps Script</strong>.
                      </li>
                      <li>
                        Xóa đoạn code mặc định, dán đoạn mã bên dưới vào và nhấn <strong>Lưu (Ctrl+S)</strong>.
                      </li>
                      <li>
                        Nhấn nút <strong>Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment)</strong> → chọn loại <strong>Ứng dụng web (Web app)</strong>.
                      </li>
                      <li>
                        Mục <em>Thực thi dưới dạng</em> chọn <strong>Tôi (Me)</strong>; mục{' '}
                        <em>Ai có quyền truy cập</em> chọn <strong>Bất kỳ ai (Anyone)</strong> → nhấn <strong>Triển khai</strong> và cấp quyền.
                      </li>
                      <li>
                        Sao chép <strong>URL ứng dụng web</strong> (kết thúc bằng <code>/exec</code>), dán vào ô phía trên và bấm <strong>Lưu URL</strong> + <strong>Kiểm tra kết nối</strong>!
                      </li>
                    </ol>

                    <div className="pt-2">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-gray-500 uppercase">
                          Mã Google Apps Script (google-apps-script/Code.gs)
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(appsScriptCode);
                            setCopiedScript(true);
                            setTimeout(() => setCopiedScript(false), 2000);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-bold hover:bg-gray-700"
                        >
                          {copiedScript ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" /> Đã sao chép
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" /> Sao chép toàn bộ mã
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="bg-[#151D2B] text-gray-200 p-4 rounded-xl text-xs overflow-x-auto max-h-80 leading-relaxed">
                        {appsScriptCode}
                      </pre>
                    </div>
                  </div>
                </div>
              )}
            </>
          )
        )}
      </main>

      {/* PRODUCT ADD / EDIT MODAL */}
      {prodModalOpen && editingProd && db && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-extrabold text-gray-900">
                {editingProd.id ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
              </h3>
              <button
                type="button"
                onClick={() => setProdModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveProduct}
              className="p-6 space-y-4 max-h-[80vh] overflow-y-auto"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Tên sản phẩm *
                  </label>
                  <input
                    required
                    value={editingProd.name || ''}
                    onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Mã SKU</label>
                  <input
                    value={editingProd.sku || ''}
                    onChange={(e) => setEditingProd({ ...editingProd, sku: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Danh mục *</label>
                  <select
                    value={editingProd.categorySlug || ''}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, categorySlug: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white"
                  >
                    {db.categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Dòng sản phẩm</label>
                  <input
                    value={editingProd.brandLine || ''}
                    onChange={(e) => setEditingProd({ ...editingProd, brandLine: e.target.value })}
                    placeholder="Schooline / Pro-Line..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Đơn vị tính</label>
                  <input
                    value={editingProd.unit || ''}
                    onChange={(e) => setEditingProd({ ...editingProd, unit: e.target.value })}
                    placeholder="Quyển / Hộp / Ram..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Giá bán (VNĐ) *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={editingProd.price ?? 0}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, price: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm font-bold text-brand-red"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Giá gốc (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingProd.originalPrice ?? 0}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, originalPrice: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tồn kho</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProd.stock ?? 0}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, stock: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
              </div>

              {/* Image URL / Upload / Presets */}
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-brand-red" /> Hình ảnh sản phẩm
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-gray-300 text-xs font-semibold cursor-pointer hover:bg-gray-100">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingImg ? 'Đang tải...' : 'Tải ảnh từ máy'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleImageUpload(file, (url) =>
                            setEditingProd((prev) => (prev ? { ...prev, image: url } : prev))
                          );
                        }
                      }}
                    />
                  </label>
                </div>
                <div className="flex items-center gap-3">
                  <img
                    src={editingProd.image || '/images/prod-office-set.jpg'}
                    alt="Preview"
                    className="w-16 h-16 rounded-lg object-cover border bg-white shrink-0"
                  />
                  <input
                    value={editingProd.image || ''}
                    onChange={(e) => setEditingProd({ ...editingProd, image: e.target.value })}
                    placeholder="/images/prod-notebook.jpg hoặc https://..."
                    className="flex-1 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-mono"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_IMAGES.map((img) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setEditingProd({ ...editingProd, image: img.url })}
                      className="px-2 py-1 rounded bg-white border border-gray-200 text-[11px] hover:border-brand-red"
                    >
                      {img.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Mô tả ngắn</label>
                <input
                  value={editingProd.shortDesc || ''}
                  onChange={(e) => setEditingProd({ ...editingProd, shortDesc: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Mô tả chi tiết</label>
                <textarea
                  rows={3}
                  value={editingProd.description || ''}
                  onChange={(e) => setEditingProd({ ...editingProd, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                />
              </div>

              {/* Technical Specs Key-Value Editor */}
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-700">
                    Bảng thông số kỹ thuật (hiển thị ở trang chi tiết)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const current = editingProd.specs || {};
                      const newKey = `Thông số ${Object.keys(current).length + 1}`;
                      setEditingProd({
                        ...editingProd,
                        specs: { ...current, [newKey]: '' },
                      });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-gray-300 text-xs font-semibold hover:bg-gray-100 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm thông số
                  </button>
                </div>
                <div className="space-y-2">
                  {Object.entries(editingProd.specs || {}).map(([k, v], idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        value={k}
                        onChange={(e) => {
                          const entries = Object.entries(editingProd.specs || {});
                          entries[idx] = [e.target.value, v];
                          setEditingProd({
                            ...editingProd,
                            specs: Object.fromEntries(entries),
                          });
                        }}
                        placeholder="Tên thông số (VD: Xuất xứ)"
                        className="w-2/5 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold"
                      />
                      <input
                        value={v}
                        onChange={(e) => {
                          const entries = Object.entries(editingProd.specs || {});
                          entries[idx] = [k, e.target.value];
                          setEditingProd({
                            ...editingProd,
                            specs: Object.fromEntries(entries),
                          });
                        }}
                        placeholder="Giá trị (VD: Việt Nam)"
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const entries = Object.entries(editingProd.specs || {}).filter(
                            (_, i) => i !== idx
                          );
                          setEditingProd({
                            ...editingProd,
                            specs: Object.fromEntries(entries),
                          });
                        }}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                        title="Xóa thông số"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-xs font-semibold text-gray-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProd.featured)}
                    onChange={(e) => setEditingProd({ ...editingProd, featured: e.target.checked })}
                    className="accent-brand-red"
                  />
                  Sản phẩm nổi bật
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProd.isFlashSale)}
                    onChange={(e) =>
                      setEditingProd({ ...editingProd, isFlashSale: e.target.checked })
                    }
                    className="accent-brand-red"
                  />
                  Deal Hot / Flash Sale
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProd.active !== false}
                    onChange={(e) => setEditingProd({ ...editingProd, active: e.target.checked })}
                    className="accent-brand-red"
                  />
                  Hiển thị trên web
                </label>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setProdModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-gray-100 text-gray-700 font-semibold text-sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-brand-red hover:bg-brand-darkRed text-white font-bold text-sm"
                >
                  Lưu sản phẩm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ORDER DETAIL MODAL */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-extrabold text-gray-900">
                Chi tiết đơn hàng <span className="text-brand-red">{viewingOrder.orderCode}</span>
              </h3>
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                className="p-1.5 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 bg-gray-50 p-4 rounded-xl text-xs">
                <div>
                  <span className="text-gray-500">Khách hàng:</span>{' '}
                  <strong>{viewingOrder.customerName}</strong>
                </div>
                <div>
                  <span className="text-gray-500">SĐT:</span>{' '}
                  <strong>{viewingOrder.customerPhone}</strong>
                </div>
                <div className="col-span-2">
                  <span className="text-gray-500">Địa chỉ:</span>{' '}
                  <strong>{viewingOrder.shippingAddress}</strong>
                </div>
                <div>
                  <span className="text-gray-500">Thanh toán:</span>{' '}
                  <strong>{viewingOrder.paymentMethod}</strong>
                </div>
                <div>
                  <span className="text-gray-500">Hóa đơn VAT:</span>{' '}
                  <strong>
                    {viewingOrder.needInvoice
                      ? `${viewingOrder.companyName} (${viewingOrder.taxCode})`
                      : 'Không'}
                  </strong>
                </div>
                {viewingOrder.note && (
                  <div className="col-span-2">
                    <span className="text-gray-500">Ghi chú:</span> {viewingOrder.note}
                  </div>
                )}
              </div>

              <ul className="divide-y divide-gray-100">
                {viewingOrder.items.map((it, i) => (
                  <li key={i} className="py-2.5 flex justify-between gap-3">
                    <div>
                      <div className="font-semibold text-gray-800">{it.name}</div>
                      <div className="text-xs text-gray-400">
                        {it.sku} • {formatVnd(it.price)} x {it.quantity}
                      </div>
                    </div>
                    <div className="font-bold text-gray-900 shrink-0">
                      {formatVnd(it.price * it.quantity)}
                    </div>
                  </li>
                ))}
              </ul>

              <div className="pt-3 border-t border-gray-100 flex justify-between font-extrabold text-base text-brand-red">
                <span>Tổng cộng</span>
                <span>{formatVnd(viewingOrder.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
