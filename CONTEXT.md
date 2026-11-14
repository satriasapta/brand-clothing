# CONTEXT.md — MVP Website Toko Online Brand Baju

> **SINGLE SOURCE OF TRUTH.** Dokumen ini adalah acuan utama bagi AI-assisted coding (Claude Code / Antigravity) untuk membuat seluruh kode backend dan frontend. Semua keputusan teknis WAJIB mengikuti dokumen ini. Jika ada hal yang tidak diatur di sini, pilih implementasi PALING SEDERHANA yang tetap memenuhi Hard Scope, dan JANGAN menambah fitur baru.

| Metadata          | Nilai                                                |
| ----------------- | ---------------------------------------------------- |
| Nama proyek       | MVP Website Toko Online Brand Baju                   |
| Versi dokumen     | 1.0 — 5 November 2026                                |
| Target selesai    | 2 minggu (10 hari kerja)                             |
| Bahasa UI         | Bahasa Indonesia                                     |
| Bahasa kode       | Inggris (variabel, fungsi, file, tabel, kolom)       |
| Mata uang         | IDR, disimpan sebagai integer rupiah (tanpa desimal) |
| Satuan berat      | Gram, integer                                        |
| Zona waktu        | Simpan UTC di DB, tampilkan Asia/Jakarta (WIB)       |
| Model checkout    | Guest checkout (tanpa akun pembeli)                  |
| Lokasi asal kirim | Tepat 1 lokasi (dari env)                            |

---

# 1. Project Overview & Rules

## 1.1 Ringkasan Proyek

Website toko online untuk satu brand baju, berisi katalog produk bervarian (ukuran dan warna), keranjang, checkout dengan ongkir otomatis ke seluruh Indonesia (Biteship Starter: JNE, J&T, SiCepat), pembayaran Midtrans Snap, halaman status pesanan dan lacak resi, serta panel admin sederhana.

Pada MVP ini Biteship HANYA dipakai untuk 3 hal:

1. Pencarian area/kecamatan (autocomplete).
2. Cek ongkir (Rates).
3. Lacak resi (Public Tracking).

Nomor resi diinput MANUAL oleh admin setelah paket diserahkan ke kurir. Ongkir dibayar klien langsung ke kurir, bukan lewat Biteship.

## 1.2 Tech Stack

| Layer                | Teknologi                                                     | Catatan                                                               |
| -------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------- |
| Runtime              | Node.js 24 LTS                                                | Backend & frontend                                                    |
| Bahasa               | TypeScript (`strict: true`)                                   | Backend & frontend                                                    |
| Backend              | Express.js 5.x                                                | REST API, prefix `/api/v1`                                            |
| Database             | PostgreSQL 16+                                                |                                                                       |
| ORM                  | Prisma 6.x (`prisma-client-js`)                               | Pin major 6 agar schema bab 3 valid apa adanya                        |
| Validasi             | Zod                                                           | Semua body, query, params                                             |
| Cache                | `node-cache` (in-memory)                                      | Ongkir TTL 24 jam, area TTL 24 jam, tracking TTL 3 jam                |
| Auth admin           | JWT (jsonwebtoken) di cookie httpOnly + bcryptjs              | Tanpa registrasi; admin dari seed                                     |
| Upload gambar        | Multer (disk storage)                                         | Disimpan di `backend/uploads/products/`                               |
| Keamanan             | helmet, cors, express-rate-limit, cookie-parser               |                                                                       |
| Logging              | pino + pino-http                                              |                                                                       |
| HTTP client          | `fetch` bawaan Node + `AbortController` (timeout)             | Tanpa axios                                                           |
| Frontend             | Next.js (App Router, versi stabil terbaru)                    | SSR untuk SEO & preview link produk di WhatsApp/Instagram             |
| UI                   | Tailwind CSS + shadcn/ui + lucide-react                       | Toast: `sonner`                                                       |
| State keranjang      | Zustand + `persist` (localStorage)                            | TIDAK ada tabel cart di DB                                            |
| Form                 | react-hook-form + zod + @hookform/resolvers                   |                                                                       |
| Data fetching client | TanStack Query                                                | Admin & checkout                                                      |
| Pembayaran           | Midtrans Snap API (mode redirect)                             | VA, QRIS, e-wallet, kartu — sesuai metode aktif di dashboard Midtrans |
| Logistik             | Biteship API (paket Starter, bayar per request)               | Area, Rates, Public Tracking                                          |
| Deployment           | Ubuntu VPS, Nginx reverse proxy, PM2, Let's Encrypt (certbot) |                                                                       |

## 1.3 Hard Scope (WAJIB DIBUAT)

### Sisi Pembeli

- [ ] **Beranda:** banner utama (statis dari config), produk unggulan (`isFeatured`), produk terbaru.
- [ ] **Katalog:** daftar produk, filter kategori, pencarian nama, urutan (terbaru, harga termurah, harga termahal), pagination.
- [ ] **Detail produk:** galeri foto, deskripsi, pilih ukuran & warna, info stok per varian, berat (gram), harga.
- [ ] **Keranjang:** tambah, ubah jumlah, hapus; validasi ulang harga & stok ke server.
- [ ] **Checkout:** form penerima (nama, HP, email, alamat lengkap, catatan) + autocomplete kecamatan via Biteship.
- [ ] **Ongkir otomatis:** Biteship Rates untuk kurir aktif (JNE, J&T, SiCepat); pembeli memilih kurir & layanan; fallback tarif flat.
- [ ] **Pembayaran Midtrans Snap;** status pembayaran terupdate otomatis via webhook.
- [ ] **Halaman status pesanan:** status, item, ongkir, total, tombol "Bayar Sekarang" jika masih menunggu pembayaran.
- [ ] **Lacak resi:** nomor resi (tombol salin), riwayat pengiriman dari Biteship, cadangan tautan pelacakan resmi kurir.
- [ ] **Cek pesanan:** input nomor pesanan + nomor HP.
- [ ] **Halaman informasi:** Tentang Kami, Kontak, Kebijakan Pengembalian (konten statis).
- [ ] **Tombol WhatsApp** melayang di semua halaman toko.
- [ ] **Responsif** (HP, tablet, desktop), mobile-first.

### Sisi Admin

- [ ] **Login admin** (email + password). Akun dibuat via seed, tanpa registrasi.
- [ ] **CRUD kategori.**
- [ ] **CRUD produk & varian** (ukuran, warna, SKU, stok, harga khusus opsional) + upload/urutkan/hapus gambar + berat gram.
- [ ] **Pengaturan pengiriman:** aktif/nonaktifkan kurir JNE, J&T, SiCepat + atur tarif flat cadangan.
- [ ] **Kelola pesanan:** daftar (filter status, cari), detail, ubah status, Form Input Nomor Resi Manual.
- [ ] **Dashboard ringkasan:** total pesanan & total penjualan (filter rentang waktu).

## 1.4 OUT OF SCOPE (JANGAN DIBUAT / ABAIKAN)

AI DILARANG membuat hal berikut, meskipun terlihat membantu:

- ❌ Pembuatan order pengiriman / resi otomatis / cetak label via Biteship (`POST /v1/orders`, draft orders, label) — fitur paket Grow.
- ❌ Webhook Biteship.
- ❌ Sistem refund / retur otomatis (termasuk Midtrans Refund API).
- ❌ Multi-warehouse / lebih dari 1 lokasi asal pengiriman.
- ❌ Wishlist, ulasan, voucher/diskon/kode promo, poin.
- ⚠️ **Perubahan scope (11 Nov 2026, permintaan pemilik proyek):** akun pembeli (daftar, masuk, buku alamat, riwayat pesanan) SUDAH dibuat — lihat `backend/src/modules/account/` dan `backend/docs/API.md` bagian 5. Checkout tamu tetap didukung. Lupa password belum ada (tidak ada pengiriman email).
- ❌ Notifikasi email / WhatsApp otomatis.
- ❌ CMS banner & halaman informasi (konten statis di `frontend/src/config/site.ts`).
- ❌ Multi-admin dengan role/permission.
- ❌ Redis, message queue, microservice, GraphQL, Docker.
- ❌ Kurir selain `jne`, `jnt`, `sicepat`.
- ❌ Ekspor laporan (Excel/PDF) dan grafik analitik.
- ❌ Perubahan status pesanan otomatis berdasarkan data tracking (status diubah manual oleh admin).
- ❌ Multi-bahasa, multi-mata uang.

## 1.5 Aturan Wajib untuk AI Coding

1. **Patuhi scope.** Jangan menambah endpoint, tabel, kolom, halaman, atau dependency di luar dokumen ini. Jika benar-benar perlu, beri komentar `// NOTE(scope): alasan` dan pilih opsi paling minimal.
2. **Server adalah sumber kebenaran harga.** Harga, berat, ongkir, dan total SELALU dihitung ulang di backend. Jangan pernah memakai harga/ongkir/total dari client.
3. **Uang = integer rupiah** (`Int` di Prisma, `number` di TS). Dilarang float untuk uang. Tampilan memakai `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })`.
4. **Berat = integer gram.** Berat ongkir (chargeable) = total gram dibulatkan KE ATAS per 1.000 gram, minimal 1.000.
5. **Semua input divalidasi Zod** di backend. Form frontend memakai skema Zod yang setara.
6. **Secret hanya di backend.** `MIDTRANS_SERVER_KEY`, `BITESHIP_API_KEY`, `JWT_SECRET` tidak boleh ada di frontend, bundle, maupun log. Frontend TIDAK PERNAH memanggil Biteship/Midtrans API secara langsung.
7. **Endpoint Biteship yang boleh dipanggil HANYA:** `GET /v1/maps/areas`, `POST /v1/rates/couriers`, `GET /v1/trackings/{waybill_id}/couriers/{courier_code}`. Selain itu DILARANG.
8. **Stok dikurangi saat pesanan dibuat** (reservasi) di dalam transaksi Prisma dengan syarat `stock >= qty`, dan dikembalikan saat pesanan `EXPIRED`/`CANCELLED` (lihat 2.5).
9. **Webhook Midtrans wajib verifikasi `signature_key`** dan idempoten (notifikasi ganda tidak boleh mengubah stok dua kali).
10. **Format respons API seragam** (lihat 4.1). Semua error lewat middleware `errorHandler` terpusat dengan class `HttpError`.
11. **PM2 untuk API wajib `exec_mode: 'fork'`, `instances: 1`**, karena `node-cache` hanya hidup di memori satu proses. Jangan pakai cluster mode.
12. **Konvensi penamaan:** file `kebab-case`, komponen React `PascalCase`, variabel/fungsi `camelCase`, tabel DB `snake_case` (via `@@map`).
13. **Semua aturan transisi status pesanan** berada di satu file: `backend/src/utils/order-status.ts`.
14. **Tanpa data dummy di production.** Data contoh hanya lewat `prisma/seed.ts` dengan `SEED_SAMPLE_DATA=true`.
15. Gunakan `async/await`. Express 5 meneruskan error async ke error handler secara otomatis.
16. Semua fitur harus berjalan dengan **Midtrans Sandbox** dan **Biteship testing key** (`biteship_test.*`) sebelum diganti ke production key.

