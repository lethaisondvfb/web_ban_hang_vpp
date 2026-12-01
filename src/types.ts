export interface BranchInfo {
  region: string;
  name: string;
  address: string;
  phone: string;
}

export interface PromoCode {
  code: string;
  type: 'percent' | 'fixed' | 'shipping';
  value: number;
  minOrder: number;
  label: string;
  active: boolean;
}

export interface B2BSection {
  badge: string;
  title: string;
  description: string;
  ctaText: string;
}

export interface StoreSettings {
  storeName: string;
  logoText?: string;
  logoSubtitle?: string;
  tagline: string;
  announcementText: string;
  navHighlightText?: string;
  hotline: string;
  hotlineSub: string;
  email: string;
  workingHours: string;
  headquarters: string;
  businessLicense: string;
  freeShippingThreshold: number;
  defaultShippingFee: number;
  bankInfo: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
    qrImage?: string;
  };
  branches: BranchInfo[];
  b2bSection?: B2BSection;
  googleSheetsWebhookUrl?: string;
  hasGoogleSheetsWebhook?: boolean;
  adminPassword?: string;
  promoCodes: PromoCode[];
}

export interface Banner {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  image: string;
  active: boolean;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  line: string;
  description: string;
  icon: string;
  image: string;
  order: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  categorySlug: string;
  brandLine: string;
  price: number;
  originalPrice: number;
  unit: string;
  stock: number;
  sold: number;
  rating: number;
  featured: boolean;
  bestSeller: boolean;
  isFlashSale: boolean;
  active: boolean;
  image: string;
  shortDesc: string;
  description: string;
  specs: Record<string, string>;
}

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  slug: string;
  price: number;
  originalPrice: number;
  unit: string;
  image: string;
  quantity: number;
  stock: number;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

export interface Order {
  id: string;
  orderCode: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  shippingFee: number;
  total: number;
  paymentMethod: string;
  needInvoice: boolean;
  companyName?: string;
  taxCode?: string;
  note?: string;
  status: string;
  sheetSynced: boolean;
  sheetSyncMessage?: string;
}

export interface ContactEntry {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  sheetSynced?: boolean;
}
