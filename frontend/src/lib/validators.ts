import { z } from "zod";

// Skema Zod form frontend, setara dengan validasi backend (CONTEXT.md 4.3 & 4.4).
// Nilai angka di form disimpan sebagai string lalu dikonversi saat submit.

export const PHONE_REGEX = /^08[0-9]{8,12}$/;
export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const POSTAL_CODE_REGEX = /^\d{5}$/;

/** Normalisasi nomor HP ke 08xxxxxxxxxx (awalan +62/62 → 0). */
export function normalizePhone(raw: string): string {
  let phone = raw.trim().replace(/[\s\-().]/g, "");
  if (phone.startsWith("+62")) phone = `0${phone.slice(3)}`;
  else if (phone.startsWith("62")) phone = `0${phone.slice(2)}`;
  return phone;
}

const phoneField = z
  .string()
  .trim()
  .min(1, "Nomor HP wajib diisi")
  .refine((value) => PHONE_REGEX.test(normalizePhone(value)), "Nomor HP tidak valid");

const emailField = z
  .string()
  .trim()
  .min(1, "Email wajib diisi")
  .pipe(z.email("Email tidak valid"));

/** Angka bulat dalam bentuk string (input form). */
function intString(label: string, min: number, max: number) {
  return z
    .string()
    .trim()
    .min(1, `${label} wajib diisi`)
    .regex(/^\d+$/, `${label} harus berupa angka bulat`)
    .refine(
      (value) => Number(value) >= min && Number(value) <= max,
      `${label} harus antara ${min.toLocaleString("id-ID")} dan ${max.toLocaleString("id-ID")}`,
    );
}

/** Seperti intString tetapi boleh kosong. */
function optionalIntString(label: string, min: number, max: number) {
  return z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d+$/.test(value), `${label} harus berupa angka bulat`)
    .refine(
      (value) => value === "" || (Number(value) >= min && Number(value) <= max),
      `${label} harus antara ${min.toLocaleString("id-ID")} dan ${max.toLocaleString("id-ID")}`,
    );
}

