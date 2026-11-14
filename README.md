# MVP Toko Online Brand Baju

Acuan utama seluruh keputusan teknis: [CONTEXT.md](CONTEXT.md).

| Folder      | Isi                                                  | Status       |
| ----------- | ---------------------------------------------------- | ------------ |
| `backend/`  | REST API Express 5 + Prisma 6 + PostgreSQL (`/api/v1`) | ✅ Selesai    |
| `frontend/` | Next.js 16 (toko + panel admin), Tailwind 4, shadcn/ui | ✅ Selesai    |
| `deploy/`   | PM2 & Nginx                                          | Belum dibuat |

## Backend — menjalankan lokal

Prasyarat: Node.js 24 LTS, PostgreSQL 16+.

```bash
cd backend
npm install
cp .env.example .env          # lalu isi DATABASE_URL, JWT_SECRET (≥ 32 karakter),
                              # MIDTRANS_SERVER_KEY (sandbox), BITESHIP_API_KEY (biteship_test.*),
                              # BITESHIP_ORIGIN_AREA_ID, BITESHIP_ORIGIN_POSTAL_CODE, ADMIN_SEED_*
npx prisma migrate deploy     # membuat tabel dari prisma/migrations
npm run db:seed               # admin, kurir, StoreSetting (+ data contoh jika SEED_SAMPLE_DATA=true)
npm run dev                   # http://localhost:4000/api/v1/health
```

Catatan:

- npm 11 memblokir install script secara default. Paket yang wajib diizinkan (Prisma engines & esbuild untuk `tsx`) sudah tercatat di `allowScripts` pada `backend/package.json`.
- Mengubah `prisma/schema.prisma` → `npm run prisma:migrate` (membuat migrasi baru).
- Data contoh hanya dibuat jika `SEED_SAMPLE_DATA=true` dan `NODE_ENV` bukan `production`.
- `BITESHIP_ORIGIN_AREA_ID` diambil dari hasil `GET /api/v1/shipping/areas?q=<kecamatan gudang>`.
- Notification URL Midtrans: `https://{DOMAIN}/api/v1/payments/midtrans-webhook`. Untuk uji webhook dari lokal, gunakan tunnel (mis. ngrok) ke port 4000.

### Dokumentasi API

- **Swagger UI:** `http://localhost:4000/api/docs` (aktif di development; di production hanya jika `API_DOCS_ENABLED=true`)
- **Spesifikasi OpenAPI 3.1:** [backend/docs/openapi.yaml](backend/docs/openapi.yaml) — bisa di-import ke Postman/Insomnia
- **Panduan API** (konvensi, auth, kode error, alur checkout & webhook, contoh curl): [backend/docs/API.md](backend/docs/API.md)

### Script

| Script                    | Fungsi                                      |
| ------------------------- | ------------------------------------------- |
| `npm run dev`             | Server dev dengan hot reload (`tsx watch`)   |
| `npm run build` / `start` | Compile ke `dist/` lalu jalankan             |
| `npm run typecheck`       | Cek tipe TypeScript                          |
| `npm run prisma:migrate`  | Buat & terapkan migrasi (development)        |
| `npm run prisma:deploy`   | Terapkan migrasi (production)                |
| `npm run db:seed`         | Seed idempoten                               |

### Struktur `backend/src`

```
config/        env (validasi Zod) & konstanta
lib/           prisma, cache (node-cache), logger (pino), HttpError, helper respons
middlewares/   requireAdmin, validate, rate-limit, upload (multer), not-found, error-handler
integrations/  biteship.client.ts (hanya 3 endpoint), midtrans.client.ts
modules/       auth, categories, products, cart, shipping, orders, payments, couriers, settings, dashboard
jobs/          expire-pending-orders.job.ts (tiap 15 menit)
utils/         order-status.ts (state machine), order-number, weight, phone, slug, date
```

## Frontend — menjalankan lokal

Jalankan backend terlebih dahulu (port 4000), lalu:

```bash
cd frontend
npm install
cp .env.example .env.local    # isi NEXT_PUBLIC_SITE_NAME, NEXT_PUBLIC_WHATSAPP_NUMBER, dst.
npm run dev                   # http://localhost:3000 (toko) · http://localhost:3000/admin (panel admin)
```

Catatan:

- Di development, `/api/*` dan `/uploads/*` diteruskan ke backend lewat `rewrites` di `next.config.ts`; di production lewat Nginx.
- Konten statis (nama toko, hero, pernyataan brand, Tentang Kami, Kontak, Kebijakan Pengembalian, teks WhatsApp) ada di `src/config/site.ts`. Untuk hero berupa foto koleksi selebar layar: taruh fotonya di `public/banners/` lalu isi `hero.image`; jika dikosongkan, hero memakai foto produk pilihan.
- Foto produk dikecilkan otomatis oleh Next (`/_next/image`) sesuai lebar layar. Next mengambil file aslinya dari backend lewat rewrites `/uploads`, jadi backend harus hidup dan `API_PROXY_TARGET` benar — juga di production.
- Tema toko (warna, bentuk tombol, huruf judul) diatur di `src/app/globals.css`. Panel admin memakai tema terpisah lewat class `admin-root`.
- Variabel `NEXT_PUBLIC_*` ditanam saat `npm run build` — build ulang setelah mengubahnya.
- Cache Components (default Next 16) sengaja dimatikan: semua data toko diambil per request, dan `next build` tidak membutuhkan backend yang sedang hidup.
- `next lint` sudah dihapus di Next 16; gunakan `npm run lint` (ESLint CLI) dan `npm run typecheck`.

### Script

| Script                    | Fungsi                                        |
| ------------------------- | --------------------------------------------- |
| `npm run dev`             | Server dev (port 3000)                        |
| `npm run build` / `start` | Build production lalu jalankan (port 3000)    |
| `npm run lint`            | ESLint                                        |
| `npm run typecheck`       | Generate tipe route lalu `tsc --noEmit`       |

### Struktur `frontend/src`

```
app/(shop)/      beranda, katalog, detail produk, keranjang, checkout, status & cek pesanan, halaman info
app/admin/       login + (panel)/ (guard server-side via cookie admin_token): dashboard, pesanan, produk, kategori, pengiriman
components/ui/   komponen shadcn/ui (tombol pill, form field, dialog, dll.)
components/shop/ komponen toko (header, kartu produk, pemilih varian, checkout, lacak resi, tombol WhatsApp)
components/admin/ komponen panel admin (tabel pesanan, form produk, varian, gambar, input resi)
config/site.ts   konten statis toko
lib/             api-client (browser), api-server (SSR), format, validators (Zod), query-provider
store/           keranjang Zustand + persist (localStorage `cart-v1`)
```

## Deploy singkat

Lihat CONTEXT.md bab 5.5–5.7. PM2 untuk API **wajib** `exec_mode: 'fork'`, `instances: 1` (cache in-memory).
