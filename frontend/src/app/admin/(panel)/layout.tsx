import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { ApiError } from "@/lib/api-client";
import { serverGet } from "@/lib/api-server";
import type { AdminUser } from "@/types/api";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

/** Guard server-side: cookie admin_token → GET /admin/auth/me; 401 → /admin/login. */
async function getCurrentAdmin(): Promise<AdminUser | null> {
  const token = (await cookies()).get("admin_token")?.value;
  if (!token) return null;

  try {
    const { admin } = await serverGet<{ admin: AdminUser }>("/admin/auth/me", { adminToken: token });
    return admin;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <div className="admin-root flex flex-1 flex-col bg-[#fafafa] lg:flex-row">
      <AdminSidebar admin={admin} />
      <div className="min-w-0 flex-1">
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