## 1.6 Ketentuan Integrasi & Optimasi

### 1.6.1 Biteship (Starter, bayar per request)

- Base URL `https://api.biteship.com`. Header: `Authorization: <BITESHIP_API_KEY>`, `Content-Type: application/json`. Timeout 8 detik (`BITESHIP_TIMEOUT_MS`).
- Semua pemanggilan ada di `backend/src/integrations/biteship.client.ts`.

**A. Pencarian area (kecamatan)** — `GET /v1/maps/areas?countries=ID&input={q}&type=single`

- Frontend: debounce **300 ms**, minimal **3 karakter**, batalkan request sebelumnya dengan `AbortController`.
- Backend: cache key `areas:{q.trim().toLowerCase()}`, TTL **86400 detik**. Kembalikan maksimal 10 hasil.
- Pemetaan field: `id` → `id`, `name` → `name`, `administrative_division_level_1_name` → `province`, `administrative_division_level_2_name` → `city`, `administrative_division_level_3_name` → `district`, `postal_code` → `postalCode`.
- Jika Biteship gagal → respons 503 `SHIPPING_AREA_UNAVAILABLE`. Frontend lalu menampilkan **mode isi manual** (kecamatan, kota/kabupaten, provinsi, kode pos 5 digit) agar pembeli tetap bisa checkout.

**B. Cek ongkir** — `POST /v1/rates/couriers`

- Body jika area dipilih dari autocomplete:
  ```json
  {
    "origin_area_id": "<BITESHIP_ORIGIN_AREA_ID>",
    "destination_area_id": "<destinationAreaId>",
    "couriers": "jne,jnt,sicepat",
    "items": [
      {
        "name": "Paket Pakaian",
        "value": 350000,
        "weight": 2000,
        "quantity": 1
      }
    ]
  }
  ```
- Body jika mode isi manual (tanpa area id): ganti dengan `origin_postal_code` (`BITESHIP_ORIGIN_POSTAL_CODE`) dan `destination_postal_code`.
- `weight` = chargeable weight (gram). Semua item dikirim sebagai 1 paket gabungan; `value` = subtotal.
- SELALU minta ketiga kurir. Filter berdasarkan kurir aktif dilakukan SETELAH ambil dari cache, agar perubahan kurir aktif tidak membuat cache basi.
- **Cache key:** `rates:{origin}-{destination}-{chargeableWeightGram}` dengan `origin` = origin area id (atau `pc{kodepos}`), `destination` = destination area id (atau `pc{kodepos}`). TTL **86400 detik (24 jam)**.
- Yang di-cache adalah hasil yang sudah dinormalisasi (format opsi di 4.3). Hanya cache respons sukses dengan minimal 1 opsi. JANGAN cache hasil fallback.
- Normalisasi tiap `pricing[]`: `courier_code` → `courierCode`, `courier_name` → `courierName`, `courier_service_code` → `serviceCode`, `courier_service_name` → `serviceName`, `description` → `description`, `price` → `price`, `shipment_duration_range` + `shipment_duration_unit` → `etd` (contoh `"2 - 3 hari"`, unit `days` → `hari`, `hours` → `jam`; jika kosong pakai `duration`).

**C. Lacak resi** — `GET /v1/trackings/{waybill_id}/couriers/{courier_code}`

- Cache key `tracking:{courierCode}-{trackingNumber}`, TTL **10800 detik (3 jam)**.
- Cache tracking resi lama dihapus saat admin mengubah nomor resi.
- Pemetaan: `status` → `status`, `history[]` (`note`, `status`, `updated_at` → `updatedAt`), diurutkan terbaru di atas. Jika respons berisi `link`, pakai sebagai `officialTrackingUrl`; jika tidak, pakai `Courier.trackingUrl`.
- Jika Biteship gagal → tetap HTTP 200 dengan `source: "unavailable"`, `history: []`, dan `officialTrackingUrl`. Jangan cache kegagalan.

### 1.6.2 Fallback Ongkir (Tarif Flat)

Fallback aktif jika SALAH SATU terjadi saat cek ongkir: error jaringan, timeout, HTTP non-2xx, `success: false`, atau tidak ada opsi untuk kurir aktif.

- Nilai tarif flat dibaca dari `StoreSetting` (`flatShippingCost`, `flatShippingEtd`) yang diatur admin. Jika DB gagal dibaca, pakai env `FLAT_SHIPPING_COST_DEFAULT` & `FLAT_SHIPPING_ETD_DEFAULT`.
- Respons fallback berisi tepat 1 opsi: `courierCode: "flat"`, `serviceCode: "flat"`, `courierName: "Pengiriman Standar"`, `serviceName: "Tarif Flat"`.
- Pesanan dengan fallback disimpan `isFallbackShipping = true`; admin memilih kurir aktual saat input resi.
- Setiap fallback dicatat ke log level `warn` beserta penyebabnya.

### 1.6.3 Midtrans Snap

- Semua pemanggilan ada di `backend/src/integrations/midtrans.client.ts`.
- Create transaction: `POST {SNAP_BASE}/snap/v1/transactions`, header `Authorization: Basic base64(MIDTRANS_SERVER_KEY + ":")`.
  - `SNAP_BASE` = `https://app.sandbox.midtrans.com` jika `MIDTRANS_IS_PRODUCTION=false`, `https://app.midtrans.com` jika `true`.
- Payload:

  ```json
  {
    "transaction_details": {
      "order_id": "INV-20261105-7K2QX",
      "gross_amount": 280000
    },
    "item_details": [
      {
        "id": "<variantId>",
        "price": 129000,
        "quantity": 2,
        "name": "Kaos Oversize Basic - M/Hitam"
      },
      {
        "id": "SHIPPING",
        "price": 22000,
        "quantity": 1,
        "name": "Ongkir JNE Reguler"
      }
    ],
    "customer_details": {
      "first_name": "Budi Santoso",
      "email": "budi@email.com",
      "phone": "081234567890",
      "shipping_address": {
        "first_name": "Budi Santoso",
        "phone": "081234567890",
        "address": "Jl. Melati No. 10, RT 02/RW 05",
        "city": "Jakarta Selatan",
        "postal_code": "12120",
        "country_code": "IDN"
      }
    },
    "expiry": { "unit": "minutes", "duration": 1440 },
    "callbacks": {
      "finish": "https://namabrand.id/orders/INV-20261105-7K2QX?token=<accessToken>"
    }
  }
  ```

  - `order_id` = `orderNumber`. `gross_amount` = `grandTotal`.
  - `item_details.name` maksimal 50 karakter (potong jika lebih). Jumlah `price × quantity` semua baris HARUS sama dengan `gross_amount`.
  - `expiry.duration` = `PAYMENT_EXPIRY_MINUTES` (default 1440). `expiresAt` pesanan = waktu pembuatan + durasi.
  - JANGAN set `enabled_payments`; metode mengikuti yang aktif di dashboard Midtrans.

- Respons Snap: simpan `token` → `snapToken` dan `redirect_url` → `snapRedirectUrl`.
- Frontend memakai **redirect** ke `redirect_url` (tanpa snap.js popup).
- Snap dibuat SEKALI per pesanan. Tombol "Bayar Sekarang" memakai `snapRedirectUrl` yang tersimpan.
- **Notification URL** di dashboard Midtrans: `https://{DOMAIN}/api/v1/payments/midtrans-webhook`.
- **Verifikasi signature:** `sha512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)` (hex) memakai string `gross_amount` PERSIS dari payload (contoh `"280000.00"`), dibandingkan dengan `signature_key`.
- **Validasi nominal:** `Math.round(Number(gross_amount)) === order.grandTotal`. Jika tidak sama → log `error`, status tidak diubah.
- Pemetaan status: lihat tabel di 2.4.

### 1.6.4 Keamanan

- Password admin: `bcryptjs` cost 12.
- JWT HS256 di cookie `admin_token`: `httpOnly: true`, `sameSite: 'lax'`, `secure: COOKIE_SECURE`, `path: '/'`, `maxAge` 1 hari.
- Rate limit (per IP): login 5x/15 menit; `GET /shipping/areas` 60x/menit; `POST /shipping/rates` 30x/menit; `POST /orders` 10x/menit; `POST /orders/lookup` 10x/menit. Webhook tidak dibatasi.
- `app.set('trust proxy', 1)` karena di belakang Nginx.
- Upload: hanya `image/jpeg`, `image/png`, `image/webp`; maks 2 MB per file; maks 8 file per request; nama file diganti acak (`{cuid}.{ext}`).
- Halaman status pesanan publik hanya bisa diakses dengan `accessToken` (string acak 32 karakter, `crypto.randomBytes`). Nomor pesanan saja tidak cukup.
- Respons pesanan publik tidak menampilkan email; nomor HP dimasking (`0812****7890`).
- Nomor HP dinormalisasi ke format `08xxxxxxxxxx` sebelum disimpan (awalan `+62`/`62` → `0`). Validasi: `^08[0-9]{8,12}$`.

## 1.7 Urutan Pengerjaan (Target 2 Minggu)

| Hari | Pekerjaan                                                                                        |
| ---- | ------------------------------------------------------------------------------------------------ |
| 1    | Setup monorepo, Prisma schema + migrasi + seed, struktur Express, format respons & error handler |
| 2    | Auth admin, CRUD kategori, CRUD produk + varian + upload gambar (API)                            |
| 3    | Panel admin: login, layout, kategori, produk/varian/gambar (UI)                                  |
| 4    | Toko: layout, beranda, katalog, detail produk                                                    |
| 5    | Keranjang (Zustand) + `POST /cart/validate`                                                      |
| 6    | Biteship: areas + rates + cache + fallback; UI autocomplete & pilihan kurir                      |
| 7    | `POST /orders` (reservasi stok) + Midtrans Snap + halaman status pesanan                         |
| 8    | Webhook Midtrans + job expire + cek pesanan                                                      |
| 9    | Admin pesanan (status, input resi) + tracking + dashboard + pengaturan pengiriman                |
| 10   | Halaman informasi, tombol WA, QA end-to-end sandbox, deploy VPS (Nginx, PM2, SSL)                |

