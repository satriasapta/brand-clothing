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
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${target}/api/:path*` },
      { source: "/uploads/:path*", destination: `${target}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
