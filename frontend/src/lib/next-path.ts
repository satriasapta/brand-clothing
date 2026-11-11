/** Tujuan redirect setelah login: hanya path internal (cegah open redirect). */
export function safeNextPath(next: string | undefined, fallback = "/account"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}

/** Tautan antar halaman Masuk ↔ Buat Akun yang membawa tujuan redirect. */
export function authHref(page: "/login" | "/register", next: string): string {
  return next === "/account" ? page : `${page}?next=${encodeURIComponent(next)}`;
}