## 1.8 Kriteria Selesai (Acceptance)

- Pembeli dapat membeli produk end-to-end di Sandbox: pilih varian → keranjang → checkout → ongkir tampil → bayar → status berubah `PAID` otomatis via webhook.
- Cek ongkir kedua untuk tujuan & berat yang sama TIDAK memanggil Biteship (terbukti dari log cache hit).
- Saat `BITESHIP_API_KEY` sengaja dibuat salah, checkout tetap berhasil dengan tarif flat.
- Notifikasi webhook dengan signature salah ditolak 403; notifikasi ganda tidak mengubah stok dua kali.
- Pesanan yang tidak dibayar menjadi `EXPIRED` dan stoknya kembali.
- Admin dapat input resi → status `SHIPPED` → pembeli melihat resi, riwayat tracking, dan tautan resmi kurir.
- Semua halaman nyaman dipakai di layar 360 px.

---

# 2. User & Admin Flow

## 2.1 Alur Pembeli

1. **Beranda (`/`)** → lihat banner, produk unggulan, produk terbaru → klik produk.
2. **Detail produk (`/products/[slug]`)** → pilih ukuran, lalu warna (kombinasi dengan stok 0 tampil nonaktif "Habis") → atur jumlah (maks = stok varian) → "Tambah ke Keranjang".
   - Keranjang disimpan di localStorage (Zustand persist, key `cart-v1`). Item dengan `variantId` sama digabung jumlahnya.
3. **Keranjang (`/cart`)** → saat dibuka, panggil `POST /api/v1/cart/validate`.
   - Item `UNAVAILABLE`/`OUT_OF_STOCK` ditandai merah dan harus dihapus.
   - Item `QUANTITY_ADJUSTED` dikoreksi otomatis ke stok tersedia + toast info.
   - Harga di store diperbarui dari respons server.
   - Tombol "Checkout" nonaktif jika keranjang kosong atau `isValid = false`.
4. **Checkout (`/checkout`)**:
   1. Isi nama penerima, nomor HP, email, alamat lengkap (jalan, nomor rumah, RT/RW), catatan (opsional).
   2. Ketik kecamatan/kota → debounce 300 ms → `GET /api/v1/shipping/areas?q=` → pilih area dari dropdown (shadcn `Command` + `Popover`).
      - Jika endpoint mengembalikan 503 `SHIPPING_AREA_UNAVAILABLE` → tampilkan mode isi manual (kecamatan, kota/kabupaten, provinsi, kode pos).
   3. Setelah area dipilih (atau kode pos manual valid), dan setiap kali isi keranjang berubah → `POST /api/v1/shipping/rates` → tampil daftar opsi (kurir, layanan, estimasi, harga), urut termurah, dalam bentuk radio card.
      - Jika `isFallback: true`, tampil satu opsi "Pengiriman Standar" + keterangan "Kurir akan dipilihkan oleh toko".
   4. Ringkasan: subtotal, ongkir, total → tombol "Bayar Sekarang".
   5. `POST /api/v1/orders` → sukses → kosongkan keranjang → `window.location.href = redirectUrl`.
      - `OUT_OF_STOCK` (409) → arahkan ke `/cart` dengan pesan.
      - `SHIPPING_OPTION_INVALID` (422) → muat ulang ongkir, minta pembeli memilih ulang.
      - `PAYMENT_GATEWAY_ERROR` (502) → tampilkan pesan "Pembayaran sedang gangguan, coba lagi beberapa saat."
5. **Pembayaran di Midtrans** → pembeli memilih VA/QRIS/e-wallet/kartu → selesai → Midtrans redirect ke `/orders/{orderNumber}?token={accessToken}`.
6. **Status pesanan (`/orders/[orderNumber]?token=`)**:
   - `PENDING_PAYMENT`: "Menunggu Pembayaran", batas waktu (`expiresAt` WIB), tombol "Bayar Sekarang" (jika `payment.canPay`). Auto-refresh tiap 10 detik selama maksimal 2 menit, lalu tampil tombol "Perbarui Status".
   - `PAID` / `PROCESSING`: "Pesanan sedang diproses".
   - `SHIPPED`: kurir, nomor resi + tombol salin, timeline tracking (`GET /api/v1/orders/{orderNumber}/tracking?token=`), tombol "Lacak di situs resmi {kurir}".
   - `COMPLETED`, `EXPIRED`, `CANCELLED`: tampil status final.
7. **Cek pesanan (`/orders/lookup`)**: input nomor pesanan + nomor HP → `POST /api/v1/orders/lookup` → redirect ke halaman status dengan token.
8. **Tombol WhatsApp** (semua halaman toko) → `https://wa.me/{NEXT_PUBLIC_WHATSAPP_NUMBER}?text={encodeURIComponent(teks)}`.
   - Default: "Halo, saya ingin bertanya tentang produk {siteName}."
   - Di detail produk: menyertakan nama produk. Di halaman pesanan: menyertakan nomor pesanan.

## 2.2 Alur Pembayaran (Webhook Midtrans)

1. Midtrans mengirim `POST /api/v1/payments/midtrans-webhook`.
2. Hitung signature, simpan payload mentah ke `PaymentNotification` (dengan `signatureValid`).
3. Signature tidak valid → 403 `INVALID_SIGNATURE`, selesai.
4. Cari pesanan dengan `orderNumber = order_id`. Tidak ada → 404.
5. Cek nominal `gross_amount` vs `grandTotal`. Tidak sama → log `error`, respons 200, status tidak diubah.
6. Petakan `transaction_status` (tabel 2.4) ke status target.
7. Jika status target sama dengan status sekarang, atau transisi tidak diizinkan → abaikan (idempoten), respons 200.
8. Jalankan transisi di dalam `prisma.$transaction`: update status, simpan `paymentType`, `midtransTransactionId`, `midtransTransactionStatus`, `paidAt` (untuk PAID), kembalikan stok (untuk EXPIRED/CANCELLED), tulis `OrderStatusHistory` dengan `source: WEBHOOK`.
9. Respons `200 { "success": true }`.

## 2.3 Alur Admin

1. **Login (`/admin/login`)** → `POST /api/v1/admin/auth/login` → cookie `admin_token` → redirect `/admin`.
   - Halaman `/admin/*` (kecuali login) dijaga di server layout `app/admin/(panel)/layout.tsx`: baca cookie, panggil `GET /admin/auth/me` (teruskan cookie); 401 → `redirect('/admin/login')`.
2. **Dashboard (`/admin`)**: kartu Total Pesanan, Total Penjualan, Perlu Diproses (PAID + PROCESSING), Menunggu Pembayaran; filter rentang `Hari ini / 7 hari / 30 hari / Semua`; tabel 5 pesanan terbaru.
3. **Kategori (`/admin/categories`)**: tabel + dialog tambah/ubah. Hapus ditolak (409) jika kategori masih punya produk.
4. **Produk (`/admin/products`)**: tabel (gambar utama, nama, kategori, harga, total stok, aktif, unggulan) + cari + filter kategori + pagination.
   - **Tambah/ubah produk** (`/admin/products/new`, `/admin/products/[id]`): nama, slug (otomatis dari nama, bisa diubah), kategori, deskripsi, harga, berat (gram), unggulan, aktif.
   - **Varian:** tabel inline (ukuran, warna, SKU, stok, harga khusus opsional, aktif). Minimal 1 varian saat membuat produk.
   - **Gambar:** upload banyak, urutkan (tombol naik/turun), hapus. Gambar urutan pertama = gambar utama.
   - Hapus produk/varian ditolak (409) jika sudah pernah dipesan → UI menyarankan "Nonaktifkan".
5. **Pengaturan Pengiriman (`/admin/settings/shipping`)**: switch aktif/nonaktif JNE, J&T, SiCepat (minimal 1 aktif) + input tarif flat cadangan (Rp) dan estimasi (teks, contoh "2-5 hari").
6. **Pesanan (`/admin/orders`)**: tabel (no. pesanan, tanggal, pembeli, total, kurir, status badge) + filter status + cari (no. pesanan / nama / HP) + pagination.
   - **Detail (`/admin/orders/[id]`)**: data penerima, alamat & area, item, subtotal, ongkir, total, kurir/layanan (badge "Fallback" bila tarif flat), info pembayaran, riwayat status, catatan pembeli.
   - **Alur kerja harian:**
     1. Pesanan `PAID` → klik "Proses" → `PROCESSING`.
     2. Admin mengemas paket, menyerahkan ke kurir (drop-off/pickup), membayar ongkir langsung ke kurir.
     3. Isi **Form Input Resi**: kurir (default = kurir pesanan; WAJIB dipilih jika pesanan fallback) + nomor resi → simpan → status otomatis `SHIPPED`.
     4. Paket diterima → klik "Selesai" → `COMPLETED`.
   - **Batal:** admin dapat membatalkan `PENDING_PAYMENT`, `PAID`, `PROCESSING` lewat dialog konfirmasi. Untuk pesanan yang sudah dibayar tampil peringatan: "Pengembalian dana dilakukan manual di luar sistem." Stok dikembalikan.
   - Nomor resi boleh dikoreksi selama status `SHIPPED` (cache tracking resi lama dihapus).

## 2.4 State Machine Status Pesanan

| Dari                 | Ke                | Pemicu                                                            | Efek samping                                                                 |
| -------------------- | ----------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| —                    | `PENDING_PAYMENT` | `POST /orders`                                                    | Stok dikurangi (reservasi)                                                   |
| `PENDING_PAYMENT`    | `PAID`            | Webhook `settlement`, atau `capture` + `fraud_status=accept`      | Set `paidAt`                                                                 |
| `PENDING_PAYMENT`    | `EXPIRED`         | Webhook `expire` / job expire                                     | Stok dikembalikan                                                            |
| `PENDING_PAYMENT`    | `CANCELLED`       | Webhook `deny`/`cancel`/`failure`, admin, atau gagal membuat Snap | Stok dikembalikan, set `cancelledAt`                                         |
| `EXPIRED`            | `PAID`            | Webhook `settlement` terlambat (kasus langka)                     | Stok dikurangi lagi tanpa syarat (boleh minus), log `warn` untuk dicek admin |
| `PAID`               | `PROCESSING`      | Admin                                                             | —                                                                            |
| `PAID`, `PROCESSING` | `SHIPPED`         | Admin input resi                                                  | Set `trackingNumber`, `trackingCourierCode`, `shippedAt`                     |
| `SHIPPED`            | `COMPLETED`       | Admin                                                             | Set `completedAt`                                                            |
| `PAID`, `PROCESSING` | `CANCELLED`       | Admin                                                             | Stok dikembalikan, refund manual di luar sistem                              |

