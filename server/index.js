import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { initialStoreData } from './seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');
const UPLOAD_DIR = path.join(ROOT_DIR, 'public', 'uploads');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function readDb() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialStoreData, null, 2), 'utf-8');
    return structuredClone(initialStoreData);
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialStoreData, null, 2), 'utf-8');
    return structuredClone(initialStoreData);
  }
}

function writeDb(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function formatViDateTime(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function generateOrderCode() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `DH${ymd}-${rand}`;
}

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

async function pushToGoogleSheets(webhookUrl, payload) {
  if (!webhookUrl || !webhookUrl.trim()) {
    return {
      synced: false,
      message: 'Chưa cấu hình Google Sheets Web App URL trong trang Admin',
    };
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(webhookUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timeout);
    const text = await res.text();
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      // Apps Script occasionally returns HTML if permissions aren't set to Anyone
    }
    if (res.ok && (!parsed || parsed.ok !== false)) {
      return {
        synced: true,
        message: parsed?.message || 'Đã đồng bộ thành công lên Google Sheets',
      };
    }
    return {
      synced: false,
      message: parsed?.error || `Google Sheets phản hồi lỗi HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      synced: false,
      message: `Không thể kết nối Google Sheets: ${err.message}`,
    };
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg') || '.jpg';
    cb(null, `img-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/health', (_req, res) => res.json({ ok: true }));

// Public storefront bootstrap
app.get('/api/store', (_req, res) => {
  const db = readDb();
  const { adminPassword, googleSheetsWebhookUrl, ...publicSettings } = db.settings;
  res.json({
    settings: {
      ...publicSettings,
      hasGoogleSheetsWebhook: Boolean(googleSheetsWebhookUrl?.trim()),
    },
    banners: db.banners.filter((b) => b.active !== false),
    categories: [...db.categories].sort((a, b) => (a.order || 0) - (b.order || 0)),
    products: db.products.filter((p) => p.active !== false),
  });
});

// Single product by slug or id
app.get('/api/products/:slugOrId', (req, res) => {
  const db = readDb();
  const key = req.params.slugOrId;
  const product = db.products.find((p) => p.slug === key || p.id === key);
  if (!product) return res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
  res.json(product);
});

// Place Order & Push to Google Sheets
app.post('/api/orders', async (req, res) => {
  const db = readDb();
  const body = req.body || {};

  if (!body.customerName || !body.customerPhone || !body.shippingAddress) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ giao hàng.' });
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return res.status(400).json({ error: 'Giỏ hàng đang trống.' });
  }

  // Recompute subtotal securely from catalog if product exists
  let subtotal = 0;
  const verifiedItems = body.items.map((item) => {
    const catalogProd = db.products.find((p) => p.id === item.productId || p.sku === item.sku);
    const price = catalogProd ? Number(catalogProd.price) : Number(item.price || 0);
    const quantity = Math.max(1, Number(item.quantity || 1));
    subtotal += price * quantity;
    if (catalogProd) {
      catalogProd.stock = Math.max(0, Number(catalogProd.stock || 0) - quantity);
      catalogProd.sold = Number(catalogProd.sold || 0) + quantity;
    }
    return {
      productId: catalogProd?.id || item.productId || '',
      sku: catalogProd?.sku || item.sku || '',
      name: catalogProd?.name || item.name || 'Sản phẩm',
      price,
      quantity,
      image: catalogProd?.image || item.image || '',
    };
  });

  // Promo code verification
  let discount = 0;
  let shippingFee = subtotal >= Number(db.settings.freeShippingThreshold || 300000)
    ? 0
    : Number(db.settings.defaultShippingFee || 25000);
  let appliedPromo = '';

  if (body.promoCode) {
    const codeStr = String(body.promoCode).trim().toUpperCase();
    const promo = (db.settings.promoCodes || []).find(
      (c) => c.active && c.code.toUpperCase() === codeStr
    );
    if (promo && subtotal >= Number(promo.minOrder || 0)) {
      appliedPromo = promo.code;
      if (promo.type === 'percent') {
        discount = Math.round((subtotal * Number(promo.value)) / 100);
      } else if (promo.type === 'fixed') {
        discount = Math.min(subtotal, Number(promo.value));
      } else if (promo.type === 'shipping') {
        shippingFee = Math.max(0, shippingFee - Number(promo.value));
      }
    }
  }

  const total = Math.max(0, subtotal - discount + shippingFee);
  const newOrder = {
    id: `ord-${Date.now()}`,
    orderCode: generateOrderCode(),
    createdAt: formatViDateTime(),
    customerName: String(body.customerName).trim(),
    customerPhone: String(body.customerPhone).trim(),
    customerEmail: String(body.customerEmail || '').trim(),
    shippingAddress: String(body.shippingAddress).trim(),
    items: verifiedItems,
    subtotal,
    discount,
    promoCode: appliedPromo,
    shippingFee,
    total,
    paymentMethod: body.paymentMethod || 'Thanh toán khi nhận hàng (COD)',
    needInvoice: Boolean(body.needInvoice),
    companyName: String(body.companyName || '').trim(),
    taxCode: String(body.taxCode || '').trim(),
    note: String(body.note || '').trim(),
    status: 'Chờ xác nhận',
    sheetSynced: false,
    sheetSyncMessage: '',
  };

  // Push to Google Sheets
  const syncResult = await pushToGoogleSheets(db.settings.googleSheetsWebhookUrl, {
    type: 'order',
    ...newOrder,
  });
  newOrder.sheetSynced = syncResult.synced;
  newOrder.sheetSyncMessage = syncResult.message;

  db.orders.unshift(newOrder);
  writeDb(db);

  res.status(201).json(newOrder);
});

// Contact Form Submission
app.post('/api/contact', async (req, res) => {
  const db = readDb();
  const body = req.body || {};
  if (!body.name || !body.phone || !body.message) {
    return res.status(400).json({ error: 'Vui lòng nhập họ tên, số điện thoại và nội dung liên hệ.' });
  }

  const entry = {
    id: `CT-${Date.now().toString().slice(-6)}`,
    createdAt: formatViDateTime(),
    name: String(body.name).trim(),
    phone: String(body.phone).trim(),
    email: String(body.email || '').trim(),
    subject: String(body.subject || 'Tư vấn sản phẩm').trim(),
    message: String(body.message).trim(),
    status: 'Mới',
    sheetSynced: false,
  };

  if (db.settings.googleSheetsWebhookUrl) {
    const syncRes = await pushToGoogleSheets(db.settings.googleSheetsWebhookUrl, {
      type: 'contact',
      ...entry,
    });
    entry.sheetSynced = syncRes.synced;
  }

  db.contacts.unshift(entry);
  writeDb(db);
  res.status(201).json(entry);
});

// ================= ADMIN API =================

function requireAdmin(req, res, next) {
  const db = readDb();
  const token = req.headers['x-admin-token'];
  const expected = db.settings.adminPassword || 'admin123';
  if (token !== expected) {
    return res.status(401).json({ error: 'Phiên đăng nhập quản trị không hợp lệ.' });
  }
  next();
}

app.post('/api/admin/login', (req, res) => {
  const db = readDb();
  const { username, password } = req.body || {};
  const expectedPass = db.settings.adminPassword || 'admin123';
  if ((username === 'admin' || !username) && password === expectedPass) {
    return res.json({ ok: true, token: expectedPass });
  }
  res.status(401).json({ error: 'Sai tài khoản hoặc mật khẩu quản trị.' });
});

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const db = readDb();
  res.json(db);
});

