import type {Order, OrderItem, StoreSettings} from '../types';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatDateID(iso: string, includeTime = false): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const options: Intl.DateTimeFormatOptions = includeTime
    ? {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }
    : {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      };
  return new Intl.DateTimeFormat('id-ID', options).format(date);
}

export function generateId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  const stamp = Date.now().toString(36).toUpperCase();
  return `${prefix}-${stamp}-${random}`;
}

export function generateOrderId(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `NXM-${yyyy}${mm}${dd}-${suffix}`;
}

export function normalizeWaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function isValidIndonesianPhone(raw: string): boolean {
  const normalized = normalizeWaPhone(raw);
  return /^62\d{8,14}$/.test(normalized);
}

export function isValidEmail(raw: string): boolean {
  if (!raw.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

/**
 * Prevents unsafe protocols (e.g. javascript:, data:text/html) on external links.
 */
export function sanitizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

const SAFE_RASTER_DATA_URL_RE =
  /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;

/**
 * Allows regular http/https/relative paths plus compressed raster base64 uploads (blocks SVG/HTML).
 */
export function sanitizeImageSrc(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (SAFE_RASTER_DATA_URL_RE.test(trimmed)) return trimmed;
  return sanitizeUrl(trimmed);
}

/**
 * Compresses an uploaded image file to a lightweight WebP/JPEG data URL suitable for local storage.
 */
export function compressImageFile(
  file: File,
  maxDimension = 960,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      reject(new Error('Format file harus JPG, PNG, atau WebP.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Ukuran foto maksimal 5 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File gambar tidak dapat dimuat.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const webpUrl = canvas.toDataURL('image/webp', quality);
        if (webpUrl.startsWith('data:image/webp;base64,')) {
          resolve(webpUrl);
        } else {
          resolve(canvas.toDataURL('image/jpeg', quality));
        }
      };
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Neutralizes spreadsheet formula injection for exported CSV values.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  const trimmedStart = str.trimStart();
  const needsPrefix =
    trimmedStart.startsWith('=') ||
    trimmedStart.startsWith('+') ||
    trimmedStart.startsWith('-') ||
    trimmedStart.startsWith('@') ||
    str.startsWith('\t') ||
    str.startsWith('\r');
  const safe = needsPrefix ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildOrderWhatsAppMessage(
  order: Order,
  items: OrderItem[],
  settings: StoreSettings
): string {
  const itemLines = items
    .map(
      (item, index) =>
        `${index + 1}. ${item.productNameSnapshot} (${formatRupiah(item.priceSnapshot)})`
    )
    .join('\n');

  const parts = [
    `Halo Admin ${settings.storeName}, saya ingin mengonfirmasi pesanan produk digital berikut:`,
    '',
    `Order ID: ${order.orderId}`,
    `Nama: ${order.customerName}`,
    `WhatsApp: ${order.customerPhone}`,
    order.customerEmail ? `Email: ${order.customerEmail}` : '',
    '',
    'Rincian Produk:',
    itemLines,
    '',
    `Total Pembayaran: ${formatRupiah(order.total)}`,
    order.notes ? `Catatan: ${order.notes}` : '',
    '',
    'Mohon informasi metode pembayaran untuk melanjutkan proses pesanan. Terima kasih.',
  ];

  return parts.filter((line, idx, arr) => {
    if (line !== '') return true;
    return arr[idx - 1] !== '';
  }).join('\n');
}

export function buildWhatsAppOrderUrl(
  order: Order,
  items: OrderItem[],
  settings: StoreSettings
): string {
  const adminDigits = normalizeWaPhone(settings.adminWhatsapp);
  if (!adminDigits) return '';
  const text = buildOrderWhatsAppMessage(order, items, settings);
  return `https://wa.me/${adminDigits}?text=${encodeURIComponent(text)}`;
}

export function buildAdminReplyWhatsAppUrl(
  customerPhone: string,
  orderId: string,
  customerName: string,
  storeName: string,
  statusLabel: string
): string {
  const digits = normalizeWaPhone(customerPhone);
  if (!digits) return '';
  const text = `Halo ${customerName}, ini Admin ${storeName} terkait pesanan ${orderId} (status saat ini: ${statusLabel}).`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function cleanText(raw: string, maxLength = 500): string {
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, maxLength);
}