Transisi di luar tabel ditolak dengan `INVALID_STATUS_TRANSITION` (422).

**Pemetaan webhook Midtrans:**

| `transaction_status`                                           | Kondisi                    | Status pesanan                                  |
| -------------------------------------------------------------- | -------------------------- | ----------------------------------------------- |
| `settlement`                                                   | —                          | `PAID`                                          |
| `capture`                                                      | `fraud_status = accept`    | `PAID`                                          |
| `capture`                                                      | `fraud_status = challenge` | Tetap `PENDING_PAYMENT`, log `warn`             |
| `pending`                                                      | —                          | Tetap `PENDING_PAYMENT`, simpan `paymentType`   |
| `deny`, `cancel`, `failure`                                    | —                          | `CANCELLED`                                     |
| `expire`                                                       | —                          | `EXPIRED`                                       |
| `refund`, `partial_refund`, `chargeback`, `partial_chargeback` | —                          | Tidak mengubah status, hanya log (out of scope) |

**Label status (Bahasa Indonesia):** `PENDING_PAYMENT` = Menunggu Pembayaran, `PAID` = Dibayar, `PROCESSING` = Diproses, `SHIPPED` = Dikirim, `COMPLETED` = Selesai, `EXPIRED` = Kedaluwarsa, `CANCELLED` = Dibatalkan.

## 2.5 Reservasi Stok & Job Expire

- **Kurangi stok:** `prisma.productVariant.updateMany({ where: { id, isActive: true, stock: { gte: qty } }, data: { stock: { decrement: qty } } })`. Jika `count === 0` → batalkan transaksi → `OUT_OF_STOCK` (409) dengan `details` berisi `variantId`.
- **Kembalikan stok:** `increment` sesuai `OrderItem.quantity`, hanya terjadi di dalam fungsi transisi ke `EXPIRED`/`CANCELLED` (dijamin sekali karena transisi idempoten).
- Jika pembuatan Snap gagal setelah pesanan dibuat → pesanan `CANCELLED` (`source: SYSTEM`) + stok dikembalikan → respons 502 `PAYMENT_GATEWAY_ERROR`.
- **Job expire** (`src/jobs/expire-pending-orders.job.ts`): `setInterval` tiap 15 menit, dimulai dari `server.ts`. Ambil pesanan `PENDING_PAYMENT` dengan `expiresAt < now() - 15 menit` → transisi ke `EXPIRED` (`source: JOB`) + kembalikan stok. Ini menangani pembeli yang tidak pernah memilih metode pembayaran (Midtrans tidak mengirim notifikasi untuk kasus itu).

## 2.6 Alur Ongkir di Backend

```
POST /shipping/rates  (dan dipakai ulang oleh POST /orders)
 → validasi items, ambil varian aktif dari DB
 → totalWeightGram      = Σ(product.weightGram × quantity)
 → chargeableWeightGram = max(1000, ceil(totalWeightGram / 1000) × 1000)
 → key = rates:{origin}-{destination}-{chargeableWeightGram}
 → cache hit?  ya    → pakai hasil cache
               tidak → panggil Biteship (jne,jnt,sicepat) → normalisasi → simpan cache (jika ≥ 1 opsi)
 → filter opsi berdasarkan Courier.isActive
 → kosong / Biteship gagal → fallback tarif flat (isFallback: true)
 → urutkan berdasarkan harga termurah
```

Fungsi service tunggal: `getShippingOptions({ destinationAreaId?, destinationPostalCode?, items })` di `modules/shipping/shipping.service.ts`. `POST /orders` memanggil fungsi yang SAMA lalu mencocokkan `courierCode` + `serviceCode` pilihan pembeli. Tidak ditemukan → 422 `SHIPPING_OPTION_INVALID`.

## 2.7 Alur `POST /orders` (Checkout)

1. Validasi body dengan Zod; normalisasi nomor HP.
2. Ambil varian (aktif, produk aktif) beserta produk; hitung harga efektif (`priceOverride ?? product.price`), subtotal, berat.
3. `getShippingOptions(...)` → cari opsi terpilih → tentukan `shippingCost`, `isFallbackShipping`.
4. `grandTotal = subtotal + shippingCost`.
5. `prisma.$transaction`: kurangi stok (2.5) → buat `Order` + `OrderItem` (snapshot) + `OrderStatusHistory` (`toStatus: PENDING_PAYMENT`, `source: SYSTEM`).
6. Di luar transaksi: buat Snap (1.6.3) → simpan `snapToken`, `snapRedirectUrl`.
   - Gagal → transisi `CANCELLED` + kembalikan stok → 502.
7. Respons 201 `{ orderNumber, accessToken, grandTotal, redirectUrl, expiresAt }`.

**Format nomor pesanan:** `INV-{YYYYMMDD WIB}-{5 karakter acak A-Z0-9}`, contoh `INV-20261105-7K2QX`. Ulangi generate jika bentrok (unique constraint).

---

# 3. Database Schema (Prisma Format Complete)

File: `backend/prisma/schema.prisma`

```prisma
// =============================================================
// MVP Toko Online Brand Baju — Prisma Schema (Prisma 6.x)
// Uang  : Int (rupiah, tanpa desimal)
// Berat : Int (gram)
// Waktu : DateTime (UTC)
// =============================================================

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ---------------------------------------------------------------
// ENUMS
// ---------------------------------------------------------------

enum OrderStatus {
  PENDING_PAYMENT
  PAID
  PROCESSING
  SHIPPED
  COMPLETED
  EXPIRED
  CANCELLED
}

enum StatusChangeSource {
  SYSTEM  // checkout / kegagalan sistem
  WEBHOOK // notifikasi Midtrans
  ADMIN   // aksi admin
  JOB     // job expire otomatis
}

// ---------------------------------------------------------------
// ADMIN
// ---------------------------------------------------------------

model Admin {
  id           String    @id @default(cuid())
  email        String    @unique
  passwordHash String
  name         String
  lastLoginAt  DateTime?
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  @@map("admins")
}

// ---------------------------------------------------------------
// KATALOG
// ---------------------------------------------------------------

model Category {
  id        String    @id @default(cuid())
  name      String
  slug      String    @unique
  sortOrder Int       @default(0)
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt

  products  Product[]

  @@map("categories")
}

model Product {
  id          String           @id @default(cuid())
  categoryId  String
  name        String
  slug        String           @unique
  description String           @db.Text
  price       Int              // harga dasar (rupiah)
  weightGram  Int              // berat per pcs (gram)
  isFeatured  Boolean          @default(false)
  isActive    Boolean          @default(true)
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt

  category    Category         @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  images      ProductImage[]
  variants    ProductVariant[]
  orderItems  OrderItem[]

  @@index([categoryId])
  @@index([isActive, isFeatured])
  @@index([createdAt])
  @@map("products")
}

model ProductImage {
  id        String   @id @default(cuid())
  productId String
  url       String   // path relatif, contoh: /uploads/products/clx123abc.webp
  alt       String?
  sortOrder Int      @default(0) // 0 = gambar utama
  createdAt DateTime @default(now())

  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@index([productId, sortOrder])
  @@map("product_images")
}

model ProductVariant {
  id            String      @id @default(cuid())
  productId     String
  size          String      // contoh: S, M, L, XL, XXL, All Size
  color         String      // contoh: Hitam, Putih, Navy
  sku           String?     @unique
  stock         Int         @default(0)
  priceOverride Int?        // null = pakai Product.price
  isActive      Boolean     @default(true)
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt

  product       Product     @relation(fields: [productId], references: [id], onDelete: Cascade)
  orderItems    OrderItem[]

  @@unique([productId, size, color])
  @@index([productId])
  @@map("product_variants")
}

// ---------------------------------------------------------------
// PENGATURAN PENGIRIMAN
// ---------------------------------------------------------------

model Courier {
  id          String   @id @default(cuid())
  code        String   @unique // jne | jnt | sicepat
  name        String           // JNE | J&T Express | SiCepat
  isActive    Boolean  @default(true)
  trackingUrl String           // tautan pelacakan resmi kurir (cadangan)
  sortOrder   Int      @default(0)
  updatedAt   DateTime @updatedAt

  @@map("couriers")
}

model StoreSetting {
  id               Int      @id @default(1) // singleton: selalu 1 baris dengan id = 1
  flatShippingCost Int      @default(25000)
  flatShippingEtd  String   @default("2-5 hari")
  updatedAt        DateTime @updatedAt

  @@map("store_settings")
}

// ---------------------------------------------------------------
// PESANAN
// ---------------------------------------------------------------

model Order {
  id                        String      @id @default(cuid())
  orderNumber               String      @unique // = order_id Midtrans, contoh INV-20261105-7K2QX
  accessToken               String      @unique // token acak 32 karakter untuk halaman status publik
  status                    OrderStatus @default(PENDING_PAYMENT)

  // Penerima
  customerName              String
  customerPhone             String      // dinormalisasi: 08xxxxxxxxxx
  customerEmail             String
  shippingAddress           String      // jalan, nomor rumah, RT/RW
  destinationAreaId         String?     // area id Biteship (null jika mode isi manual)
  destinationAreaLabel      String      // contoh: "Kebayoran Baru, Jakarta Selatan, DKI Jakarta. 12120"
  destinationPostalCode     String?
  notes                     String?

  // Pengiriman (dipilih pembeli saat checkout)
  courierCode               String      // jne | jnt | sicepat | flat
  courierName               String
  courierServiceCode        String
  courierServiceName        String
  shippingEtd               String?
  isFallbackShipping        Boolean     @default(false)
  totalWeightGram           Int
  chargeableWeightGram      Int

  // Nominal (rupiah)
  subtotal                  Int
  shippingCost              Int
  grandTotal                Int

  // Midtrans
  snapToken                 String?
  snapRedirectUrl           String?
  paymentType               String?     // bank_transfer, qris, gopay, shopeepay, credit_card, dst.
  midtransTransactionId     String?
  midtransTransactionStatus String?
  expiresAt                 DateTime    // batas waktu pembayaran
  paidAt                    DateTime?

  // Resi (input manual admin)
  trackingNumber            String?
  trackingCourierCode       String?     // kurir aktual: jne | jnt | sicepat
  shippedAt                 DateTime?
  completedAt               DateTime?
  cancelledAt               DateTime?
  adminNote                 String?

  createdAt                 DateTime    @default(now())
  updatedAt                 DateTime    @updatedAt

  items                     OrderItem[]
  statusHistory             OrderStatusHistory[]
  paymentNotifications      PaymentNotification[]

  @@index([status])
  @@index([createdAt])
  @@index([customerPhone])
  @@index([status, expiresAt])
  @@map("orders")
}

model OrderItem {
  id           String         @id @default(cuid())
  orderId      String
  productId    String
  variantId    String

  // Snapshot saat checkout (tidak ikut berubah walau produk diedit)
  productName  String
  variantSize  String
  variantColor String
  sku          String?
  imageUrl     String?
  unitPrice    Int
  weightGram   Int
  quantity     Int
  lineTotal    Int

  order        Order          @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product      Product        @relation(fields: [productId], references: [id], onDelete: Restrict)
  variant      ProductVariant @relation(fields: [variantId], references: [id], onDelete: Restrict)

  @@index([orderId])
  @@index([productId])
  @@index([variantId])
  @@map("order_items")
}

model OrderStatusHistory {
  id         String             @id @default(cuid())
  orderId    String
  fromStatus OrderStatus?
  toStatus   OrderStatus
  source     StatusChangeSource
  note       String?
  createdAt  DateTime           @default(now())

  order      Order              @relation(fields: [orderId], references: [id], onDelete: Cascade)

  @@index([orderId, createdAt])
  @@map("order_status_histories")
}

model PaymentNotification {
  id                String   @id @default(cuid())
  orderId           String?
  orderNumber       String
  transactionStatus String
  fraudStatus       String?
  statusCode        String
  grossAmount       String
  signatureValid    Boolean
  payload           Json
  createdAt         DateTime @default(now())

  order             Order?   @relation(fields: [orderId], references: [id], onDelete: SetNull)

  @@index([orderNumber])
  @@map("payment_notifications")
}
```

