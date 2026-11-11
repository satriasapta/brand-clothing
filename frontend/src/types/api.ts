// Tipe respons API backend (CONTEXT.md bab 4). Uang = integer rupiah, berat = gram, tanggal = ISO UTC.

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "COMPLETED"
  | "EXPIRED"
  | "CANCELLED";

export type StatusChangeSource = "SYSTEM" | "WEBHOOK" | "ADMIN" | "JOB";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

// ---------------------------------------------------------------
// Katalog
// ---------------------------------------------------------------

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  category: { name: string; slug: string };
  price: number;
  priceMax: number;
  imageUrl: string | null;
  isFeatured: boolean;
  inStock: boolean;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string | null;
}

export interface ProductVariant {
  id: string;
  size: string;
  color: string;
  sku: string | null;
  stock: number;
  price: number;
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: { name: string; slug: string };
  price: number;
  priceMax: number;
  weightGram: number;
  isFeatured: boolean;
  images: ProductImage[];
  variants: ProductVariant[];
  sizes: string[];
  colors: string[];
}

// ---------------------------------------------------------------
// Keranjang, ongkir, checkout
// ---------------------------------------------------------------

export interface CartItemInput {
  variantId: string;
  quantity: number;
}

export type CartLineStatus = "OK" | "QUANTITY_ADJUSTED" | "OUT_OF_STOCK" | "UNAVAILABLE";

export interface CartLine {
  variantId: string;
  productId: string | null;
  productName: string | null;
  slug: string | null;
  size: string | null;
  color: string | null;
  imageUrl: string | null;
  unitPrice: number;
  weightGram: number;
  requestedQuantity: number;
  quantity: number;
  stock: number;
  lineTotal: number;
  status: CartLineStatus;
}

export interface CartValidation {
  items: CartLine[];
  subtotal: number;
  totalWeightGram: number;
  isValid: boolean;
}

export interface Area {
  id: string;
  name: string;
  district: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
}

export interface ShippingOption {
  courierCode: string;
  courierName: string;
  serviceCode: string;
  serviceName: string;
  description: string | null;
  etd: string | null;
  price: number;
}

export interface ShippingQuote {
  isFallback: boolean;
  totalWeightGram: number;
  chargeableWeightGram: number;
  options: ShippingOption[];
}

export interface CreateOrderPayload {
  customer: { name: string; phone: string; email: string };
  shipping: {
    address: string;
    areaId: string | null;
    areaLabel: string;
    postalCode: string | null;
    city: string | null;
    courierCode: string;
    serviceCode: string;
  };
  notes: string | null;
  items: CartItemInput[];
}

export interface CreateOrderResult {
  orderNumber: string;
  accessToken: string;
  grandTotal: number;
  redirectUrl: string;
  expiresAt: string;
}

// ---------------------------------------------------------------
// Pesanan publik
// ---------------------------------------------------------------

export interface OrderPublic {
  orderNumber: string;
  status: OrderStatus;
  statusLabel: string;
  createdAt: string;
  expiresAt: string;
  paidAt: string | null;
  customer: { name: string; phoneMasked: string };
  shipping: {
    address: string;
    areaLabel: string;
    courierName: string;
    serviceName: string;
    etd: string | null;
    isFallback: boolean;
    trackingNumber: string | null;
    trackingCourierCode: string | null;
    trackingCourierName: string | null;
    officialTrackingUrl: string | null;
  };
  items: {
    productName: string;
    size: string;
    color: string;
    imageUrl: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  subtotal: number;
  shippingCost: number;
  grandTotal: number;
  payment: {
    paymentType: string | null;
    canPay: boolean;
    redirectUrl: string | null;
  };
}

export interface TrackingInfo {
  trackingNumber: string;
  courierCode: string;
  courierName: string;
  source: "biteship" | "unavailable";
  status: string | null;
  history: { note: string; status: string | null; updatedAt: string | null }[];
  officialTrackingUrl: string | null;
  fetchedAt: string;
}

export interface OrderLookupResult {
  orderNumber: string;
  accessToken: string;
}

// ---------------------------------------------------------------
// Akun pelanggan
// ---------------------------------------------------------------

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
}

