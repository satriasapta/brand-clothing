import type { OrderStatus } from "@/types/api";

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** 129000 → "Rp 129.000" */
export function formatRupiah(amount: number): string {
  return rupiahFormatter.format(amount);
}

export function formatPriceRange(min: number, max: number): string {
  return min === max ? formatRupiah(min) : `${formatRupiah(min)} – ${formatRupiah(max)}`;
}

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** Tampilkan tanggal UTC dari API dalam zona Asia/Jakarta. Contoh: "5 Nov 2026, 14.19 WIB". */
export function formatDateWIB(value: string | Date | null | undefined, withTime = true): string {
  if (!value) return "-";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "-";
  return withTime ? `${dateTimeFormatter.format(date)} WIB` : dateFormatter.format(date);
}

/** 250 → "250 g", 1350 → "1,35 kg" */
export function formatWeight(gram: number): string {
  if (gram < 1000) return `${gram.toLocaleString("id-ID")} g`;
  return `${(gram / 1000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} kg`;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Menunggu Pembayaran",
  PAID: "Dibayar",
  PROCESSING: "Diproses",
  SHIPPED: "Dikirim",
  COMPLETED: "Selesai",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
};

const PAYMENT_TYPE_LABELS: Record<string, string> = {
  bank_transfer: "Transfer Bank (Virtual Account)",
  echannel: "Mandiri Bill Payment",
  permata_va: "Permata Virtual Account",
  qris: "QRIS",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  credit_card: "Kartu Kredit/Debit",
  cstore: "Gerai Retail",
  akulaku: "Akulaku",
  kredivo: "Kredivo",
};

export function formatPaymentType(type: string | null | undefined): string {
  if (!type) return "-";
  return PAYMENT_TYPE_LABELS[type] ?? type.replace(/_/g, " ");
}

/** Slug dari teks bebas (sama dengan aturan backend). */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160)
    .replace(/-+$/g, "");
}