### 3.1 Seed (`backend/prisma/seed.ts`)

Seed harus idempoten (pakai `upsert`):

1. **Admin** dari env `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` (di-hash bcryptjs), `ADMIN_SEED_NAME`.
2. **Courier:**

   | code      | name        | trackingUrl                              | sortOrder |
   | --------- | ----------- | ---------------------------------------- | --------- |
   | `jne`     | JNE         | `https://www.jne.co.id/tracking-package` | 1         |
   | `jnt`     | J&T Express | `https://jet.co.id/track`                | 2         |
   | `sicepat` | SiCepat     | `https://www.sicepat.com/checkAwb`       | 3         |

   > Verifikasi ketiga URL di atas sebelum go-live. URL tidak diedit lewat UI admin.

3. **StoreSetting** `id = 1` dengan nilai dari `FLAT_SHIPPING_COST_DEFAULT` dan `FLAT_SHIPPING_ETD_DEFAULT`.
4. **Data contoh** (hanya jika `SEED_SAMPLE_DATA=true`): 2 kategori (Kaos, Kemeja), 4 produk, masing-masing 3–6 varian.

### 3.2 Aturan Data Tambahan

- Harga efektif varian = `priceOverride ?? product.price`.
- Produk tampil di toko jika `isActive = true` dan punya minimal 1 varian `isActive = true`. Produk dengan semua stok 0 tetap tampil dengan label "Habis".
- Slug: huruf kecil, angka, tanda hubung (`^[a-z0-9]+(?:-[a-z0-9]+)*$`), dibuat otomatis dari nama jika kosong; bentrok → 409 `CONFLICT`.
- Saat menghapus gambar, file fisik di `uploads/products/` ikut dihapus.

---

# 4. API Endpoints Specification (REST API)

## 4.1 Konvensi Umum

- Base URL: `/api/v1`. Content type JSON (kecuali upload: `multipart/form-data`).
- Tanggal: ISO 8601 UTC (`2026-11-05T07:19:00.000Z`). Frontend mengonversi ke WIB.
- **Respons sukses:**
  ```json
  { "success": true, "data": {} }
  ```
- **Respons list berhalaman:**
  ```json
  {
    "success": true,
    "data": [],
    "meta": { "page": 1, "limit": 12, "total": 40, "totalPages": 4 }
  }
  ```
- **Respons error:**
  ```json
  {
    "success": false,
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Data tidak valid",
      "details": [
        { "path": "customer.phone", "message": "Nomor HP tidak valid" }
      ]
    }
  }
  ```
- Pagination query: `page` (default 1), `limit` (default 12, maks 50).
- Auth admin: cookie `admin_token`. Tanpa cookie/token tidak valid → 401 `UNAUTHORIZED`.

**Kode error:**

| HTTP | `code`                      | Keterangan                                             |
| ---- | --------------------------- | ------------------------------------------------------ |
| 400  | `VALIDATION_ERROR`          | Input tidak lolos Zod                                  |
| 401  | `UNAUTHORIZED`              | Belum login / token tidak valid                        |
| 401  | `INVALID_CREDENTIALS`       | Email/password salah                                   |
| 403  | `INVALID_SIGNATURE`         | Signature webhook Midtrans salah                       |
| 404  | `NOT_FOUND`                 | Data tidak ditemukan / token pesanan salah             |
| 409  | `CONFLICT`                  | Slug/SKU duplikat, data masih dipakai                  |
| 409  | `OUT_OF_STOCK`              | Stok tidak cukup saat checkout                         |
| 422  | `SHIPPING_OPTION_INVALID`   | Opsi kurir/layanan tidak tersedia lagi                 |
| 422  | `INVALID_STATUS_TRANSITION` | Transisi status tidak diizinkan                        |
| 422  | `LAST_ACTIVE_COURIER`       | Tidak boleh menonaktifkan kurir aktif terakhir         |
| 429  | `RATE_LIMITED`              | Terlalu banyak request                                 |
| 502  | `PAYMENT_GATEWAY_ERROR`     | Gagal membuat transaksi Midtrans                       |
| 503  | `SHIPPING_AREA_UNAVAILABLE` | Pencarian area Biteship gagal                          |
| 500  | `INTERNAL_ERROR`            | Error tak terduga (pesan generik, detail hanya di log) |

## 4.2 Ringkasan Endpoint

### Publik

| Method | Path                            | Deskripsi                                           |
| ------ | ------------------------------- | --------------------------------------------------- |
| GET    | `/health`                       | Cek server & koneksi DB                             |
| GET    | `/categories`                   | Daftar kategori                                     |
| GET    | `/products`                     | Daftar produk (filter, cari, urut, pagination)      |
| GET    | `/products/:slug`               | Detail produk                                       |
| POST   | `/cart/validate`                | Validasi harga & stok isi keranjang                 |
| GET    | `/shipping/areas`               | Autocomplete kecamatan (Biteship, cache 24 jam)     |
| POST   | `/shipping/rates`               | Opsi ongkir (Biteship, cache 24 jam, fallback flat) |
| POST   | `/orders`                       | Buat pesanan + transaksi Midtrans Snap              |
| POST   | `/orders/lookup`                | Cari pesanan via nomor pesanan + HP                 |
| GET    | `/orders/:orderNumber`          | Detail pesanan publik (wajib `?token=`)             |
| GET    | `/orders/:orderNumber/tracking` | Lacak resi (wajib `?token=`, cache 3 jam)           |
| POST   | `/payments/midtrans-webhook`    | Notifikasi pembayaran Midtrans                      |

### Admin (wajib cookie `admin_token`, kecuali login)

| Method | Path                               | Deskripsi                                      |
| ------ | ---------------------------------- | ---------------------------------------------- |
| POST   | `/admin/auth/login`                | Login, set cookie                              |
| POST   | `/admin/auth/logout`               | Hapus cookie                                   |
| GET    | `/admin/auth/me`                   | Data admin yang login                          |
| GET    | `/admin/dashboard/summary`         | Ringkasan penjualan                            |
| GET    | `/admin/categories`                | Daftar kategori + jumlah produk                |
| POST   | `/admin/categories`                | Tambah kategori                                |
| PATCH  | `/admin/categories/:id`            | Ubah kategori                                  |
| DELETE | `/admin/categories/:id`            | Hapus kategori (409 jika ada produk)           |
| GET    | `/admin/products`                  | Daftar produk                                  |
| GET    | `/admin/products/:id`              | Detail produk + varian + gambar                |
| POST   | `/admin/products`                  | Tambah produk + varian awal                    |
| PATCH  | `/admin/products/:id`              | Ubah data produk                               |
| DELETE | `/admin/products/:id`              | Hapus produk (409 jika pernah dipesan)         |
| POST   | `/admin/products/:id/variants`     | Tambah varian                                  |
| PATCH  | `/admin/variants/:variantId`       | Ubah varian (stok, harga, dll.)                |
| DELETE | `/admin/variants/:variantId`       | Hapus varian (409 jika pernah dipesan)         |
| POST   | `/admin/products/:id/images`       | Upload gambar (multipart, field `images`)      |
| PATCH  | `/admin/products/:id/images/order` | Urutkan gambar                                 |
| DELETE | `/admin/images/:imageId`           | Hapus gambar + file fisik                      |
| GET    | `/admin/couriers`                  | Daftar kurir                                   |
| PATCH  | `/admin/couriers/:code`            | Aktif/nonaktifkan kurir                        |
| GET    | `/admin/settings/shipping`         | Ambil tarif flat cadangan                      |
| PATCH  | `/admin/settings/shipping`         | Ubah tarif flat cadangan                       |
| GET    | `/admin/orders`                    | Daftar pesanan                                 |
| GET    | `/admin/orders/:id`                | Detail pesanan                                 |
| PATCH  | `/admin/orders/:id/status`         | Ubah status (PROCESSING, COMPLETED, CANCELLED) |
| PATCH  | `/admin/orders/:id/tracking`       | Input/koreksi resi → `SHIPPED`                 |

## 4.3 Detail Endpoint Publik

### `GET /health`

Respons 200: `{ "success": true, "data": { "status": "ok", "db": "ok", "time": "..." } }`

### `GET /categories`

Respons 200 `data`: `[{ "id": "...", "name": "Kaos", "slug": "kaos" }]` (urut `sortOrder`, lalu `name`).

### `GET /products`

Query:
| Param | Tipe | Keterangan |
|---|---|---|
| `category` | string | Slug kategori |
| `search` | string | Cari di nama (case-insensitive), maks 100 karakter |
| `featured` | `true` | Hanya produk unggulan |
| `sort` | `newest` \| `price_asc` \| `price_desc` | Default `newest`; urut harga memakai `Product.price` |
| `page`, `limit` | number | Pagination |

Respons 200 `data[]` (ProductSummary):

```json
{
  "id": "clx1...",
  "name": "Kaos Oversize Basic",
  "slug": "kaos-oversize-basic",
  "category": { "name": "Kaos", "slug": "kaos" },
  "price": 129000,
  "priceMax": 139000,
  "imageUrl": "/uploads/products/clx9abc.webp",
  "isFeatured": true,
  "inStock": true
}
```

