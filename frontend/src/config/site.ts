// Konten statis toko (tanpa CMS). Ubah teks & gambar di file ini sesuai brand.

const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "Nama Brand";

export const siteConfig = {
  name: siteName,
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  description: `${siteName} — pakaian esensial dengan potongan rapi dan bahan nyaman untuk dipakai setiap hari.`,
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "",

  /** Teks kecil di bar paling atas. */
  announcement: "Pengiriman ke seluruh Indonesia via JNE, J&T, dan SiCepat",

  /**
   * Hero beranda. `image` kosong → hero menampilkan foto satu produk pilihan di samping panel judul.
   * Untuk memakai foto koleksi selebar layar: taruh file di public/banners/ lalu isi, mis.
   * "/banners/koleksi.jpg" (disarankan foto mendatar ≥ 2000 px untuk desktop; subjek di tengah agar
   * tetap terlihat saat dipotong tegak di HP).
   */
  hero: {
    image: "" as string,
    imageAlt: "Koleksi terbaru",
    eyebrow: "Koleksi terbaru",
    title: "Pakaian harian yang enak dipakai berulang kali.",
    subtitle:
      "Kaos dan kemeja dengan potongan bersih dan bahan yang nyaman seharian. Diproduksi terbatas, dikirim ke seluruh Indonesia.",
    primaryCta: { label: "Lihat semua produk", href: "/products" },
    secondaryCta: { label: "Pilihan toko", href: "/products?featured=true" },
  },

  /** Poin keunggulan di beranda (faktual sesuai sistem). */
  highlights: [
    {
      title: "Kirim ke seluruh Indonesia",
      description: "Ongkir dihitung otomatis untuk JNE, J&T, dan SiCepat.",
    },
    {
      title: "Pembayaran aman",
      description: "Virtual Account, QRIS, e-wallet, dan kartu melalui Midtrans.",
    },
    {
      title: "Lacak pesanan",
      description: "Cek status pesanan dan nomor resi kapan saja.",
    },
  ],

  /** Pernyataan brand di tengah beranda (bidang abu selebar layar). */
  story: {
    eyebrow: "Tentang brand",
    title: "Dibuat untuk dipakai setiap hari.",
    body: "Potongan yang bersih, bahan yang nyaman, dan warna yang mudah dipadukan. Setiap produk dibuat dalam jumlah terbatas dan diperiksa sebelum dikirim.",
    cta: { label: "Cerita kami", href: "/about" },
  },

  whatsapp: {
    defaultMessage: `Halo, saya ingin bertanya tentang produk ${siteName}.`,
    productMessage: (productName: string) =>
      `Halo, saya ingin bertanya tentang produk ${productName} di ${siteName}.`,
    orderMessage: (orderNumber: string) =>
      `Halo, saya ingin bertanya tentang pesanan saya dengan nomor ${orderNumber}.`,
  },

  about: {
    title: "Tentang Kami",
    intro: `${siteName} adalah brand pakaian lokal yang berfokus pada koleksi esensial: kaos, kemeja, dan pakaian harian yang mudah dipadukan.`,
    sections: [
      {
        heading: "Cerita Kami",
        body: [
          "Kami percaya pakaian terbaik adalah pakaian yang paling sering dipakai. Karena itu setiap produk kami rancang dengan potongan yang bersih, bahan yang nyaman, dan warna yang mudah dipadupadankan.",
          "Seluruh produk diproduksi dalam jumlah terbatas dan melalui pemeriksaan kualitas sebelum dikirim ke pelanggan.",
        ],
      },
      {
        heading: "Komitmen Kami",
        body: [
          "Bahan yang dipilih dengan teliti, jahitan yang rapi, dan ukuran yang konsisten.",
          "Layanan pelanggan yang responsif melalui WhatsApp pada jam operasional.",
        ],
      },
    ],
  },

  contact: {
    title: "Kontak",
    intro: "Ada pertanyaan tentang produk, ukuran, atau pesanan? Hubungi kami melalui salah satu kanal berikut.",
    email: "halo@namabrand.id",
    phoneDisplay: "+62 812-3456-7890",
    address: "Jl. Contoh No. 1, Kebayoran Baru, Jakarta Selatan 12120",
    hours: "Senin – Sabtu, 09.00 – 17.00 WIB",
  },

  returnPolicy: {
    title: "Kebijakan Pengembalian",
    intro: "Kami ingin kamu puas dengan setiap pembelian. Jika ada kendala, berikut ketentuan pengembalian kami.",
    sections: [
      {
        heading: "Syarat Pengembalian",
        items: [
          "Pengajuan dilakukan paling lambat 3 hari setelah paket diterima.",
          "Produk belum dipakai, belum dicuci, dan label masih terpasang.",
          "Sertakan video unboxing sebagai bukti untuk produk cacat atau salah kirim.",
        ],
      },
      {
        heading: "Cara Mengajukan",
        items: [
          "Hubungi kami melalui WhatsApp dengan menyertakan nomor pesanan.",
          "Tim kami akan memverifikasi dan memberikan instruksi pengiriman balik.",
          "Penukaran ukuran mengikuti ketersediaan stok.",
        ],
      },
      {
        heading: "Pengembalian Dana",
        items: [
          "Pengembalian dana untuk produk cacat atau salah kirim diproses manual setelah barang kami terima.",
          "Ongkos kirim pengembalian untuk penukaran ukuran ditanggung pembeli.",
        ],
      },
    ],
  },
} as const;

/** Tautan WhatsApp: https://wa.me/{nomor}?text={pesan} */
export function whatsappUrl(message: string): string {
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
