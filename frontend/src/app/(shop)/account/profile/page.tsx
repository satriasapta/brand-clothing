import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChangePasswordForm, ProfileForm } from "@/components/account/profile-forms";
import { getSessionCustomer } from "@/lib/session-server";

export const metadata: Metadata = { title: "Profil" };

export default async function AccountProfilePage() {
  const customer = await getSessionCustomer();
  if (!customer) redirect("/login?next=/account/profile");

  return (
    <div className="max-w-md space-y-12">
      <section aria-labelledby="profile-title">
        <h1 id="profile-title" className="mb-5 text-xl font-semibold tracking-tight">
          Profil
        </h1>
        <ProfileForm customer={customer} />
      </section>
      <section aria-labelledby="password-title" className="border-t pt-8">
        <h2 id="password-title" className="mb-5 text-xl font-semibold tracking-tight">
          Ganti password
        </h2>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
