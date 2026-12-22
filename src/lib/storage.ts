import {INITIAL_DATABASE} from './seedData';
import {
  cleanText,
  generateId,
  generateOrderId,
  isValidEmail,
  isValidIndonesianPhone,
  normalizeWaPhone,
  sanitizeCsvCell,
  sanitizeImageSrc,
  sanitizeUrl,
} from './utils';
import type {
  DashboardMetrics,
  DeliveryMethod,
  NexusDatabase,
  Order,
  OrderItem,
  OrderLog,
  OrderStatus,
  OrderWithDetails,
  PaymentStatus,
  Product,
  ProductCategory,
  ProductStatus,
  PublicProduct,
  StoreSettings,
} from '../types';

const DB_STORAGE_KEY = 'nexus_media_db_v1';
const CART_STORAGE_KEY = 'nexus_media_cart_v1';

export const REVENUE_ELIGIBLE_STATUSES: OrderStatus[] = [
  'PAID',
  'PROCESSING',
  'COMPLETED',
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {label: string; shortLabel: string; tone: 'neutral' | 'blue' | 'amber' | 'green' | 'red'}
> = {
  PENDING: {
    label: 'Menunggu Konfirmasi',
    shortLabel: 'Baru',
    tone: 'amber',
  },
  WAITING_PAYMENT: {
    label: 'Menunggu Pembayaran',
    shortLabel: 'Menunggu Bayar',
    tone: 'blue',
  },
  PAID: {
    label: 'Sudah Dibayar',
    shortLabel: 'Lunas',
    tone: 'green',
  },
  PROCESSING: {
    label: 'Sedang Diproses',
    shortLabel: 'Diproses',
    tone: 'blue',
  },
  COMPLETED: {
    label: 'Selesai & Terkirim',
    shortLabel: 'Selesai',
    tone: 'green',
  },
  CANCELLED: {
    label: 'Dibatalkan',
    shortLabel: 'Dibatalkan',
    tone: 'red',
  },
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  UNPAID: 'Belum Dibayar',
  PAID: 'Lunas',
  REFUNDED: 'Refund / Dibatalkan',
};

/**
 * Strict order transition matrix matching Stage 2 architecture.
 */
export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['WAITING_PAYMENT', 'CANCELLED'],
  WAITING_PAYMENT: ['PAID', 'CANCELLED'],
  PAID: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

function cloneInitialDatabase(): NexusDatabase {
  return JSON.parse(JSON.stringify(INITIAL_DATABASE)) as NexusDatabase;
}

export function loadDatabase(): NexusDatabase {
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const seeded = cloneInitialDatabase();
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<NexusDatabase>;
    if (
      !parsed ||
      !parsed.settings ||
      !Array.isArray(parsed.products) ||
      !Array.isArray(parsed.orders) ||
      !Array.isArray(parsed.orderItems) ||
      !Array.isArray(parsed.orderLogs)
    ) {
      const seeded = cloneInitialDatabase();
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed as NexusDatabase;
  } catch {
    return cloneInitialDatabase();
  }
}

export function persistDatabase(db: NexusDatabase): void {
  window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
}

export function resetDatabaseToSeed(): NexusDatabase {
  const seeded = cloneInitialDatabase();
  persistDatabase(seeded);
  saveCartIds([]);
  return seeded;
}

export function loadCartIds(): string[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((id): id is string => typeof id === 'string')));
  } catch {
    return [];
  }
}

export function saveCartIds(ids: string[]): void {
  const unique = Array.from(new Set(ids));
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(unique));
}

/**
 * Public storefront projection — strictly excludes privateFileRef and non-ACTIVE products.
 */
export function getPublicProducts(db: NexusDatabase): PublicProduct[] {
  return db.products
    .filter((product) => product.status === 'ACTIVE')
    .map(({privateFileRef: _hidden, ...publicFields}) => publicFields);
}

export function getBestSellingProductIds(db: NexusDatabase): string[] {
  const eligibleOrderIds = new Set(
    db.orders
      .filter((order) => REVENUE_ELIGIBLE_STATUSES.includes(order.orderStatus))
      .map((order) => order.orderId)
  );
  const counts = new Map<string, number>();
  for (const item of db.orderItems) {
    if (!eligibleOrderIds.has(item.orderId)) continue;
    counts.set(item.productId, (counts.get(item.productId) ?? 0) + item.quantity);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([productId]) => productId);
}

