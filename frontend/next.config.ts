import type { NextConfig } from "next";

const target = process.env.API_PROXY_TARGET ?? "http://127.0.0.1:4000";

const nextConfig: NextConfig = {
  // NOTE(scope): Cache Components (default create-next-app 16) sengaja TIDAK diaktifkan.
  // Semua data toko diambil per request (`cache: 'no-store'`, CONTEXT.md 5.2) sehingga model
  // SSR klasik lebih sederhana, dan `next build` tidak bergantung pada API yang sedang hidup.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Foto produk (/uploads, diambil dari backend lewat rewrites di bawah) dan banner (/banners di
    // folder public) dikecilkan otomatis sesuai lebar layar. Path lain ditolak.
    localPatterns: [
      { pathname: "/uploads/**", search: "" },
      { pathname: "/banners/**", search: "" },
    ],
    // Nama file unggahan selalu unik, jadi hasil pengecilan aman disimpan 31 hari.
    minimumCacheTTL: 2678400,
  },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${target}/api/:path*` },
      { source: "/uploads/:path*", destination: `${target}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