export interface SavedAddress {
  id: string;
  label: string | null;
  recipientName: string;
  phone: string;
  address: string;
  areaId: string | null;
  areaLabel: string;
  city: string | null;
  postalCode: string | null;
  isDefault: boolean;
}

export type SavedAddressPayload = Omit<SavedAddress, "id" | "isDefault"> & { isDefault?: boolean };

export interface AccountOrder {
  orderNumber: string;
  accessToken: string;
  status: OrderStatus;
  statusLabel: string;
  createdAt: string;
  grandTotal: number;
  trackingNumber: string | null;
  itemCount: number;
  items: {
    productName: string;
    size: string;
    color: string;
    imageUrl: string | null;
    quantity: number;
  }[];
  moreItems: number;
}

// ---------------------------------------------------------------
// Admin
// ---------------------------------------------------------------

export interface AdminUser {
  id: string;
  name: string;
  email: string;
}

export type DashboardRange = "today" | "7d" | "30d" | "all";

export interface DashboardSummary {
  range: DashboardRange;
  totalOrders: number;
  paidOrders: number;
  totalSales: number;
  totalGross: number;
  toProcess: number;
  awaitingPayment: number;
  recentOrders: {
    id: string;
    orderNumber: string;
    customerName: string;
    grandTotal: number;
    status: OrderStatus;
    createdAt: string;
  }[];
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  productCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProductListItem {
  id: string;
  name: string;
  slug: string;
  category: { id: string; name: string };
  price: number;
  weightGram: number;
  totalStock: number;
  variantCount: number;
  imageUrl: string | null;
  isActive: boolean;
  isFeatured: boolean;
  updatedAt: string;
}

export interface AdminVariant {
  id: string;
  productId: string;
  size: string;
  color: string;
  sku: string | null;
  stock: number;
  priceOverride: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProductImage {
  id: string;
  productId: string;
  url: string;
  alt: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface AdminProductDetail {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  category: { id: string; name: string; slug: string };
  price: number;
  weightGram: number;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  variants: AdminVariant[];
  images: AdminProductImage[];
}

export interface Courier {
  code: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
}

export interface ShippingSettings {
  flatShippingCost: number;
  flatShippingEtd: string;
}

export interface AdminOrderListItem {
  id: string;
  orderNumber: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  grandTotal: number;
  courierName: string;
  courierServiceName: string;
  isFallbackShipping: boolean;
  status: OrderStatus;
  trackingNumber: string | null;
}

export interface AdminOrderItem {
  id: string;
  orderId: string;
  productId: string;
  variantId: string;
  productName: string;
  variantSize: string;
  variantColor: string;
  sku: string | null;
  imageUrl: string | null;
  unitPrice: number;
  weightGram: number;
  quantity: number;
  lineTotal: number;
}

export interface AdminOrderStatusHistory {
  id: string;
  orderId: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  source: StatusChangeSource;
  note: string | null;
  createdAt: string;
}

export interface AdminOrderDetail {
  id: string;
  orderNumber: string;
  accessToken: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  destinationAreaId: string | null;
  destinationAreaLabel: string;
  destinationPostalCode: string | null;
  notes: string | null;
  courierCode: string;
  courierName: string;
  courierServiceCode: string;
  courierServiceName: string;
  shippingEtd: string | null;
  isFallbackShipping: boolean;
  totalWeightGram: number;
  chargeableWeightGram: number;
  subtotal: number;
  shippingCost: number;
  grandTotal: number;
  snapToken: string | null;
  snapRedirectUrl: string | null;
  paymentType: string | null;
  midtransTransactionId: string | null;
  midtransTransactionStatus: string | null;
  expiresAt: string;
  paidAt: string | null;
  trackingNumber: string | null;
  trackingCourierCode: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
  items: AdminOrderItem[];
  statusHistory: AdminOrderStatusHistory[];
}
