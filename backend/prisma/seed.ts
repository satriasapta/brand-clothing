import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

config({ quiet: true });

// Seed idempoten (upsert) — CONTEXT.md bab 3.1.

const BCRYPT_COST = 12;

const seedEnvSchema = z.object({
  ADMIN_SEED_EMAIL: z.string().trim().toLowerCase().pipe(z.email()),
  ADMIN_SEED_PASSWORD: z.string().min(8, 'ADMIN_SEED_PASSWORD minimal 8 karakter'),
  ADMIN_SEED_NAME: z.string().trim().min(1).default('Admin'),
  FLAT_SHIPPING_COST_DEFAULT: z.coerce.number().int().min(0).default(25000),
  FLAT_SHIPPING_ETD_DEFAULT: z.string().trim().min(1).default('2-5 hari'),
  SEED_SAMPLE_DATA: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  NODE_ENV: z.string().default('development'),
});

const COURIERS = [
  { code: 'jne', name: 'JNE', trackingUrl: 'https://www.jne.co.id/tracking-package', sortOrder: 1 },
  { code: 'jnt', name: 'J&T Express', trackingUrl: 'https://jet.co.id/track', sortOrder: 2 },
  { code: 'sicepat', name: 'SiCepat', trackingUrl: 'https://www.sicepat.com/checkAwb', sortOrder: 3 },
];

interface SampleVariant {
  size: string;
  color: string;
  sku: string;
  stock: number;
  priceOverride?: number | null;
}

interface SampleProduct {
  categorySlug: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  weightGram: number;
  isFeatured: boolean;
  variants: SampleVariant[];
}

const SAMPLE_CATEGORIES = [
  { name: 'Kaos', slug: 'kaos', sortOrder: 1 },
  { name: 'Kemeja', slug: 'kemeja', sortOrder: 2 },
];

const SAMPLE_PRODUCTS: SampleProduct[] = [
  {
    categorySlug: 'kaos',
    name: 'Kaos Oversize Basic',
    slug: 'kaos-oversize-basic',
    description: 'Bahan cotton combed 24s, potongan oversize, nyaman dipakai harian.',
    price: 129000,
    weightGram: 250,
    isFeatured: true,
    variants: [
      { size: 'M', color: 'Hitam', sku: 'KOB-M-HTM', stock: 12 },
      { size: 'L', color: 'Hitam', sku: 'KOB-L-HTM', stock: 10 },
      { size: 'XL', color: 'Hitam', sku: 'KOB-XL-HTM', stock: 8 },
      { size: 'M', color: 'Putih', sku: 'KOB-M-PTH', stock: 9 },
      { size: 'L', color: 'Putih', sku: 'KOB-L-PTH', stock: 0 },
      { size: 'XXL', color: 'Hitam', sku: 'KOB-XXL-HTM', stock: 5, priceOverride: 139000 },
    ],
  },
  {
    categorySlug: 'kaos',
    name: 'Kaos Polo Pique',
    slug: 'kaos-polo-pique',
    description: 'Kaos polo bahan pique premium dengan kerah rib yang rapi.',
    price: 159000,
    weightGram: 280,
    isFeatured: false,
    variants: [
      { size: 'S', color: 'Navy', sku: 'KPP-S-NVY', stock: 6 },
      { size: 'M', color: 'Navy', sku: 'KPP-M-NVY', stock: 7 },
      { size: 'L', color: 'Navy', sku: 'KPP-L-NVY', stock: 4 },
    ],
  },
  {
    categorySlug: 'kemeja',
    name: 'Kemeja Flanel Kotak',
    slug: 'kemeja-flanel-kotak',
    description: 'Kemeja flanel motif kotak, bahan tebal dan lembut.',
    price: 219000,
    weightGram: 400,
    isFeatured: true,
    variants: [
      { size: 'M', color: 'Merah', sku: 'KFK-M-MRH', stock: 5 },
      { size: 'L', color: 'Merah', sku: 'KFK-L-MRH', stock: 5 },
      { size: 'M', color: 'Hijau', sku: 'KFK-M-HJU', stock: 3 },
      { size: 'L', color: 'Hijau', sku: 'KFK-L-HJU', stock: 2 },
    ],
  },
  {
    categorySlug: 'kemeja',
    name: 'Kemeja Linen Lengan Pendek',
    slug: 'kemeja-linen-lengan-pendek',
    description: 'Kemeja linen ringan dan adem, cocok untuk cuaca tropis.',
    price: 199000,
    weightGram: 300,
    isFeatured: false,
    variants: [
      { size: 'M', color: 'Krem', sku: 'KLP-M-KRM', stock: 8 },
      { size: 'L', color: 'Krem', sku: 'KLP-L-KRM', stock: 6 },
      { size: 'XL', color: 'Krem', sku: 'KLP-XL-KRM', stock: 4, priceOverride: 209000 },
    ],
  },
];

