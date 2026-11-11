import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/account/auth-forms";
import { AuthShell } from "@/components/account/auth-shell";
import { authHref, safeNextPath } from "@/lib/next-path";
import { getSessionCustomer } from "@/lib/session-server";

export const metadata: Metadata = {
  title: "Buat Akun",
  robots: { index: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function RegisterPage({ searchParams }: { searchParams: SearchParams }) {
  const rawNext = (await searchParams).next;
  const next = safeNextPath(Array.isArray(rawNext) ? rawNext[0] : rawNext);
  if (await getSessionCustomer()) redirect(next);

  return (
    <AuthShell
      title="Buat akun"
      intro="Cukup sekali isi. Setelah itu alamat dan nomor HP tersimpan, jadi pesanan berikutnya tinggal pilih."
      footer={
        <>
          Sudah punya akun?{" "}
          <Link href={authHref("/login", next)} className="link-underline text-foreground">
            Masuk
          </Link>
        </>
      }
    >
      <RegisterForm next={next} />
    </AuthShell>
  );
}
