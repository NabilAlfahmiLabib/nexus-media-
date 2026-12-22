export type ProductCategory =
  | 'Nexus Business'
  | 'Nexus Productivity'
  | 'Nexus Professional';

export type ProductStatus = 'ACTIVE' | 'DRAFT' | 'INACTIVE';

export type OrderStatus =
  | 'PENDING'
  | 'WAITING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';

export type DeliveryMethod = 'WhatsApp' | 'Google Drive' | 'Email' | 'Lainnya';

export interface StoreSettings {
  storeName: string;
  tagline: string;
  adminWhatsapp: string;
  contactEmail: string;
  storeDescription: string;
  paymentInfo: string;
  instagramUrl: string;
  linkedinUrl: string;
  websiteUrl: string;
  updatedAt: string;
}

export interface Product {
  productId: string;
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
  createdAt: string;
  updatedAt: string;
}

/**
 * Safe storefront projection — intentionally excludes privateFileRef.
 */
export type PublicProduct = Omit<Product, 'privateFileRef'>;

export interface Order {
  orderId: string;
  idempotencyKey: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes: string;
  subtotal: number;
  total: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paidAt: string | null;
  paymentNote: string;
  deliveredAt: string | null;
  deliveryMethod: DeliveryMethod | '';
  deliveryNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  itemId: string;
  orderId: string;
  productId: string;
  productNameSnapshot: string;
  priceSnapshot: number;
  quantity: number;
  subtotal: number;
}

export interface OrderLog {
  logId: string;
  orderId: string;
  previousStatus: OrderStatus | 'NEW';
  newStatus: OrderStatus;
  notes: string;
  updatedBy: string;
  updatedAt: string;
}

export interface OrderWithDetails {
  order: Order;
  items: OrderItem[];
  logs: OrderLog[];
}

export interface NexusDatabase {
  settings: StoreSettings;
  products: Product[];
  orders: Order[];
  orderItems: OrderItem[];
  orderLogs: OrderLog[];
  version: number;
}

export interface DashboardMetrics {
  activeProductsCount: number;
  totalProductsCount: number;
  totalOrdersCount: number;
  waitingPaymentCount: number;
  confirmedOrdersCount: number;
  totalRevenue: number;
  statusCounts: Record<OrderStatus, number>;
  recentOrders: OrderWithDetails[];
}

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

export interface ConfirmDialogState {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}