`price` = harga efektif termurah dari varian aktif, `priceMax` = termahal. Beranda memakai `?featured=true&limit=8` dan `?sort=newest&limit=8`.

### `GET /products/:slug`

Respons 200 `data`:

```json
{
  "id": "clx1...",
  "name": "Kaos Oversize Basic",
  "slug": "kaos-oversize-basic",
  "description": "Bahan cotton combed 24s, potongan oversize.",
  "category": { "name": "Kaos", "slug": "kaos" },
  "price": 129000,
  "weightGram": 250,
  "isFeatured": true,
  "images": [
    {
      "id": "img1",
      "url": "/uploads/products/clx9abc.webp",
      "alt": "Tampak depan"
    }
  ],
  "variants": [
    {
      "id": "var1",
      "size": "M",
      "color": "Hitam",
      "sku": "KOB-M-HTM",
      "stock": 12,
      "price": 129000
    },
    {
      "id": "var2",
      "size": "XXL",
      "color": "Hitam",
      "sku": "KOB-XXL-HTM",
      "stock": 0,
      "price": 139000
    }
  ],
  "sizes": ["M", "XXL"],
  "colors": ["Hitam"]
}
```

Hanya varian aktif. Produk nonaktif/tidak ada → 404.

### `POST /cart/validate`

Request:

```json
{ "items": [{ "variantId": "var1", "quantity": 3 }] }
```

Validasi: 1–50 item, `quantity` 1–99.

Respons 200 `data`:

```json
{
  "items": [
    {
      "variantId": "var1",
      "productId": "clx1...",
      "productName": "Kaos Oversize Basic",
      "slug": "kaos-oversize-basic",
      "size": "M",
      "color": "Hitam",
      "imageUrl": "/uploads/products/clx9abc.webp",
      "unitPrice": 129000,
      "weightGram": 250,
      "requestedQuantity": 3,
      "quantity": 2,
      "stock": 2,
      "lineTotal": 258000,
      "status": "QUANTITY_ADJUSTED"
    }
  ],
  "subtotal": 258000,
  "totalWeightGram": 500,
  "isValid": false
}
```

`status`: `OK` | `QUANTITY_ADJUSTED` | `OUT_OF_STOCK` | `UNAVAILABLE`. `isValid = true` hanya jika semua item `OK`. Item `OUT_OF_STOCK`/`UNAVAILABLE` tidak dihitung ke subtotal.

### `GET /shipping/areas?q=kebayoran`

`q` wajib, 3–50 karakter. Respons 200 `data` (maks 10):

```json
[
  {
    "id": "IDNP6IDNC148IDND836",
    "name": "Kebayoran Baru, Jakarta Selatan, DKI Jakarta. 12120",
    "district": "Kebayoran Baru",
    "city": "Jakarta Selatan",
    "province": "DKI Jakarta",
    "postalCode": "12120"
  }
]
```

Biteship gagal → 503 `SHIPPING_AREA_UNAVAILABLE`.

### `POST /shipping/rates`

Request (salah satu dari `destinationAreaId` atau `destinationPostalCode` wajib diisi):

```json
{
  "destinationAreaId": "IDNP6IDNC148IDND836",
  "destinationPostalCode": null,
  "items": [{ "variantId": "var1", "quantity": 2 }]
}
```

Respons 200 `data`:

```json
{
  "isFallback": false,
  "totalWeightGram": 1350,
  "chargeableWeightGram": 2000,
  "options": [
    {
      "courierCode": "jne",
      "courierName": "JNE",
      "serviceCode": "reg",
      "serviceName": "Reguler",
      "description": "Layanan reguler",
      "etd": "2 - 3 hari",
      "price": 22000
    }
  ]
}
```

Respons fallback:

```json
{
  "isFallback": true,
  "totalWeightGram": 1350,
  "chargeableWeightGram": 2000,
  "options": [
    {
      "courierCode": "flat",
      "courierName": "Pengiriman Standar",
      "serviceCode": "flat",
      "serviceName": "Tarif Flat",
      "description": "Kurir akan dipilihkan oleh toko",
      "etd": "2-5 hari",
      "price": 25000
    }
  ]
}
```

### `POST /orders`

Request:

```json
{
  "customer": {
    "name": "Budi Santoso",
    "phone": "081234567890",
    "email": "budi@email.com"
  },
  "shipping": {
    "address": "Jl. Melati No. 10, RT 02/RW 05",
    "areaId": "IDNP6IDNC148IDND836",
    "areaLabel": "Kebayoran Baru, Jakarta Selatan, DKI Jakarta. 12120",
    "postalCode": "12120",
    "city": "Jakarta Selatan",
    "courierCode": "jne",
    "serviceCode": "reg"
  },
  "notes": "Tolong dibungkus rapi",
  "items": [{ "variantId": "var1", "quantity": 2 }]
}
```

Validasi: `name` 3–100; `phone` sesuai 1.6.4; `email` valid; `address` 10–300; `areaId` opsional (wajib jika `postalCode` kosong); `postalCode` 5 digit jika diisi; `notes` maks 300; `items` 1–50.

Respons 201 `data`:

```json
{
  "orderNumber": "INV-20261105-7K2QX",
  "accessToken": "f3a9c1...32char",
  "grandTotal": 280000,
  "redirectUrl": "https://app.sandbox.midtrans.com/snap/v4/redirection/abc123",
  "expiresAt": "2026-11-06T07:19:00.000Z"
}
```

Error: 400 `VALIDATION_ERROR`, 409 `OUT_OF_STOCK` (`details: [{ "variantId": "var1", "available": 1 }]`), 422 `SHIPPING_OPTION_INVALID`, 502 `PAYMENT_GATEWAY_ERROR`.

### `POST /orders/lookup`

Request: `{ "orderNumber": "INV-20261105-7K2QX", "phone": "081234567890" }`
Respons 200 `data`: `{ "orderNumber": "INV-20261105-7K2QX", "accessToken": "f3a9c1..." }`
Tidak cocok → 404 `NOT_FOUND` dengan pesan sama ("Pesanan tidak ditemukan") untuk semua kasus.

### `GET /orders/:orderNumber?token={accessToken}`

Token salah/tidak ada → 404. Respons 200 `data`:

```json
{
  "orderNumber": "INV-20261105-7K2QX",
  "status": "SHIPPED",
  "statusLabel": "Dikirim",
  "createdAt": "2026-11-05T07:19:00.000Z",
  "expiresAt": "2026-11-06T07:19:00.000Z",
  "paidAt": "2026-11-05T07:25:00.000Z",
  "customer": { "name": "Budi Santoso", "phoneMasked": "0812****7890" },
  "shipping": {
    "address": "Jl. Melati No. 10, RT 02/RW 05",
    "areaLabel": "Kebayoran Baru, Jakarta Selatan, DKI Jakarta. 12120",
    "courierName": "JNE",
    "serviceName": "Reguler",
    "etd": "2 - 3 hari",
    "isFallback": false,
    "trackingNumber": "JNE1234567890",
    "trackingCourierCode": "jne",
    "trackingCourierName": "JNE",
    "officialTrackingUrl": "https://www.jne.co.id/tracking-package"
  },
  "items": [
    {
      "productName": "Kaos Oversize Basic",
      "size": "M",
      "color": "Hitam",
      "imageUrl": "/uploads/products/clx9abc.webp",
      "unitPrice": 129000,
      "quantity": 2,
      "lineTotal": 258000
    }
  ],
  "subtotal": 258000,
  "shippingCost": 22000,
  "grandTotal": 280000,
  "payment": {
    "paymentType": "qris",
    "canPay": false,
    "redirectUrl": null
  }
}
```

`canPay = status === PENDING_PAYMENT && now < expiresAt`. `redirectUrl` hanya diisi jika `canPay`.

### `GET /orders/:orderNumber/tracking?token={accessToken}`

Token salah → 404. Resi belum ada → 404 `NOT_FOUND` ("Resi belum tersedia"). Respons 200 `data`:

```json
{
  "trackingNumber": "JNE1234567890",
  "courierCode": "jne",
  "courierName": "JNE",
  "source": "biteship",
  "status": "delivered",
  "history": [
    {
      "note": "Paket diterima oleh BUDI",
      "status": "delivered",
      "updatedAt": "2026-11-07T03:10:00.000Z"
    },
    {
      "note": "Paket dibawa kurir",
      "status": "dropping_off",
      "updatedAt": "2026-11-07T01:00:00.000Z"
    }
  ],
  "officialTrackingUrl": "https://www.jne.co.id/tracking-package",
  "fetchedAt": "2026-11-07T04:00:00.000Z"
}
```

Biteship gagal → `source: "unavailable"`, `status: null`, `history: []`, tetap HTTP 200.

### `POST /payments/midtrans-webhook`

- Tanpa auth & tanpa rate limit. Body = JSON notifikasi Midtrans (field yang dipakai: `order_id`, `status_code`, `gross_amount`, `signature_key`, `transaction_status`, `fraud_status`, `payment_type`, `transaction_id`).
- Proses sesuai 2.2.
- Respons: 200 `{ "success": true }`; 403 `INVALID_SIGNATURE`; 404 `NOT_FOUND`.

## 4.4 Detail Endpoint Admin

### Auth

- `POST /admin/auth/login` — request `{ "email": "admin@namabrand.id", "password": "..." }` → set cookie `admin_token`, update `lastLoginAt`, respons `{ "admin": { "id": "...", "name": "Admin", "email": "admin@namabrand.id" } }`. Salah → 401 `INVALID_CREDENTIALS`.
- `POST /admin/auth/logout` → hapus cookie, respons `{ "success": true }`.
- `GET /admin/auth/me` → `{ "admin": { "id": "...", "name": "...", "email": "..." } }`.

### Dashboard — `GET /admin/dashboard/summary?range=today|7d|30d|all`

Default `30d`. Rentang dihitung dari `createdAt` (awal hari WIB untuk `today`).

```json
{
  "range": "30d",
  "totalOrders": 120,
  "paidOrders": 95,
  "totalSales": 23200000,
  "totalGross": 25400000,
  "toProcess": 7,
  "awaitingPayment": 4,
  "recentOrders": [
    {
      "id": "clx...",
      "orderNumber": "INV-20261105-7K2QX",
      "customerName": "Budi Santoso",
      "grandTotal": 280000,
      "status": "PAID",
      "createdAt": "2026-11-05T07:19:00.000Z"
    }
  ]
}
```