export function getOrderWithDetails(db: NexusDatabase, orderId: string): OrderWithDetails | null {
  const order = db.orders.find((o) => o.orderId === orderId);
  if (!order) return null;
  const items = db.orderItems.filter((item) => item.orderId === orderId);
  const logs = db.orderLogs
    .filter((log) => log.orderId === orderId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return {order, items, logs};
}

export function listAllOrdersWithDetails(db: NexusDatabase): OrderWithDetails[] {
  return db.orders
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((order) => ({
      order,
      items: db.orderItems.filter((item) => item.orderId === order.orderId),
      logs: db.orderLogs
        .filter((log) => log.orderId === order.orderId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    }));
}

export function computeDashboardMetrics(db: NexusDatabase): DashboardMetrics {
  const activeProductsCount = db.products.filter((p) => p.status === 'ACTIVE').length;
  const totalProductsCount = db.products.length;
  const totalOrdersCount = db.orders.length;

  const statusCounts: Record<OrderStatus, number> = {
    PENDING: 0,
    WAITING_PAYMENT: 0,
    PAID: 0,
    PROCESSING: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  };

  let totalRevenue = 0;
  let waitingPaymentCount = 0;
  let confirmedOrdersCount = 0;

  for (const order of db.orders) {
    statusCounts[order.orderStatus] += 1;
    if (order.orderStatus === 'PENDING' || order.orderStatus === 'WAITING_PAYMENT') {
      waitingPaymentCount += 1;
    }
    if (REVENUE_ELIGIBLE_STATUSES.includes(order.orderStatus)) {
      confirmedOrdersCount += 1;
      totalRevenue += order.total;
    }
  }

  return {
    activeProductsCount,
    totalProductsCount,
    totalOrdersCount,
    waitingPaymentCount,
    confirmedOrdersCount,
    totalRevenue,
    statusCounts,
    recentOrders: listAllOrdersWithDetails(db).slice(0, 5),
  };
}

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes: string;
  productIds: string[];
  idempotencyKey: string;
  honeypot?: string;
}

export interface CreateOrderResult {
  ok: boolean;
  error?: string;
  db?: NexusDatabase;
  orderDetails?: OrderWithDetails;
  deduplicated?: boolean;
}

/**
 * Authoritative checkout pipeline:
 * - Validates honeypot & customer fields
 * - Deduplicates via idempotencyKey
 * - Looks up ACTIVE products & authoritative prices directly from master catalog
 * - Writes ORDER_ITEMS & ORDER_LOGS before finalizing ORDERS
 */
export function createOrderRecord(
  db: NexusDatabase,
  input: CreateOrderInput
): CreateOrderResult {
  if (input.honeypot && input.honeypot.trim() !== '') {
    return {ok: false, error: 'Permintaan tidak dapat diproses. Silakan muat ulang halaman.'};
  }

  const idempotencyKey = cleanText(input.idempotencyKey, 100);
  if (!idempotencyKey) {
    return {ok: false, error: 'Token sesi pemesanan tidak valid. Silakan coba kembali.'};
  }

  const existing = db.orders.find((order) => order.idempotencyKey === idempotencyKey);
  if (existing) {
    const details = getOrderWithDetails(db, existing.orderId);
    if (details) {
      return {ok: true, db, orderDetails: details, deduplicated: true};
    }
  }

  const customerName = cleanText(input.customerName, 120);
  if (customerName.length < 2) {
    return {ok: false, error: 'Nama pelanggan wajib diisi minimal 2 karakter.'};
  }

  const rawPhone = cleanText(input.customerPhone, 30);
  if (!isValidIndonesianPhone(rawPhone)) {
    return {ok: false, error: 'Nomor WhatsApp tidak valid. Gunakan format 08... atau 628...'};
  }
  const normalizedPhone = rawPhone.startsWith('0')
    ? rawPhone
    : `+${normalizeWaPhone(rawPhone)}`;

  const customerEmail = cleanText(input.customerEmail, 140);
  if (!isValidEmail(customerEmail)) {
    return {ok: false, error: 'Format alamat email tidak valid.'};
  }

  const notes = cleanText(input.notes, 500);
  const requestedIds = Array.from(new Set(input.productIds.filter(Boolean)));
  if (requestedIds.length === 0) {
    return {ok: false, error: 'Keranjang masih kosong. Tambahkan minimal satu produk.'};
  }

  const validatedProducts: Product[] = [];
  for (const productId of requestedIds) {
    const product = db.products.find((p) => p.productId === productId);
    if (!product || product.status !== 'ACTIVE') {
      return {
        ok: false,
        error: 'Salah satu produk di keranjang sudah tidak aktif. Perbarui keranjang Anda.',
      };
    }
    validatedProducts.push(product);
  }

  const nowIso = new Date().toISOString();
  let orderId = generateOrderId();
  while (db.orders.some((o) => o.orderId === orderId)) {
    orderId = generateOrderId();
  }

  const newItems: OrderItem[] = validatedProducts.map((product) => ({
    itemId: generateId('ITM'),
    orderId,
    productId: product.productId,
    productNameSnapshot: product.productName,
    priceSnapshot: product.price,
    quantity: 1,
    subtotal: product.price,
  }));

  const subtotal = newItems.reduce((sum, item) => sum + item.subtotal, 0);
  const total = subtotal;

  const newLog: OrderLog = {
    logId: generateId('LOG'),
    orderId,
    previousStatus: 'NEW',
    newStatus: 'PENDING',
    notes: 'Pesanan dibuat melalui storefront.',
    updatedBy: 'Pelanggan',
    updatedAt: nowIso,
  };

  const newOrder: Order = {
    orderId,
    idempotencyKey,
    customerName,
    customerPhone: normalizedPhone,
    customerEmail,
    notes,
    subtotal,
    total,
    orderStatus: 'PENDING',
    paymentStatus: 'UNPAID',
    paidAt: null,
    paymentNote: '',
    deliveredAt: null,
    deliveryMethod: '',
    deliveryNote: '',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const nextDb: NexusDatabase = {
    ...db,
    orderItems: [...db.orderItems, ...newItems],
    orderLogs: [...db.orderLogs, newLog],
    orders: [newOrder, ...db.orders],
  };

  persistDatabase(nextDb);

  return {
    ok: true,
    db: nextDb,
    orderDetails: {
      order: newOrder,
      items: newItems,
      logs: [newLog],
    },
  };
}

export interface SaveProductInput {
  productId?: string;
  productName: string;
  category: ProductCategory;
  shortDescription: string;
  fullDescription: string;
  features: string[];
  benefits: string[];
  price: number;
  thumbnailUrl: string;
  productFormat: string;
  compatibility: string;
  privateFileRef: string;
  isFeatured: boolean;
  status: ProductStatus;
}

export function saveProductRecord(
  db: NexusDatabase,
  input: SaveProductInput
): {ok: boolean; error?: string; db?: NexusDatabase; product?: Product} {
  const productName = cleanText(input.productName, 140);
  if (productName.length < 3) {
    return {ok: false, error: 'Nama produk wajib diisi minimal 3 karakter.'};
  }
  const shortDescription = cleanText(input.shortDescription, 240);
  if (shortDescription.length < 10) {
    return {ok: false, error: 'Deskripsi singkat minimal 10 karakter.'};
  }
  const price = Math.round(Number(input.price));
  if (!Number.isFinite(price) || price < 0) {
    return {ok: false, error: 'Harga produk harus berupa angka valid (minimal 0).'};
  }
  const thumbnailUrl = input.thumbnailUrl.trim()
    ? sanitizeImageSrc(input.thumbnailUrl)
    : '';
  if (input.thumbnailUrl.trim() && !thumbnailUrl) {
    return {
      ok: false,
      error:
        'Foto produk tidak valid. Unggah file JPG/PNG/WebP atau masukkan URL https:// / http://.',
    };
  }

  const nowIso = new Date().toISOString();
  const cleanFeatures = input.features
    .map((f) => cleanText(f, 200))
    .filter(Boolean);
  const cleanBenefits = input.benefits
    .map((b) => cleanText(b, 200))
    .filter(Boolean);

  if (input.productId) {
    const idx = db.products.findIndex((p) => p.productId === input.productId);
    if (idx === -1) {
      return {ok: false, error: 'Produk tidak ditemukan.'};
    }
    const existing = db.products[idx];
    const updated: Product = {
      ...existing,
      productName,
      category: input.category,
      shortDescription,
      fullDescription: cleanText(input.fullDescription, 2000) || shortDescription,
      features: cleanFeatures,
      benefits: cleanBenefits,
      price,
      thumbnailUrl,
      productFormat: cleanText(input.productFormat, 120),
      compatibility: cleanText(input.compatibility, 160),
      privateFileRef: cleanText(input.privateFileRef, 300),
      isFeatured: Boolean(input.isFeatured),
      status: input.status,
      updatedAt: nowIso,
    };
    const nextProducts = db.products.slice();
    nextProducts[idx] = updated;
    const nextDb: NexusDatabase = {...db, products: nextProducts};
    try {
      persistDatabase(nextDb);
    } catch {
      return {
        ok: false,
        error:
          'Ruang penyimpanan lokal browser penuh. Gunakan foto berukuran lebih kecil atau URL gambar.',
      };
    }
    return {ok: true, db: nextDb, product: updated};
  }

  const prefix =
    input.category === 'Nexus Business'
      ? 'BUS'
      : input.category === 'Nexus Productivity'
        ? 'PRD'
        : 'PRO';
  const seq = String(
    db.products.filter((p) => p.productId.startsWith(`NX-${prefix}-`)).length + 1
  ).padStart(3, '0');
  let newId = `NX-${prefix}-${seq}`;
  while (db.products.some((p) => p.productId === newId)) {
    newId = generateId(`NX-${prefix}`);
  }

  const created: Product = {
    productId: newId,
    productName,
    category: input.category,
    shortDescription,
    fullDescription: cleanText(input.fullDescription, 2000) || shortDescription,
    features: cleanFeatures,
    benefits: cleanBenefits,
    price,
    thumbnailUrl,
    productFormat: cleanText(input.productFormat, 120),
    compatibility: cleanText(input.compatibility, 160),
    privateFileRef: cleanText(input.privateFileRef, 300),
    isFeatured: Boolean(input.isFeatured),
    status: input.status,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const nextDb: NexusDatabase = {...db, products: [created, ...db.products]};
  try {
    persistDatabase(nextDb);
  } catch {
    return {
      ok: false,
      error:
        'Ruang penyimpanan lokal browser penuh. Gunakan foto berukuran lebih kecil atau URL gambar.',
    };
  }
  return {ok: true, db: nextDb, product: created};
}

export function isProductReferencedInOrders(db: NexusDatabase, productId: string): boolean {
  return db.orderItems.some((item) => item.productId === productId);
}

export function setProductStatusRecord(
  db: NexusDatabase,
  productId: string,
  status: ProductStatus
): NexusDatabase {
  const nowIso = new Date().toISOString();
  const nextDb: NexusDatabase = {
    ...db,
    products: db.products.map((product) =>
      product.productId === productId
        ? {...product, status, updatedAt: nowIso}
        : product
    ),
  };
  persistDatabase(nextDb);
  return nextDb;
}

export function removeOrDeactivateProductRecord(
  db: NexusDatabase,
  productId: string
): {db: NexusDatabase; mode: 'deactivated' | 'deleted'} {
  if (isProductReferencedInOrders(db, productId)) {
    return {
      db: setProductStatusRecord(db, productId, 'INACTIVE'),
      mode: 'deactivated',
    };
  }
  const nextDb: NexusDatabase = {
    ...db,
    products: db.products.filter((p) => p.productId !== productId),
  };
  persistDatabase(nextDb);
  return {db: nextDb, mode: 'deleted'};
}

export interface TransitionOrderOptions {
  notes?: string;
  paymentNote?: string;
  deliveryMethod?: DeliveryMethod;
  deliveryNote?: string;
  updatedBy?: string;
}

export function updateOrderStatusRecord(
  db: NexusDatabase,
  orderId: string,
  nextStatus: OrderStatus,
  options: TransitionOrderOptions = {}
): {ok: boolean; error?: string; db?: NexusDatabase} {
  const idx = db.orders.findIndex((o) => o.orderId === orderId);
  if (idx === -1) {
    return {ok: false, error: 'Pesanan tidak ditemukan.'};
  }

  const current = db.orders[idx];
  const allowed = ALLOWED_ORDER_TRANSITIONS[current.orderStatus];
  if (!allowed.includes(nextStatus)) {
    return {
      ok: false,
      error: `Status ${ORDER_STATUS_META[current.orderStatus].shortLabel} tidak dapat diubah ke ${ORDER_STATUS_META[nextStatus].shortLabel}.`,
    };
  }

  const nowIso = new Date().toISOString();
  let paymentStatus: PaymentStatus = current.paymentStatus;
  let paidAt = current.paidAt;
  let paymentNote = current.paymentNote;
  let deliveredAt = current.deliveredAt;
  let deliveryMethod = current.deliveryMethod;
  let deliveryNote = current.deliveryNote;
  let logNotes = cleanText(options.notes ?? '', 400);

  if (nextStatus === 'PAID') {
    const note = cleanText(options.paymentNote ?? '', 300);
    if (note.length < 3) {
      return {ok: false, error: 'Catatan verifikasi pembayaran wajib diisi.'};
    }
    paymentStatus = 'PAID';
    paidAt = nowIso;
    paymentNote = note;
    logNotes = note;
  } else if (nextStatus === 'COMPLETED') {
    const method = options.deliveryMethod;
    const note = cleanText(options.deliveryNote ?? '', 300);
    if (!method) {
      return {ok: false, error: 'Metode pengiriman produk wajib dipilih.'};
    }
    if (note.length < 3) {
      return {ok: false, error: 'Catatan pengiriman produk wajib diisi.'};
    }
    deliveredAt = nowIso;
    deliveryMethod = method;
    deliveryNote = note;
    logNotes = `Terkirim via ${method}: ${note}`;
  } else if (nextStatus === 'CANCELLED') {
    if (current.paymentStatus === 'PAID') {
      paymentStatus = 'REFUNDED';
      logNotes = logNotes || 'Pesanan dibatalkan dan pembayaran ditandai REFUNDED.';
    } else {
      logNotes = logNotes || 'Pesanan dibatalkan oleh admin.';
    }
  } else if (!logNotes) {
    logNotes = `Status diubah ke ${ORDER_STATUS_META[nextStatus].shortLabel}.`;
  }

  const updatedOrder: Order = {
    ...current,
    orderStatus: nextStatus,
    paymentStatus,
    paidAt,
    paymentNote,
    deliveredAt,
    deliveryMethod,
    deliveryNote,
    updatedAt: nowIso,
  };

  const newLog: OrderLog = {
    logId: generateId('LOG'),
    orderId,
    previousStatus: current.orderStatus,
    newStatus: nextStatus,
    notes: logNotes,
    updatedBy: cleanText(options.updatedBy ?? 'Admin Nexus Media', 80),
    updatedAt: nowIso,
  };

  const nextOrders = db.orders.slice();
  nextOrders[idx] = updatedOrder;
  const nextDb: NexusDatabase = {
    ...db,
    orders: nextOrders,
    orderLogs: [...db.orderLogs, newLog],
  };

  persistDatabase(nextDb);
  return {ok: true, db: nextDb};
}

export function saveSettingsRecord(
  db: NexusDatabase,
  input: Omit<StoreSettings, 'updatedAt'>
): {ok: boolean; error?: string; db?: NexusDatabase} {
  const storeName = cleanText(input.storeName, 80);
  if (storeName.length < 2) {
    return {ok: false, error: 'Nama toko wajib diisi.'};
  }
  if (!isValidIndonesianPhone(input.adminWhatsapp)) {
    return {
      ok: false,
      error: 'Nomor WhatsApp admin tidak valid. Gunakan format 08... atau 628...',
    };
  }
  if (!isValidEmail(input.contactEmail)) {
    return {ok: false, error: 'Alamat email kontak tidak valid.'};
  }

  const nextSettings: StoreSettings = {
    storeName,
    tagline: cleanText(input.tagline, 100),
    adminWhatsapp: cleanText(input.adminWhatsapp, 25),
    contactEmail: cleanText(input.contactEmail, 140),
    storeDescription: cleanText(input.storeDescription, 600),
    paymentInfo: cleanText(input.paymentInfo, 600),
    instagramUrl: sanitizeUrl(input.instagramUrl),
    linkedinUrl: sanitizeUrl(input.linkedinUrl),
    websiteUrl: sanitizeUrl(input.websiteUrl),
    updatedAt: new Date().toISOString(),
  };

  const nextDb: NexusDatabase = {...db, settings: nextSettings};
  persistDatabase(nextDb);
  return {ok: true, db: nextDb};
}

export function exportOrdersToCsv(db: NexusDatabase): void {
  const headers = [
    'order_id',
    'created_at',
    'customer_name',
    'customer_phone',
    'customer_email',
    'items',
    'total_idr',
    'order_status',
    'payment_status',
    'payment_note',
    'delivery_method',
    'delivery_note',
    'notes',
  ];

  const rows = listAllOrdersWithDetails(db).map(({order, items}) => [
    order.orderId,
    order.createdAt,
    order.customerName,
    order.customerPhone,
    order.customerEmail,
    items.map((i) => i.productNameSnapshot).join('; '),
    order.total,
    order.orderStatus,
    order.paymentStatus,
    order.paymentNote,
    order.deliveryMethod,
    order.deliveryNote,
    order.notes,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(sanitizeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `nexus-media-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