const prisma = new PrismaClient();

async function seedAdmin(env: z.output<typeof seedEnvSchema>): Promise<void> {
  const passwordHash = await bcrypt.hash(env.ADMIN_SEED_PASSWORD, BCRYPT_COST);
  await prisma.admin.upsert({
    where: { email: env.ADMIN_SEED_EMAIL },
    create: { email: env.ADMIN_SEED_EMAIL, name: env.ADMIN_SEED_NAME, passwordHash },
    update: { name: env.ADMIN_SEED_NAME, passwordHash },
  });
  console.log(`✔ Admin: ${env.ADMIN_SEED_EMAIL}`);
}

async function seedCouriers(): Promise<void> {
  for (const courier of COURIERS) {
    await prisma.courier.upsert({
      where: { code: courier.code },
      create: { ...courier, isActive: true },
      // isActive tidak ditimpa agar pengaturan admin tetap.
      update: { name: courier.name, trackingUrl: courier.trackingUrl, sortOrder: courier.sortOrder },
    });
  }
  console.log(`✔ Kurir: ${COURIERS.map((courier) => courier.code).join(', ')}`);
}

async function seedStoreSetting(env: z.output<typeof seedEnvSchema>): Promise<void> {
  await prisma.storeSetting.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      flatShippingCost: env.FLAT_SHIPPING_COST_DEFAULT,
      flatShippingEtd: env.FLAT_SHIPPING_ETD_DEFAULT,
    },
    // Nilai yang sudah diatur admin tidak ditimpa.
    update: {},
  });
  console.log('✔ StoreSetting (id = 1)');
}

async function seedSampleData(): Promise<void> {
  const categoryIds = new Map<string, string>();
  for (const category of SAMPLE_CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: category.slug },
      create: category,
      update: { name: category.name, sortOrder: category.sortOrder },
    });
    categoryIds.set(category.slug, saved.id);
  }

  for (const product of SAMPLE_PRODUCTS) {
    const categoryId = categoryIds.get(product.categorySlug);
    if (!categoryId) throw new Error(`Kategori ${product.categorySlug} tidak ditemukan`);

    const productData = {
      categoryId,
      name: product.name,
      description: product.description,
      price: product.price,
      weightGram: product.weightGram,
      isFeatured: product.isFeatured,
      isActive: true,
    };
    const saved = await prisma.product.upsert({
      where: { slug: product.slug },
      create: { ...productData, slug: product.slug },
      update: productData,
    });

    for (const variant of product.variants) {
      const variantData = {
        sku: variant.sku,
        stock: variant.stock,
        priceOverride: variant.priceOverride ?? null,
        isActive: true,
      };
      await prisma.productVariant.upsert({
        where: {
          productId_size_color: { productId: saved.id, size: variant.size, color: variant.color },
        },
        create: { ...variantData, productId: saved.id, size: variant.size, color: variant.color },
        update: variantData,
      });
    }
  }
  console.log(
    `✔ Data contoh: ${SAMPLE_CATEGORIES.length} kategori, ${SAMPLE_PRODUCTS.length} produk (tanpa gambar)`,
  );
}

async function main(): Promise<void> {
  const parsed = seedEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error(`Env seed tidak valid:\n${z.prettifyError(parsed.error)}`);
    process.exit(1);
  }
  const env = parsed.data;

  await seedAdmin(env);
  await seedCouriers();
  await seedStoreSetting(env);

  if (env.SEED_SAMPLE_DATA) {
    if (env.NODE_ENV === 'production') {
      console.warn('⚠ SEED_SAMPLE_DATA=true diabaikan karena NODE_ENV=production');
    } else {
      await seedSampleData();
    }
  }
}

main()
  .catch((err) => {
    console.error('Seed gagal:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
