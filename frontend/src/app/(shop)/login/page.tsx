import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/account/auth-forms";
import { AuthShell } from "@/components/account/auth-shell";
import { authHref, safeNextPath } from "@/lib/next-path";
import { getSessionCustomer } from "@/lib/session-server";

export const metadata: Metadata = {
  title: "Masuk",
  robots: { index: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const rawNext = (await searchParams).next;
  const next = safeNextPath(Array.isArray(rawNext) ? rawNext[0] : rawNext);
  if (await getSessionCustomer()) redirect(next);

  return (
    <AuthShell
      title="Masuk"
      intro="Masuk untuk memakai alamat tersimpan dan melihat riwayat pesananmu."
      footer={
        <>
          Belum punya akun?{" "}
          <Link href={authHref("/register", next)} className="link-underline text-foreground">
            Buat akun
          </Link>
        </>
      }
    >
      <LoginForm next={next} />
    </AuthShell>
  );
}
