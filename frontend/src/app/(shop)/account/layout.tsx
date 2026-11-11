import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AccountNav } from "@/components/account/account-nav";
import { getSessionCustomer } from "@/lib/session-server";

export const metadata: Metadata = {
  title: { default: "Akun", template: "%s | Akun" },
  robots: { index: false, follow: false },
};

/** Guard server-side: tanpa sesi pembeli → halaman masuk. */
export default async function AccountLayout({ children }: { children: ReactNode }) {
  const customer = await getSessionCustomer();
  if (!customer) redirect("/login?next=/account");

  return (
    <div className="container-shop pt-10 pb-8 sm:pt-14">
      <p className="label-caps">Akun</p>
      <p className="heading-display mt-2 text-3xl sm:text-4xl">Halo, {customer.name.split(" ")[0]}</p>

      <div className="mt-8 grid gap-8 lg:mt-12 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-16">
        <AccountNav />
        <div className="max-w-3xl min-w-0">{children}</div>
      </div>
    </div>
  );
}