- `totalOrders`: semua pesanan dalam rentang (semua status).
- `paidOrders`: status `PAID`, `PROCESSING`, `SHIPPED`, `COMPLETED`.
- `totalSales`: Σ `subtotal` pesanan terbayar (penjualan produk, tanpa ongkir). `totalGross`: Σ `grandTotal`.
- `toProcess` (`PAID` + `PROCESSING`) dan `awaitingPayment` (`PENDING_PAYMENT`) tidak terpengaruh rentang.

### Kategori

- `POST /admin/categories` — `{ "name": "Kaos", "slug": "kaos", "sortOrder": 0 }` (`slug` opsional).
- `PATCH /admin/categories/:id` — field sama, semuanya opsional.
- `DELETE /admin/categories/:id` — 409 `CONFLICT` jika masih ada produk.

### Produk

- `GET /admin/products?search=&categoryId=&isActive=&page=&limit=` → `data[]`: `{ id, name, slug, category: { id, name }, price, weightGram, totalStock, variantCount, imageUrl, isActive, isFeatured, updatedAt }`.
- `GET /admin/products/:id` → produk lengkap + `variants[]` (semua, termasuk nonaktif) + `images[]` (urut `sortOrder`).
- `POST /admin/products`:
  ```json
  {
    "name": "Kaos Oversize Basic",
    "slug": "kaos-oversize-basic",
    "categoryId": "clxcat...",
    "description": "Bahan cotton combed 24s, potongan oversize.",
    "price": 129000,
    "weightGram": 250,
    "isFeatured": false,
    "isActive": true,
    "variants": [
      {
        "size": "M",
        "color": "Hitam",
        "sku": "KOB-M-HTM",
        "stock": 10,
        "priceOverride": null
      },
      {
        "size": "XXL",
        "color": "Hitam",
        "sku": "KOB-XXL-HTM",
        "stock": 5,
        "priceOverride": 139000
      }
    ]
  }
  ```
  Validasi: `name` 3–150; `description` 1–5000; `price` 1.000–100.000.000; `weightGram` 1–30.000; `variants` minimal 1; `size`/`color` 1–30 karakter; `stock` 0–100.000; kombinasi `size`+`color` unik per produk.
- `PATCH /admin/products/:id` — field produk (tanpa `variants`), semuanya opsional.
- `DELETE /admin/products/:id` — 409 `CONFLICT` jika ada `OrderItem`. Jika berhasil, file gambar ikut dihapus.

### Varian

- `POST /admin/products/:id/variants` — `{ "size": "L", "color": "Putih", "sku": "KOB-L-PTH", "stock": 8, "priceOverride": null, "isActive": true }`.
- `PATCH /admin/variants/:variantId` — field sama, semuanya opsional.
- `DELETE /admin/variants/:variantId` — 409 `CONFLICT` jika ada `OrderItem`.

### Gambar

- `POST /admin/products/:id/images` — multipart, field `images` (1–8 file). Gambar baru ditaruh di urutan terakhir. Respons: `images[]` terbaru milik produk.
- `PATCH /admin/products/:id/images/order` — `{ "imageIds": ["img3", "img1", "img2"] }` (harus berisi semua id gambar produk) → set `sortOrder` sesuai index.
- `DELETE /admin/images/:imageId` — hapus record + file fisik.

### Pengaturan Pengiriman

- `GET /admin/couriers` → `[{ "code": "jne", "name": "JNE", "isActive": true, "sortOrder": 1 }]`.
- `PATCH /admin/couriers/:code` — `{ "isActive": false }`. Menonaktifkan kurir aktif terakhir → 422 `LAST_ACTIVE_COURIER`.
- `GET /admin/settings/shipping` → `{ "flatShippingCost": 25000, "flatShippingEtd": "2-5 hari" }`.
- `PATCH /admin/settings/shipping` — `{ "flatShippingCost": 30000, "flatShippingEtd": "3-6 hari" }` (`flatShippingCost` 0–1.000.000, `flatShippingEtd` 1–30 karakter).

### Pesanan

- `GET /admin/orders?status=&search=&page=&limit=` → `data[]`: `{ id, orderNumber, createdAt, customerName, customerPhone, grandTotal, courierName, courierServiceName, isFallbackShipping, status, trackingNumber }`, urut `createdAt` terbaru. `search` mencocokkan `orderNumber`, `customerName`, atau `customerPhone` (contains, case-insensitive).
- `GET /admin/orders/:id` → semua kolom `Order` + `items[]` + `statusHistory[]` (urut waktu).
- `PATCH /admin/orders/:id/status` — `{ "status": "PROCESSING" | "COMPLETED" | "CANCELLED", "note": "opsional" }`. Validasi lewat state machine 2.4; `SHIPPED`, `PAID`, `EXPIRED` TIDAK bisa diset lewat endpoint ini → 422 `INVALID_STATUS_TRANSITION`.
- `PATCH /admin/orders/:id/tracking` — `{ "courierCode": "jne", "trackingNumber": "JNE1234567890" }`.
  - Boleh untuk status `PAID`, `PROCESSING` (→ jadi `SHIPPED`) dan `SHIPPED` (koreksi resi).
  - `courierCode` harus `jne`/`jnt`/`sicepat`. `trackingNumber` 5–50 karakter alfanumerik (huruf besar otomatis).
  - Simpan `trackingNumber`, `trackingCourierCode`, `shippedAt` (jika belum ada); hapus cache tracking resi lama; tulis `OrderStatusHistory` (`source: ADMIN`).

---

# 5. Project Directory & File Structure

## 5.1 Struktur Monorepo

```
toko-baju/
├── CONTEXT.md                         # dokumen ini (Single Source of Truth)
├── README.md                          # cara menjalankan lokal & deploy singkat
├── .gitignore                         # node_modules, .env, dist, .next, backend/uploads/*
│
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma              # bab 3
│   │   ├── seed.ts                    # bab 3.1
│   │   └── migrations/
│   ├── uploads/
│   │   └── products/                  # gambar produk (di-ignore git, berisi .gitkeep)
│   └── src/
│       ├── server.ts                  # entry: load env, listen PORT, start job expire
│       ├── app.ts                     # express app: helmet, cors, json, cookie, pino-http, static /uploads, routes, error handler
│       ├── config/
│       │   ├── env.ts                 # validasi process.env dengan Zod, export `env`
│       │   └── constants.ts           # COURIER_CODES, PAID_STATUSES, STATUS_LABELS, cache keys
│       ├── lib/
│       │   ├── prisma.ts              # singleton PrismaClient
│       │   ├── cache.ts               # instance node-cache: ratesCache, areasCache, trackingCache
│       │   ├── logger.ts              # pino
│       │   ├── http-error.ts          # class HttpError(status, code, message, details?)
│       │   └── response.ts            # helper ok(res, data, meta?) & created(res, data)
│       ├── middlewares/
│       │   ├── require-admin.ts       # verifikasi JWT cookie → req.admin
│       │   ├── validate.ts            # validate({ body?, query?, params? }) dengan Zod
│       │   ├── rate-limit.ts          # limiter: login, areas, rates, orders, lookup
│       │   ├── upload.ts              # multer: tipe & ukuran file, nama acak
│       │   ├── not-found.ts
│       │   └── error-handler.ts       # ubah semua error ke format 4.1 (ZodError → 400, Prisma P2002 → 409)
│       ├── integrations/
│       │   ├── biteship.client.ts     # searchAreas(), getRates(), trackWaybill() — HANYA 3 endpoint ini
│       │   └── midtrans.client.ts     # createSnapTransaction(), verifySignature()
│       ├── modules/
│       │   ├── auth/
│       │   │   ├── auth.routes.ts
│       │   │   ├── auth.controller.ts
│       │   │   ├── auth.service.ts
│       │   │   └── auth.schema.ts
│       │   ├── categories/            # categories.{routes,controller,service,schema}.ts (publik + admin)
│       │   ├── products/              # products.{routes,controller,service,schema}.ts + variants & images
│       │   ├── cart/                  # cart.{routes,controller,service,schema}.ts (validate)
│       │   ├── shipping/              # shipping.{routes,controller,service,schema}.ts (areas, rates, fallback, getShippingOptions)
│       │   ├── orders/                # orders.{routes,controller,service,schema}.ts (checkout, lookup, detail, tracking, admin)
│       │   ├── payments/              # payments.{routes,controller,service}.ts (midtrans webhook)
│       │   ├── couriers/              # couriers.{routes,controller,service,schema}.ts (admin)
│       │   ├── settings/              # settings.{routes,controller,service,schema}.ts (tarif flat)
│       │   └── dashboard/             # dashboard.{routes,controller,service,schema}.ts
│       ├── jobs/
│       │   └── expire-pending-orders.job.ts   # setInterval 15 menit (2.5)
│       ├── routes/
│       │   └── index.ts               # mount semua modul di /api/v1 dan /api/v1/admin
│       ├── types/
│       │   └── express.d.ts           # augment Request: req.admin
│       └── utils/
│           ├── order-status.ts        # state machine + transitionOrderStatus(tx, order, to, source, note)
│           ├── order-number.ts        # generateOrderNumber(), generateAccessToken()
│           ├── weight.ts              # toChargeableWeight(grams)
│           ├── phone.ts               # normalizePhone(), maskPhone()
│           ├── slug.ts                # slugify()
│           └── date.ts                # helper awal hari WIB untuk dashboard
│
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts                 # rewrites /api & /uploads → API_PROXY_TARGET (dev)
│   ├── components.json                # konfigurasi shadcn/ui
│   ├── .env.example
│   ├── public/
│   │   ├── banners/                   # gambar banner beranda
│   │   └── logo.svg
│   └── src/
│       ├── app/
│       │   ├── layout.tsx             # root layout, font, Toaster, QueryProvider
│       │   ├── globals.css
│       │   ├── not-found.tsx
│       │   ├── (shop)/
│       │   │   ├── layout.tsx         # Header, Footer, WhatsAppButton
│       │   │   ├── page.tsx           # Beranda
│       │   │   ├── products/
│       │   │   │   ├── page.tsx       # Katalog (searchParams: category, search, sort, page)
│       │   │   │   └── [slug]/page.tsx  # Detail produk + generateMetadata (OG image)
│       │   │   ├── cart/page.tsx
│       │   │   ├── checkout/page.tsx
│       │   │   ├── orders/
│       │   │   │   ├── lookup/page.tsx
│       │   │   │   └── [orderNumber]/page.tsx   # status pesanan + lacak resi
│       │   │   ├── about/page.tsx
│       │   │   ├── contact/page.tsx
│       │   │   └── return-policy/page.tsx
│       │   └── admin/
│       │       ├── login/page.tsx
│       │       └── (panel)/
│       │           ├── layout.tsx     # guard server-side (cookie → /admin/auth/me) + sidebar
│       │           ├── page.tsx       # Dashboard
│       │           ├── categories/page.tsx
│       │           ├── products/
│       │           │   ├── page.tsx
│       │           │   ├── new/page.tsx
│       │           │   └── [id]/page.tsx
│       │           ├── orders/
│       │           │   ├── page.tsx
│       │           │   └── [id]/page.tsx
│       │           └── settings/
│       │               └── shipping/page.tsx
│       ├── components/
│       │   ├── ui/                    # hasil generate shadcn (button, input, textarea, label, select,
│       │   │                          # card, badge, dialog, alert-dialog, table, switch, separator,
│       │   │                          # skeleton, sonner, sheet, popover, command, radio-group, form,
│       │   │                          # dropdown-menu, pagination)
│       │   ├── shop/
│       │   │   ├── header.tsx
│       │   │   ├── footer.tsx
│       │   │   ├── hero-banner.tsx
│       │   │   ├── product-card.tsx
│       │   │   ├── product-grid.tsx
│       │   │   ├── catalog-filters.tsx
│       │   │   ├── product-gallery.tsx
│       │   │   ├── variant-selector.tsx
│       │   │   ├── add-to-cart-button.tsx
│       │   │   ├── cart-item-row.tsx
│       │   │   ├── cart-summary.tsx
│       │   │   ├── checkout-form.tsx
│       │   │   ├── area-autocomplete.tsx      # debounce 300 ms, min 3 karakter, mode manual saat 503
│       │   │   ├── shipping-options.tsx
│       │   │   ├── order-status-badge.tsx
│       │   │   ├── order-summary.tsx
│       │   │   ├── pay-now-button.tsx
│       │   │   ├── tracking-timeline.tsx
│       │   │   └── whatsapp-button.tsx
│       │   └── admin/
│       │       ├── admin-sidebar.tsx
│       │       ├── login-form.tsx
│       │       ├── stat-card.tsx
│       │       ├── category-dialog.tsx
│       │       ├── product-form.tsx
│       │       ├── variant-table.tsx
│       │       ├── image-manager.tsx
│       │       ├── order-table.tsx
│       │       ├── order-detail.tsx
│       │       ├── order-status-actions.tsx
│       │       ├── tracking-number-form.tsx
│       │       └── shipping-settings-form.tsx
│       ├── config/
│       │   └── site.ts                # nama toko, banner, konten Tentang Kami/Kontak/Kebijakan, teks WA
│       ├── hooks/
│       │   └── use-debounce.ts
│       ├── lib/
│       │   ├── api-client.ts          # fetch relatif `/api/v1` (client), unwrap envelope, lempar ApiError
│       │   ├── api-server.ts          # fetch `API_INTERNAL_URL` (server component), cache: 'no-store'
│       │   ├── format.ts              # formatRupiah(), formatDateWIB(), formatWeight()
│       │   ├── query-provider.tsx     # TanStack QueryClientProvider
│       │   ├── validators.ts          # skema Zod form (checkout, produk, varian, resi, login)
│       │   └── utils.ts               # cn() dari shadcn
│       ├── store/
│       │   └── cart-store.ts          # Zustand persist: items, add, updateQty, remove, clear, syncFromServer
│       └── types/
│           └── api.ts                 # tipe respons API (ProductSummary, ProductDetail, ShippingOption, OrderPublic, dst.)
│
└── deploy/
    ├── ecosystem.config.cjs           # PM2
    └── nginx.conf                     # contoh server block
```

