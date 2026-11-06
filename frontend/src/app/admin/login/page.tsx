import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/admin/login-form";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Login Admin",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-surface px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Link href="/" className="font-display text-3xl uppercase tracking-tight">
            {siteConfig.name}
          </Link>
          <p className="mt-2 text-sm text-muted-foreground">Panel Admin</p>
        </div>
        <div className="rounded-xl bg-background p-6 shadow-sm ring-1 ring-foreground/5 sm:p-8">
          <h1 className="mb-6 text-xl font-semibold">Masuk</h1>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
