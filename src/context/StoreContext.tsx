import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Banner, Category, Product, StoreSettings } from '../types';

interface StoreContextValue {
  settings: StoreSettings | null;
  banners: Banner[];
  categories: Category[];
  products: Product[];
  loading: boolean;
  error: string | null;
  refreshStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue>({
  settings: null,
  banners: [],
  categories: [],
  products: [],
  loading: true,
  error: null,
  refreshStore: async () => {},
});

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshStore = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/store');
      if (!res.ok) throw new Error('Không thể tải dữ liệu cửa hàng');
      const data = await res.json();
      setSettings(data.settings);
      setBanners(data.banners || []);
      setCategories(data.categories || []);
      setProducts(data.products || []);
      if (data.settings?.storeName) {
        document.title = `${data.settings.storeName} Online - Văn Phòng Phẩm Chính Hãng`;
      }
    } catch (err: any) {
      setError(err.message || 'Lỗi kết nối máy chủ');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  return (
    <StoreContext.Provider
      value={{ settings, banners, categories, products, loading, error, refreshStore }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => useContext(StoreContext);