/** "" → null, "129000" → 129000 */
export function toNullableInt(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

// ---------------------------------------------------------------
// Toko
// ---------------------------------------------------------------

const recipientNameField = z
  .string()
  .trim()
  .min(3, "Nama minimal 3 karakter")
  .max(100, "Nama maksimal 100 karakter");

/** Field alamat yang dipakai bersama oleh checkout dan buku alamat (lihat AddressFields). */
const addressFieldsShape = {
  name: recipientNameField,
  phone: phoneField,
  address: z
    .string()
    .trim()
    .min(10, "Alamat minimal 10 karakter (jalan, nomor rumah, RT/RW)")
    .max(300, "Alamat maksimal 300 karakter"),
  manualMode: z.boolean(),
  // Diisi dari autocomplete kecamatan
  areaId: z.string(),
  areaLabel: z.string(),
  areaCity: z.string(),
  areaPostalCode: z.string(),
  // Diisi manual saat pencarian kecamatan tidak tersedia
  district: z.string().trim().max(60),
  city: z.string().trim().max(60),
  province: z.string().trim().max(60),
  postalCode: z.string().trim(),
};

export type AddressFieldValues = z.infer<z.ZodObject<typeof addressFieldsShape>>;

export const emptyAddressFields: AddressFieldValues = {
  name: "",
  phone: "",
  address: "",
  manualMode: false,
  areaId: "",
  areaLabel: "",
  areaCity: "",
  areaPostalCode: "",
  district: "",
  city: "",
  province: "",
  postalCode: "",
};

function refineArea(data: AddressFieldValues, ctx: z.RefinementCtx) {
  if (!data.manualMode) {
    if (!data.areaId) {
      ctx.addIssue({ code: "custom", path: ["areaId"], message: "Pilih kecamatan / kota tujuan" });
    }
    return;
  }
  if (data.district.length < 3) {
    ctx.addIssue({ code: "custom", path: ["district"], message: "Kecamatan wajib diisi" });
  }
  if (data.city.length < 3) {
    ctx.addIssue({ code: "custom", path: ["city"], message: "Kota/kabupaten wajib diisi" });
  }
  if (data.province.length < 3) {
    ctx.addIssue({ code: "custom", path: ["province"], message: "Provinsi wajib diisi" });
  }
  if (!POSTAL_CODE_REGEX.test(data.postalCode)) {
    ctx.addIssue({ code: "custom", path: ["postalCode"], message: "Kode pos harus 5 digit" });
  }
}

/** Nilai form alamat → bentuk yang dikirim ke API (checkout `shipping` & buku alamat). */
export function toAddressPayload(values: AddressFieldValues) {
  return {
    recipientName: values.name.trim(),
    phone: normalizePhone(values.phone),
    address: values.address.trim(),
    areaId: values.manualMode ? null : values.areaId,
    areaLabel: values.manualMode
      ? `${values.district}, ${values.city}, ${values.province}. ${values.postalCode}`
      : values.areaLabel,
    city: values.manualMode ? values.city : values.areaCity || null,
    postalCode: values.manualMode ? values.postalCode : values.areaPostalCode || null,
  };
}

export const checkoutSchema = z
  .object({
    ...addressFieldsShape,
    email: emailField,
    notes: z.string().trim().max(300, "Catatan maksimal 300 karakter"),
    saveAddress: z.boolean(),
  })
  .superRefine(refineArea);

export type CheckoutValues = z.infer<typeof checkoutSchema>;

export function isValidPostalCode(value: string): boolean {
  return POSTAL_CODE_REGEX.test(value.trim());
}

export const orderLookupSchema = z.object({
  orderNumber: z.string().trim().min(1, "Nomor pesanan wajib diisi").max(50),
  phone: phoneField,
});

export type OrderLookupValues = z.infer<typeof orderLookupSchema>;

// ---------------------------------------------------------------
// Akun pelanggan
// ---------------------------------------------------------------

export const PASSWORD_MIN_LENGTH = 8;

const newPasswordField = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password minimal ${PASSWORD_MIN_LENGTH} karakter`)
  .max(72, "Password maksimal 72 karakter");

/** Nomor HP opsional: boleh kosong, tetapi jika diisi harus valid. */
const optionalPhoneField = z
  .string()
  .trim()
  .refine((value) => value === "" || PHONE_REGEX.test(normalizePhone(value)), "Nomor HP tidak valid");

export const customerLoginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password wajib diisi").max(200),
});
export type CustomerLoginValues = z.infer<typeof customerLoginSchema>;

export const registerSchema = z.object({
  name: recipientNameField,
  email: emailField,
  phone: optionalPhoneField,
  password: newPasswordField,
});
export type RegisterValues = z.infer<typeof registerSchema>;

export const profileSchema = z.object({
  name: recipientNameField,
  phone: optionalPhoneField,
});
export type ProfileValues = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi").max(200),
    newPassword: newPasswordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi password tidak sama",
  });
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export const savedAddressSchema = z
  .object({
    ...addressFieldsShape,
    label: z.string().trim().max(30, "Label maksimal 30 karakter"),
    isDefault: z.boolean(),
  })
  .superRefine(refineArea);
export type SavedAddressValues = z.infer<typeof savedAddressSchema>;

// ---------------------------------------------------------------
// Admin
// ---------------------------------------------------------------

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password wajib diisi").max(200),
});

export type LoginValues = z.infer<typeof loginSchema>;

const slugField = z
  .string()
  .trim()
  .max(160, "Slug maksimal 160 karakter")
  .refine((value) => value === "" || SLUG_REGEX.test(value), "Slug hanya boleh huruf kecil, angka, dan tanda hubung");

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(50, "Nama maksimal 50 karakter"),
  slug: slugField,
  sortOrder: intString("Urutan", 0, 9999),
});

export type CategoryValues = z.infer<typeof categorySchema>;

export const variantSchema = z.object({
  size: z.string().trim().min(1, "Ukuran wajib diisi").max(30, "Maks. 30 karakter"),
  color: z.string().trim().min(1, "Warna wajib diisi").max(30, "Maks. 30 karakter"),
  sku: z.string().trim().max(50, "Maks. 50 karakter"),
  stock: intString("Stok", 0, 100_000),
  priceOverride: optionalIntString("Harga khusus", 1000, 100_000_000),
  isActive: z.boolean(),
});

export type VariantValues = z.infer<typeof variantSchema>;

export const emptyVariant: VariantValues = {
  size: "",
  color: "",
  sku: "",
  stock: "0",
  priceOverride: "",
  isActive: true,
};

const productFields = {
  name: z.string().trim().min(3, "Nama minimal 3 karakter").max(150, "Nama maksimal 150 karakter"),
  slug: slugField,
  categoryId: z.string().min(1, "Kategori wajib dipilih"),
  description: z.string().trim().min(1, "Deskripsi wajib diisi").max(5000, "Deskripsi maksimal 5.000 karakter"),
  price: intString("Harga", 1000, 100_000_000),
  weightGram: intString("Berat", 1, 30_000),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
};

export const productSchema = z.object(productFields);
export type ProductValues = z.infer<typeof productSchema>;

export const productCreateSchema = z
  .object({
    ...productFields,
    variants: z.array(variantSchema).min(1, "Minimal 1 varian"),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    data.variants.forEach((variant, index) => {
      const key = `${variant.size.trim().toLowerCase()}|${variant.color.trim().toLowerCase()}`;
      if (variant.size && variant.color && seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["variants", index, "color"],
          message: "Kombinasi ukuran & warna duplikat",
        });
      }
      seen.add(key);
    });
  });

export type ProductCreateValues = z.infer<typeof productCreateSchema>;

export const trackingSchema = z.object({
  courierCode: z.enum(["jne", "jnt", "sicepat"], { error: "Pilih kurir" }),
  trackingNumber: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{5,50}$/, "Nomor resi harus 5–50 karakter huruf/angka tanpa spasi"),
});

export type TrackingValues = z.infer<typeof trackingSchema>;

export const shippingSettingsSchema = z.object({
  flatShippingCost: intString("Tarif flat", 0, 1_000_000),
  flatShippingEtd: z.string().trim().min(1, "Estimasi wajib diisi").max(30, "Maks. 30 karakter"),
});

export type ShippingSettingsValues = z.infer<typeof shippingSettingsSchema>;
