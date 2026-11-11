# Dokumentasi API — Toko Baju

REST API untuk toko online brand baju: katalog, keranjang, ongkir (Biteship), checkout & pembayaran (Midtrans Snap),
status pesanan, lacak resi, dan panel admin.

- **Referensi lengkap per endpoint (field, tipe, batas validasi, contoh):** Swagger UI di `/api/docs`
- **Spesifikasi OpenAPI 3.1:** [`openapi.yaml`](openapi.yaml) — juga disajikan di `/api/docs/openapi.json` dan `/api/docs/openapi.yaml`
  (bisa di-import ke Postman / Insomnia / Bruno)
- **Aturan bisnis lengkap:** [`CONTEXT.md`](../../CONTEXT.md)

---

## Daftar Isi

1. [Base URL & Swagger UI](#1-base-url--swagger-ui)
2. [Konvensi](#2-konvensi)
3. [Format respons](#3-format-respons)
4. [Kode error](#4-kode-error)
5. [Autentikasi admin](#5-autentikasi-admin)
6. [Rate limit](#6-rate-limit)
7. [Ringkasan endpoint](#7-ringkasan-endpoint)
8. [Alur checkout (pembeli)](#8-alur-checkout-pembeli)
9. [Status pesanan & state machine](#9-status-pesanan--state-machine)
10. [Webhook Midtrans](#10-webhook-midtrans)
11. [Ongkir, fallback, & lacak resi](#11-ongkir-fallback--lacak-resi)
12. [Upload gambar produk](#12-upload-gambar-produk)
13. [Contoh curl](#13-contoh-curl)
14. [Memperbarui dokumentasi](#14-memperbarui-dokumentasi)

---

## 1. Base URL & Swagger UI

| Lingkungan | Base URL API                      | Swagger UI                             |
| ---------- | --------------------------------- | -------------------------------------- |
| Lokal      | `http://localhost:4000/api/v1`    | `http://localhost:4000/api/docs`       |
| Production | `https://namabrand.id/api/v1`     | `https://namabrand.id/api/docs`\*      |

\* Swagger UI aktif otomatis di development dan **nonaktif di production**, kecuali `API_DOCS_ENABLED=true` di
`backend/.env`. Aktifkan sementara saja bila perlu — dokumentasi memperlihatkan peta seluruh endpoint.

Frontend (Next.js) memanggil API dengan path relatif `/api/v1/...`: di development diteruskan lewat `rewrites`
Next, di production lewat Nginx (`location /api/`). Server Component memakai `API_INTERNAL_URL`.

**Mencoba endpoint admin di Swagger UI:** buka `POST /admin/auth/login` → *Try it out* → isi email & password →
*Execute*. Browser menyimpan cookie `admin_token` dan mengirimkannya otomatis ke endpoint admin lain
(Swagger UI disajikan dari host yang sama dengan API). Tombol *Authorize* tidak diperlukan.

## 2. Konvensi

| Hal           | Aturan                                                                                          |
| ------------- | ----------------------------------------------------------------------------------------------- |
| Format        | JSON (`Content-Type: application/json`), kecuali upload gambar (`multipart/form-data`)           |
| Uang          | Integer rupiah tanpa desimal — `129000` = Rp129.000                                              |
| Berat         | Integer gram                                                                                     |
| Tanggal       | ISO 8601 UTC, mis. `2026-11-05T07:19:00.000Z`. Frontend menampilkan dalam WIB (Asia/Jakarta)     |
| Bahasa pesan  | `error.message` berbahasa Indonesia dan aman ditampilkan langsung ke pengguna                    |
| Nomor HP      | Dinormalisasi ke `08xxxxxxxxxx` (awalan `+62`/`62` → `0`, spasi & tanda hubung dihapus)          |
| Pagination    | Query `page` (default 1) dan `limit` (default 12, maks. 50)                                      |
| Harga         | Server adalah sumber kebenaran — harga, ongkir, dan total dari client tidak pernah dipakai       |
| Gambar        | URL relatif `/uploads/products/{file}` (disajikan Nginx di production, rewrites Next di dev)     |

## 3. Format respons

**Sukses**

```json
{ "success": true, "data": { "...": "..." } }
```

**List berhalaman** (`GET /products`, `GET /admin/products`, `GET /admin/orders`)

```json
{
  "success": true,
  "data": [],
  "meta": { "page": 1, "limit": 12, "total": 40, "totalPages": 4 }
}
```

**Error**

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data tidak valid",
    "details": [{ "path": "customer.phone", "message": "Nomor HP tidak valid" }]
  }
}
```

`details` hanya ada pada sebagian error. Untuk `VALIDATION_ERROR` berisi `{ path, message }` per field (`path`
memakai notasi titik, mis. `items.0.quantity`); untuk `OUT_OF_STOCK` berisi `{ variantId, available }`.

Pengecualian: webhook Midtrans membalas `{ "success": true }` tanpa `data`.

## 4. Kode error

| HTTP | `code`                      | Kapan terjadi                                                    | Saran penanganan di frontend                         |
| ---- | --------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------- |
| 400  | `VALIDATION_ERROR`          | Input tidak lolos validasi (body, query, path, JSON rusak)       | Tampilkan `details[].message` di field terkait       |
| 401  | `UNAUTHORIZED`              | Endpoint admin / akun tanpa cookie, atau token kedaluwarsa       | Arahkan ke `/admin/login` atau `/login`              |
| 401  | `INVALID_CREDENTIALS`       | Email/password salah (admin maupun pembeli)                      | Tampilkan pesan di form login                        |
| 403  | `INVALID_SIGNATURE`         | Signature webhook Midtrans salah                                 | —                                                    |
| 404  | `NOT_FOUND`                 | Data tidak ada, token pesanan salah, resi belum ada, endpoint tak dikenal | Tampilkan halaman tidak ditemukan           |
| 409  | `CONFLICT`                  | Slug/SKU/kombinasi varian duplikat, data masih dipakai           | Tampilkan pesan; untuk hapus produk sarankan nonaktifkan |
| 409  | `OUT_OF_STOCK`              | Stok tidak cukup saat checkout                                   | Arahkan ke keranjang (validasi ulang)                |
| 413  | `VALIDATION_ERROR`          | Body JSON lebih dari 1 MB                                        | —                                                    |
| 422  | `SHIPPING_OPTION_INVALID`   | Kurir/layanan yang dipilih tidak tersedia lagi                   | Muat ulang ongkir, minta pilih ulang                 |
| 422  | `INVALID_STATUS_TRANSITION` | Perubahan status tidak sesuai state machine                      | Muat ulang detail pesanan                            |
| 422  | `LAST_ACTIVE_COURIER`       | Menonaktifkan kurir aktif terakhir                               | Tampilkan pesan                                      |
| 429  | `RATE_LIMITED`              | Terlalu banyak request (lihat bagian 6)                          | Minta coba lagi beberapa saat                        |
| 500  | `INTERNAL_ERROR`            | Error tak terduga (detail hanya di log server)                   | Pesan umum                                           |
| 502  | `PAYMENT_GATEWAY_ERROR`     | Gagal membuat transaksi Midtrans                                 | "Pembayaran sedang gangguan, coba lagi beberapa saat." |
| 503  | `SHIPPING_AREA_UNAVAILABLE` | Pencarian kecamatan Biteship gagal                               | Beralih ke mode isi alamat manual                    |
| 503  | `INTERNAL_ERROR`            | `GET /health` — database tidak dapat diakses                      | —                                                    |

## 5. Autentikasi admin

Admin login dengan email + password (akun dibuat lewat seed, tanpa registrasi). API membalas dengan cookie:

```
Set-Cookie: admin_token=<JWT>; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400   (+ Secure di production)
```

- Cookie `httpOnly` → tidak bisa dibaca JavaScript. Browser mengirimkannya otomatis karena frontend & API satu origin.
- Berlaku 1 hari. Setelah itu endpoint admin membalas 401 `UNAUTHORIZED`.
- `POST /admin/auth/logout` menghapus cookie.
- Server Component Next (halaman admin) meneruskan cookie ke API lewat header `Cookie: admin_token=...`.
- Login dibatasi 5 percobaan **gagal** per 15 menit per IP.

### Akun pembeli

Pembeli boleh checkout sebagai tamu, atau membuat akun (`POST /account/register`) supaya alamat tersimpan dan
pesanan tercatat di riwayat. Sesi pembeli memakai cookie terpisah:

```
Set-Cookie: customer_token=<JWT>; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000   (+ Secure di production)
```

- Berlaku 30 hari. JWT pembeli membawa klaim `aud: "customer"`; token admin tidak punya `aud`, sehingga token
  pembeli ditolak di endpoint admin dan sebaliknya walau ditandatangani dengan `JWT_SECRET` yang sama.
- `GET /account/me` selalu 200: `{ "customer": null }` untuk tamu. Endpoint `/account/*` lain membalas 401 tanpa sesi.
- `POST /orders` membaca cookie ini secara opsional: jika sesi valid, pesanan disimpan dengan `customerId` dan
  muncul di `GET /account/orders`. Data penerima tetap diambil dari body request.
- Buku alamat: maks. 10 alamat per akun; alamat pertama otomatis jadi alamat utama; `POST /account/addresses`
  dengan isi yang sama persis mengembalikan alamat yang sudah ada (tidak membuat duplikat).
- Password: minimal 8 karakter, `bcryptjs` cost 12. Belum ada fitur lupa password (tidak ada pengiriman email).

## 6. Rate limit

Dihitung per IP (di belakang Nginx, IP asli dibaca dari `X-Forwarded-For`). Respons menyertakan header
`RateLimit` & `RateLimit-Policy` (IETF draft-8). Melewati batas → 429 `RATE_LIMITED`.

| Endpoint                     | Batas                         |
| ---------------------------- | ----------------------------- |
| `POST /admin/auth/login`     | 5 percobaan gagal / 15 menit  |
| `POST /account/login`        | 10 percobaan gagal / 15 menit |
| `POST /account/register`     | 10 / jam                      |
| `GET /shipping/areas`        | 60 / menit                    |
| `POST /shipping/rates`       | 30 / menit                    |
| `POST /orders`               | 10 / menit                    |
| `POST /orders/lookup`        | 10 / menit                    |
| `POST /payments/midtrans-webhook` | tanpa batas              |

## 7. Ringkasan endpoint

Semua path relatif terhadap `/api/v1`. Detail field ada di Swagger UI.

### Publik

| Method | Path                            | Fungsi                                                         |
| ------ | ------------------------------- | -------------------------------------------------------------- |
| GET    | `/health`                       | Cek server & koneksi database                                  |
| GET    | `/categories`                   | Daftar kategori                                                |
| GET    | `/products`                     | Daftar produk (`category`, `search`, `featured`, `sort`, pagination) |
| GET    | `/products/{slug}`              | Detail produk + varian aktif + gambar                          |
| POST   | `/cart/validate`                | Validasi harga & stok isi keranjang                            |
| GET    | `/shipping/areas?q=`            | Autocomplete kecamatan (min. 3 karakter)                       |
| POST   | `/shipping/rates`               | Opsi ongkir (urut termurah, fallback tarif flat)               |
| POST   | `/orders`                       | Buat pesanan + transaksi Midtrans Snap                         |
| POST   | `/orders/lookup`                | Cari pesanan via nomor pesanan + nomor HP → `accessToken`      |
| GET    | `/orders/{orderNumber}?token=`  | Status pesanan publik                                          |
| GET    | `/orders/{orderNumber}/tracking?token=` | Lacak resi                                             |
| POST   | `/payments/midtrans-webhook`    | Notifikasi pembayaran dari Midtrans                            |

### Akun pembeli (wajib cookie `customer_token`, kecuali register, login, logout, dan `GET /account/me`)

| Method | Path                       | Fungsi                                                              |
| ------ | -------------------------- | ------------------------------------------------------------------- |
| POST   | `/account/register`        | Daftar (`name`, `email`, `password`, `phone` opsional), set cookie  |
| POST   | `/account/login`           | Masuk, set cookie                                                   |
| POST   | `/account/logout`          | Hapus cookie                                                        |
| GET    | `/account/me`              | Sesi saat ini — `customer` bernilai `null` untuk tamu               |
| PATCH  | `/account/me`              | Ubah nama & nomor HP                                                |
| PATCH  | `/account/password`        | Ganti password (`currentPassword`, `newPassword`)                   |
| GET    | `/account/addresses`       | Daftar alamat tersimpan (alamat utama di urutan pertama)            |
| POST   | `/account/addresses`       | Tambah alamat                                                       |
| PATCH  | `/account/addresses/{id}`  | Ubah alamat / jadikan utama (`isDefault: true`)                     |
| DELETE | `/account/addresses/{id}`  | Hapus alamat                                                        |
| GET    | `/account/orders`          | Riwayat pesanan akun (pagination, default `limit` 10)               |

### Admin (wajib cookie `admin_token`, kecuali login & logout)

| Method | Path                                | Fungsi                                                    |
| ------ | ----------------------------------- | --------------------------------------------------------- |
| POST   | `/admin/auth/login`                 | Login, set cookie                                         |
| POST   | `/admin/auth/logout`                | Hapus cookie                                              |
| GET    | `/admin/auth/me`                    | Data admin yang login                                     |
| GET    | `/admin/dashboard/summary?range=`   | Ringkasan (`today`, `7d`, `30d`, `all`)                   |
| GET    | `/admin/categories`                 | Daftar kategori + jumlah produk                           |
| POST   | `/admin/categories`                 | Tambah kategori                                           |
| PATCH  | `/admin/categories/{id}`            | Ubah kategori                                             |
| DELETE | `/admin/categories/{id}`            | Hapus kategori (409 jika masih ada produk)                |
| GET    | `/admin/products`                   | Daftar produk (`search`, `categoryId`, `isActive`)        |
| POST   | `/admin/products`                   | Tambah produk + varian awal                               |
| GET    | `/admin/products/{id}`              | Detail produk + semua varian + gambar                     |
| PATCH  | `/admin/products/{id}`              | Ubah data produk                                          |
| DELETE | `/admin/products/{id}`              | Hapus produk (409 jika pernah dipesan)                    |
| POST   | `/admin/products/{id}/variants`     | Tambah varian                                             |
| PATCH  | `/admin/variants/{variantId}`       | Ubah varian (stok, harga, aktif, …)                       |
| DELETE | `/admin/variants/{variantId}`       | Hapus varian (409 jika pernah dipesan)                    |
| POST   | `/admin/products/{id}/images`       | Upload gambar (multipart, field `images`)                 |
| PATCH  | `/admin/products/{id}/images/order` | Urutkan gambar                                            |
| DELETE | `/admin/images/{imageId}`           | Hapus gambar + file                                       |
| GET    | `/admin/couriers`                   | Daftar kurir                                              |
| PATCH  | `/admin/couriers/{code}`            | Aktif/nonaktifkan kurir                                   |
| GET    | `/admin/settings/shipping`          | Ambil tarif flat cadangan                                 |
| PATCH  | `/admin/settings/shipping`          | Ubah tarif flat cadangan                                  |
| GET    | `/admin/orders`                     | Daftar pesanan (`status`, `search`)                       |
| GET    | `/admin/orders/{id}`                | Detail pesanan + item + riwayat status                    |
| PATCH  | `/admin/orders/{id}/status`         | Ubah status (PROCESSING, COMPLETED, CANCELLED)            |
| PATCH  | `/admin/orders/{id}/tracking`       | Input / koreksi nomor resi → SHIPPED                      |

## 8. Alur checkout (pembeli)

Keranjang disimpan di `localStorage` browser (tidak ada tabel keranjang). Urutan pemanggilan API:

```
1. POST /cart/validate                 saat halaman keranjang/checkout dibuka & setiap jumlah berubah
                                       → isValid=false? arahkan pembeli memperbaiki keranjang
2. GET  /shipping/areas?q=kebayoran    autocomplete kecamatan (debounce 300 ms, min. 3 huruf)
                                       → 503? tampilkan form manual (kecamatan, kota, provinsi, kode pos)
3. POST /shipping/rates                setelah area dipilih / kode pos manual valid, dan saat keranjang berubah
                                       → tampilkan options[] (sudah urut termurah)
4. POST /orders                        kirim courierCode + serviceCode yang dipilih
                                       → 201: kosongkan keranjang, redirect ke data.redirectUrl (Midtrans)
                                       → 409 OUT_OF_STOCK: kembali ke keranjang
                                       → 422 SHIPPING_OPTION_INVALID: ulangi langkah 3
                                       → 502 PAYMENT_GATEWAY_ERROR: minta coba lagi
5. Midtrans → redirect ke /orders/{orderNumber}?token={accessToken}
6. GET  /orders/{orderNumber}?token=   tampilkan status; saat PENDING_PAYMENT polling tiap 10 detik (maks. 2 menit)
7. GET  /orders/{orderNumber}/tracking?token=   setelah status SHIPPED
```

Catatan penting:

- **`accessToken` adalah kunci halaman pesanan.** Nomor pesanan saja tidak cukup. Jika pembeli kehilangan tautan,
  gunakan `POST /orders/lookup` (nomor pesanan + nomor HP).
- Halaman pesanan publik tidak menampilkan email, dan nomor HP dimasking (`0812****7890`).
- Tombol "Bayar Sekarang" memakai `payment.redirectUrl` (hanya terisi saat `payment.canPay = true`). Transaksi Snap
  dibuat sekali per pesanan.
- Stok dikurangi saat pesanan dibuat dan dikembalikan bila pesanan `EXPIRED` / `CANCELLED`.
- Pesanan yang tidak dibayar diubah ke `EXPIRED` oleh job otomatis (setiap 15 menit, setelah batas bayar + 15 menit).

## 9. Status pesanan & state machine

| Status            | Label               |
| ----------------- | ------------------- |
| `PENDING_PAYMENT` | Menunggu Pembayaran |
| `PAID`            | Dibayar             |
| `PROCESSING`      | Diproses            |
| `SHIPPED`         | Dikirim             |
| `COMPLETED`       | Selesai             |
| `EXPIRED`         | Kedaluwarsa         |
| `CANCELLED`       | Dibatalkan          |

| Dari                                  | Ke           | Pemicu                                                      | Efek                                         |
| ------------------------------------- | ------------ | ----------------------------------------------------------- | -------------------------------------------- |
| —                                     | PENDING_PAYMENT | `POST /orders`                                           | Stok direservasi                             |
| PENDING_PAYMENT                       | PAID         | Webhook `settlement`, atau `capture` + `fraud_status=accept` | `paidAt` diisi                              |
| PENDING_PAYMENT                       | EXPIRED      | Webhook `expire` / job otomatis                             | Stok dikembalikan                            |
| PENDING_PAYMENT                       | CANCELLED    | Webhook `deny`/`cancel`/`failure`, admin, gagal membuat Snap | Stok dikembalikan                           |
| EXPIRED                               | PAID         | Webhook `settlement` terlambat (langka)                     | Stok dikurangi lagi, dicatat untuk dicek admin |
| PAID                                  | PROCESSING   | Admin — `PATCH /admin/orders/{id}/status`                   | —                                            |
| PAID, PROCESSING                      | SHIPPED      | Admin — `PATCH /admin/orders/{id}/tracking`                 | Resi & `shippedAt` diisi                     |
| SHIPPED                               | COMPLETED    | Admin — `PATCH /admin/orders/{id}/status`                   | `completedAt` diisi                          |
| PAID, PROCESSING                      | CANCELLED    | Admin                                                       | Stok dikembalikan; refund manual di luar sistem |

Transisi lain ditolak 422 `INVALID_STATUS_TRANSITION`. Setiap perubahan tercatat di `statusHistory`
(sumber: `SYSTEM`, `WEBHOOK`, `ADMIN`, `JOB`). Status tidak pernah berubah otomatis dari data tracking —
`COMPLETED` diset manual oleh admin.

**Alur kerja admin harian:** pesanan `PAID` → klik *Proses* (`PROCESSING`) → kemas & serahkan ke kurir → input resi
(`SHIPPED`) → paket diterima → klik *Selesai* (`COMPLETED`). Resi boleh dikoreksi selama status `SHIPPED`.

## 10. Webhook Midtrans

- Set **Payment Notification URL** di dashboard Midtrans: `https://{DOMAIN}/api/v1/payments/midtrans-webhook`.
- Tanpa auth & rate limit. Keaslian dicek dengan signature:

  ```
  signature_key = sha512_hex(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)
  ```

  `gross_amount` dipakai **persis** seperti string di payload (mis. `"280000.00"`).
- Payload mentah selalu disimpan (tabel `payment_notifications`), termasuk yang signature-nya salah.
- Respons: `200 { "success": true }` (termasuk notifikasi yang diabaikan), `403` signature salah, `404` pesanan tidak ada,
  `400` payload tidak lengkap. Midtrans mengirim ulang notifikasi yang tidak dibalas 2xx.
- Idempoten: notifikasi ganda atau transisi yang tidak diizinkan diabaikan tanpa mengubah stok.
- `gross_amount` ≠ `grandTotal` pesanan → status tidak diubah (dicatat sebagai error di log).

| `transaction_status`                                     | Hasil                                        |
| -------------------------------------------------------- | -------------------------------------------- |
| `settlement`                                             | PAID                                         |
| `capture` + `fraud_status=accept`                        | PAID                                         |
| `capture` + `fraud_status=challenge`                     | Tetap PENDING_PAYMENT (dicatat warn)         |
| `pending`                                                | Tetap PENDING_PAYMENT, simpan `paymentType`  |
| `deny`, `cancel`, `failure`                              | CANCELLED                                    |
| `expire`                                                 | EXPIRED                                      |
| `refund`, `partial_refund`, `chargeback`, `partial_chargeback` | Tidak mengubah status (hanya log)      |

## 11. Ongkir, fallback, & lacak resi

- **Berat ongkir:** `chargeableWeightGram = max(1000, ceil(totalWeightGram / 1000) × 1000)`. Semua item dikirim sebagai
  satu paket.
- **Cache:** hasil ongkir 24 jam per (asal, tujuan, berat), pencarian area 24 jam, tracking 3 jam. Cek ongkir kedua
  untuk tujuan & berat yang sama tidak memanggil Biteship.
- **Kurir aktif:** hanya opsi JNE / J&T / SiCepat yang diaktifkan admin yang dikembalikan.
- **Fallback tarif flat:** jika Biteship gagal/timeout atau tidak ada opsi untuk kurir aktif, `isFallback: true` dengan
  satu opsi `{ courierCode: "flat", serviceCode: "flat", courierName: "Pengiriman Standar" }` memakai tarif yang diatur
  admin. Pesanan fallback ditandai `isFallbackShipping` dan admin wajib memilih kurir aktual saat input resi.
- **Lacak resi:** `GET /orders/{orderNumber}/tracking?token=`. Jika Biteship gagal tetap 200 dengan
  `source: "unavailable"`, `history: []`, dan `officialTrackingUrl` (tautan situs resmi kurir) sebagai cadangan.

## 12. Upload gambar produk

```
POST /admin/products/{id}/images     Content-Type: multipart/form-data
field "images" (boleh berulang), 1–8 file, JPG/PNG/WEBP, maks. 2 MB per file (MAX_UPLOAD_MB)
```

- Nama file diganti acak; URL hasil: `/uploads/products/{file}`.
- Gambar baru ditaruh di urutan terakhir; gambar urutan pertama (`sortOrder` 0) adalah gambar utama.
- Urutkan dengan `PATCH /admin/products/{id}/images/order` berisi **semua** id gambar sesuai urutan baru.
- Hapus gambar/produk ikut menghapus file fisik.

## 13. Contoh curl

Ganti `BASE` sesuai lingkungan. Contoh memakai bash; di PowerShell gunakan `curl.exe`.

```bash
BASE=http://localhost:4000/api/v1

# Katalog
curl "$BASE/products?category=kaos&sort=price_asc&limit=12"
curl "$BASE/products/kaos-oversize-basic"

# Validasi keranjang
curl -X POST "$BASE/cart/validate" -H "Content-Type: application/json" \
  -d '{"items":[{"variantId":"<VARIANT_ID>","quantity":2}]}'

# Cari kecamatan & cek ongkir
curl "$BASE/shipping/areas?q=kebayoran"
curl -X POST "$BASE/shipping/rates" -H "Content-Type: application/json" \
  -d '{"destinationAreaId":"<AREA_ID>","destinationPostalCode":null,"items":[{"variantId":"<VARIANT_ID>","quantity":2}]}'

# Buat pesanan
curl -X POST "$BASE/orders" -H "Content-Type: application/json" -d '{
  "customer": { "name": "Budi Santoso", "phone": "081234567890", "email": "budi@email.com" },
  "shipping": {
    "address": "Jl. Melati No. 10, RT 02/RW 05",
    "areaId": "<AREA_ID>",
    "areaLabel": "Kebayoran Baru, Jakarta Selatan, DKI Jakarta. 12120",
    "postalCode": "12120",
    "city": "Jakarta Selatan",
    "courierCode": "jne",
    "serviceCode": "reg"
  },
  "notes": null,
  "items": [{ "variantId": "<VARIANT_ID>", "quantity": 2 }]
}'

# Status pesanan & cek pesanan
curl "$BASE/orders/INV-20261105-7K2QX?token=<ACCESS_TOKEN>"
curl -X POST "$BASE/orders/lookup" -H "Content-Type: application/json" \
  -d '{"orderNumber":"INV-20261105-7K2QX","phone":"081234567890"}'

# Admin: login (simpan cookie ke file), lalu panggil endpoint admin dengan cookie tersebut
curl -c cookies.txt -X POST "$BASE/admin/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"admin@namabrand.id","password":"<PASSWORD>"}'
curl -b cookies.txt "$BASE/admin/dashboard/summary?range=7d"
curl -b cookies.txt "$BASE/admin/orders?status=PAID"
curl -b cookies.txt -X PATCH "$BASE/admin/orders/<ORDER_ID>/status" -H "Content-Type: application/json" \
  -d '{"status":"PROCESSING"}'
curl -b cookies.txt -X PATCH "$BASE/admin/orders/<ORDER_ID>/tracking" -H "Content-Type: application/json" \
  -d '{"courierCode":"jne","trackingNumber":"JNE1234567890"}'
curl -b cookies.txt -X POST "$BASE/admin/products/<PRODUCT_ID>/images" \
  -F "images=@depan.jpg;type=image/jpeg" -F "images=@belakang.jpg;type=image/jpeg"
```

**Menguji webhook di Sandbox** (signature dihitung dengan server key sandbox):

```bash
ORDER=INV-20261105-7K2QX; CODE=200; GROSS=280000.00; KEY=SB-Mid-server-xxxx
SIG=$(printf '%s' "$ORDER$CODE$GROSS$KEY" | sha512sum | cut -d' ' -f1)
curl -X POST "$BASE/payments/midtrans-webhook" -H "Content-Type: application/json" -d "{
  \"order_id\":\"$ORDER\",\"status_code\":\"$CODE\",\"gross_amount\":\"$GROSS\",
  \"signature_key\":\"$SIG\",\"transaction_status\":\"settlement\",\"fraud_status\":\"accept\",
  \"payment_type\":\"qris\",\"transaction_id\":\"test-1\"}"
```

## 14. Memperbarui dokumentasi

Spesifikasi ditulis manual di `backend/docs/openapi.yaml` dan harus diperbarui setiap kali endpoint, validasi, atau
bentuk respons berubah (skema Zod ada di `src/modules/*/*.schema.ts`, bentuk respons di `*.service.ts`).

Cek spesifikasi sebelum commit:

```bash
cd backend
npx @redocly/cli@2 lint docs/openapi.yaml
```

Saat ini lint bersih dari error. Ada 4 peringatan yang disengaja: server `localhost` untuk development, dan 3 endpoint
yang memang tidak punya respons 4xx (`/health`, `/categories`, logout).