// Upload image
app.post('/api/admin/upload', requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Chưa chọn file ảnh' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

// Products CRUD
app.post('/api/admin/products', requireAdmin, (req, res) => {
  const db = readDb();
  const b = req.body || {};
  if (!b.name || !b.categorySlug) {
    return res.status(400).json({ error: 'Tên sản phẩm và danh mục là bắt buộc.' });
  }
  const newProd = {
    id: `prd-${Date.now()}`,
    sku: b.sku?.trim() || `HM-${Date.now().toString().slice(-5)}`,
    name: b.name.trim(),
    slug: `${slugify(b.name)}-${Date.now().toString().slice(-4)}`,
    categorySlug: b.categorySlug,
    brandLine: b.brandLine || 'Pro-Line',
    price: Number(b.price || 0),
    originalPrice: Number(b.originalPrice || b.price || 0),
    unit: b.unit || 'Cái',
    stock: Number(b.stock ?? 50),
    sold: Number(b.sold ?? 0),
    rating: Number(b.rating ?? 0),
    featured: Boolean(b.featured),
    bestSeller: Boolean(b.bestSeller),
    isFlashSale: Boolean(b.isFlashSale),
    active: b.active !== false,
    image: b.image || '/images/prod-office-set.jpg',
    shortDesc: b.shortDesc || '',
    description: b.description || '',
    specs: b.specs && typeof b.specs === 'object' ? b.specs : { 'Thương hiệu': db.settings.storeName },
  };
  db.products.unshift(newProd);
  writeDb(db);
  res.status(201).json(newProd);
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
  const existing = db.products[idx];
  const b = req.body || {};
  db.products[idx] = {
    ...existing,
    ...b,
    id: existing.id,
    price: b.price !== undefined ? Number(b.price) : existing.price,
    originalPrice: b.originalPrice !== undefined ? Number(b.originalPrice) : existing.originalPrice,
    stock: b.stock !== undefined ? Number(b.stock) : existing.stock,
  };
  writeDb(db);
  res.json(db.products[idx]);
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = readDb();
  db.products = db.products.filter((p) => p.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// Categories CRUD
app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const db = readDb();
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: 'Tên danh mục là bắt buộc' });
  const slug = b.slug ? slugify(b.slug) : slugify(b.name);
  const cat = {
    id: `cat-${Date.now()}`,
    slug,
    name: b.name.trim(),
    line: b.line || 'Pro-Line',
    description: b.description || '',
    icon: b.icon || 'Package',
    image: b.image || '/images/prod-office-set.jpg',
    order: Number(b.order || db.categories.length + 1),
  };
  db.categories.push(cat);
  writeDb(db);
  res.status(201).json(cat);
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const idx = db.categories.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy danh mục' });
  db.categories[idx] = { ...db.categories[idx], ...req.body, id: db.categories[idx].id };
  writeDb(db);
  res.json(db.categories[idx]);
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const db = readDb();
  db.categories = db.categories.filter((c) => c.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// Orders update & manual resync to Google Sheets
app.put('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  const db = readDb();
  const idx = db.orders.findIndex((o) => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy đơn hàng' });
  const order = { ...db.orders[idx], status: req.body.status || db.orders[idx].status };
  if (db.settings.googleSheetsWebhookUrl) {
    const syncResult = await pushToGoogleSheets(db.settings.googleSheetsWebhookUrl, {
      type: 'order_status',
      ...order,
    });
    order.sheetSynced = syncResult.synced;
    order.sheetSyncMessage = syncResult.message;
  }
  db.orders[idx] = order;
  writeDb(db);
  res.json(order);
});

app.post('/api/admin/orders/:id/sync-sheet', requireAdmin, async (req, res) => {
  const db = readDb();
  const idx = db.orders.findIndex((o) => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy đơn hàng' });
  const order = db.orders[idx];
  const syncResult = await pushToGoogleSheets(db.settings.googleSheetsWebhookUrl, {
    type: 'order',
    ...order,
  });
  order.sheetSynced = syncResult.synced;
  order.sheetSyncMessage = syncResult.message;
  writeDb(db);
  res.json(order);
});

// Contacts status update
app.put('/api/admin/contacts/:id', requireAdmin, async (req, res) => {
  const db = readDb();
  const idx = db.contacts.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy liên hệ' });
  db.contacts[idx].status = req.body.status || 'Đã xử lý';
  if (db.settings.googleSheetsWebhookUrl) {
    const syncRes = await pushToGoogleSheets(db.settings.googleSheetsWebhookUrl, {
      type: 'contact_status',
      id: db.contacts[idx].id,
      status: db.contacts[idx].status,
    });
    db.contacts[idx].sheetSynced = syncRes.synced;
  }
  writeDb(db);
  res.json(db.contacts[idx]);
});

// Settings & Banners update
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const db = readDb();
  db.settings = { ...db.settings, ...req.body };
  writeDb(db);
  res.json(db.settings);
});

app.put('/api/admin/banners', requireAdmin, (req, res) => {
  const db = readDb();
  if (!Array.isArray(req.body)) return res.status(400).json({ error: 'Dữ liệu banner không hợp lệ' });
  db.banners = req.body;
  writeDb(db);
  res.json(db.banners);
});

// Test Google Sheets Webhook Connection
app.post('/api/admin/google-sheets/test', requireAdmin, async (req, res) => {
  const db = readDb();
  const url = req.body?.webhookUrl ?? db.settings.googleSheetsWebhookUrl;
  const samplePayload = {
    type: 'order',
    orderCode: `TEST-${Date.now().toString().slice(-5)}`,
    createdAt: formatViDateTime(),
    customerName: 'Khách hàng kiểm thử (Test)',
    customerPhone: '0900000000',
    customerEmail: 'test@vpphuyentrang.vn',
    shippingAddress: '25 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội',
    items: [
      {
        sku: 'HM-GI-80A4',
        name: 'Giấy In Photo A4 Delus 80gsm (Đơn kiểm thử kết nối)',
        price: 79000,
        quantity: 1,
      },
    ],
    subtotal: 79000,
    discount: 0,
    shippingFee: 25000,
    total: 104000,
    paymentMethod: 'COD (Test)',
    needInvoice: false,
    note: 'Kiểm tra kết nối từ Trang Quản trị Admin',
    status: 'Kiểm thử',
  };
  const result = await pushToGoogleSheets(url, samplePayload);
  res.json(result);
});

// Get Apps Script source code for easy copy inside Admin
app.get('/api/admin/google-sheets/script', requireAdmin, (_req, res) => {
  const scriptPath = path.join(ROOT_DIR, 'google-apps-script', 'Code.gs');
  const code = fs.existsSync(scriptPath) ? fs.readFileSync(scriptPath, 'utf-8') : '';
  res.json({ code });
});

// Serve production build if exists
const DIST_DIR = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(
    express.static(DIST_DIR, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        }
      },
    })
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`[API] VPP Huyen Trang server running on http://localhost:${PORT}`);
});
