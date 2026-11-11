import type { Metadata } from "next";
import { AddressBook } from "@/components/account/address-book";

export const metadata: Metadata = { title: "Alamat" };

export default function AccountAddressesPage() {
  return (
    <section aria-labelledby="addresses-title">
      <h1 id="addresses-title" className="mb-5 text-xl font-semibold tracking-tight">
        Alamat
      </h1>
      <AddressBook />
    </section>
  );
}