## 5.2 Environment Variables

### `backend/.env.example`

```env
NODE_ENV=development
PORT=4000
APP_URL=http://localhost:3000                 # URL publik frontend (untuk callbacks.finish Midtrans)
CORS_ORIGIN=http://localhost:3000

DATABASE_URL=postgresql://toko:password@localhost:5432/toko_baju?schema=public

JWT_SECRET=ganti-dengan-string-acak-minimal-32-karakter
JWT_EXPIRES_IN=1d
COOKIE_SECURE=false                           # true di production (HTTPS)

MIDTRANS_IS_PRODUCTION=false
MIDTRANS_SERVER_KEY=SB-Mid-server-xxxxxxxxxxxx
PAYMENT_EXPIRY_MINUTES=1440

BITESHIP_BASE_URL=https://api.biteship.com
BITESHIP_API_KEY=biteship_test.xxxxxxxxxxxx
BITESHIP_ORIGIN_AREA_ID=IDNP6IDNC148IDND836   # area asal (gudang), dari pencarian area Biteship
BITESHIP_ORIGIN_POSTAL_CODE=12120             # dipakai untuk rates mode isi manual
BITESHIP_COURIERS=jne,jnt,sicepat
BITESHIP_TIMEOUT_MS=8000

RATES_CACHE_TTL_SECONDS=86400
AREAS_CACHE_TTL_SECONDS=86400
TRACKING_CACHE_TTL_SECONDS=10800

FLAT_SHIPPING_COST_DEFAULT=25000
FLAT_SHIPPING_ETD_DEFAULT=2-5 hari

UPLOAD_DIR=./uploads
MAX_UPLOAD_MB=2

ADMIN_SEED_EMAIL=admin@namabrand.id
ADMIN_SEED_PASSWORD=ganti-password-kuat
ADMIN_SEED_NAME=Admin
SEED_SAMPLE_DATA=false
```

### `frontend/.env.example`

```env
NEXT_PUBLIC_SITE_NAME=Nama Brand
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_WHATSAPP_NUMBER=6281234567890     # format internasional tanpa +
API_INTERNAL_URL=http://127.0.0.1:4000/api/v1 # dipakai server component (SSR)
API_PROXY_TARGET=http://127.0.0.1:4000        # target rewrites /api & /uploads
```

Aturan akses API dari frontend:

- **Server component** → `API_INTERNAL_URL` (langsung ke Express, tanpa lewat Nginx). Untuk halaman admin, teruskan cookie `admin_token` dari `cookies()`.
- **Client component** → path relatif `/api/v1/...` (same-origin; di dev lewat rewrites Next, di production lewat Nginx).
- Gambar dari `/uploads/...` di halaman toko dirender dengan `next/image` **tanpa** `unoptimized`: Next mengecilkan foto sesuai lebar layar (WebP) lewat `/_next/image`. Path yang diizinkan diatur di `images.localPatterns` pada `next.config.ts`; file aslinya diambil Next dari Express lewat rewrites `/uploads` (`API_PROXY_TARGET`), jadi Express harus tetap menyajikan `/uploads`. Panel admin tetap memakai `unoptimized`. *(Diubah 14 Nov 2026 saat perombakan tampilan toko; sebelumnya semua gambar `unoptimized`, sehingga HP mengunduh file ukuran asli.)*

## 5.3 Scripts `package.json`

### Backend

```json
{
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/server.js",
    "typecheck": "tsc --noEmit",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate dev",
    "prisma:deploy": "prisma migrate deploy",
    "db:seed": "tsx prisma/seed.ts"
  },
  "prisma": { "seed": "tsx prisma/seed.ts" }
}
```

Dependencies: `express@5`, `@prisma/client@6`, `zod`, `node-cache`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `cors`, `helmet`, `express-rate-limit`, `multer`, `pino`, `pino-http`, `dotenv`.
Dev dependencies: `prisma@6`, `typescript`, `tsx`, `@types/node`, `@types/express`, `@types/cookie-parser`, `@types/cors`, `@types/jsonwebtoken`, `@types/multer`, `@types/bcryptjs`.

### Frontend

```json
{
  "scripts": {
    "dev": "next dev -p 3000",
    "build": "next build",
    "start": "next start -p 3000",
    "lint": "next lint",
    "typecheck": "tsc --noEmit"
  }
}
```

Dependencies: `next`, `react`, `react-dom`, `tailwindcss`, `zustand`, `@tanstack/react-query`, `react-hook-form`, `@hookform/resolvers`, `zod`, `lucide-react`, `sonner`, `clsx`, `tailwind-merge`, `class-variance-authority` + komponen shadcn/ui.

## 5.4 Konfigurasi Next.js (`frontend/next.config.ts`)

```ts
import type { NextConfig } from "next";

const target = process.env.API_PROXY_TARGET ?? "http://127.0.0.1:4000";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${target}/api/:path*` },
      { source: "/uploads/:path*", destination: `${target}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
```

## 5.5 PM2 (`deploy/ecosystem.config.cjs`)

```js
module.exports = {
  apps: [
    {
      name: "toko-api",
      cwd: "./backend",
      script: "dist/server.js",
      exec_mode: "fork", // WAJIB fork + 1 instance (node-cache in-memory)
      instances: 1,
      max_memory_restart: "400M",
      env: { NODE_ENV: "production" },
    },
    {
      name: "toko-web",
      cwd: "./frontend",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000",
      exec_mode: "fork",
      instances: 1,
      max_memory_restart: "500M",
      env: { NODE_ENV: "production" },
    },
  ],
};
```

## 5.6 Nginx (`deploy/nginx.conf`)

```nginx
server {
    listen 80;
    server_name namabrand.id www.namabrand.id;

    client_max_body_size 20M;

    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /uploads/ {
        alias /var/www/toko-baju/backend/uploads/;
        expires 30d;
        add_header Cache-Control "public";
        access_log off;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

## 5.7 Langkah Deploy Singkat (Ubuntu VPS)

1. Install Node.js 24 LTS, PostgreSQL 16+, Nginx, PM2 (`npm i -g pm2`), certbot (`python3-certbot-nginx`).
2. Buat database & user PostgreSQL; clone repo ke `/var/www/toko-baju`.
3. Backend: isi `.env` production (`NODE_ENV=production`, `COOKIE_SECURE=true`, `APP_URL=https://namabrand.id`, key production Midtrans & Biteship) → `npm ci` → `npx prisma migrate deploy` → `npm run db:seed` → `npm run build`.
4. Frontend: isi `.env` production → `npm ci` → `npm run build`.
5. `pm2 start deploy/ecosystem.config.cjs` → `pm2 save` → `pm2 startup`.
6. Salin `deploy/nginx.conf` ke `/etc/nginx/sites-available/toko-baju`, aktifkan, `nginx -t`, reload.
7. `sudo certbot --nginx -d namabrand.id -d www.namabrand.id` (otomatis menambah HTTPS + redirect).
8. Set **Payment Notification URL** di dashboard Midtrans: `https://namabrand.id/api/v1/payments/midtrans-webhook`.
9. Uji 1 transaksi nyata nominal kecil, lalu input resi dan cek halaman lacak.
