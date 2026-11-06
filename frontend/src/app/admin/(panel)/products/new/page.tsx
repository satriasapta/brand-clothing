import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/admin-ui";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Tambah Produk" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader
        title="Tambah Produk"
        description="Isi data produk dan varian awal. Gambar diunggah setelah produk disimpan."
        backHref="/admin/products"
        backLabel="Daftar produk"
      />
      <ProductForm />
    </>
  );
}
