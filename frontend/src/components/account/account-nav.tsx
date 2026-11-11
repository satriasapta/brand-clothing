"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useLogout } from "@/lib/account";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/account", label: "Pesanan" },
  { href: "/account/addresses", label: "Alamat" },
  { href: "/account/profile", label: "Profil" },
];

export function AccountNav() {
  const pathname = usePathname();
  const logout = useLogout();
  const [leaving, setLeaving] = useState(false);

  async function handleLogout() {
    setLeaving(true);
    try {
      await logout();
    } catch {
      setLeaving(false);
      toast.error("Gagal keluar, coba lagi.");
    }
  }

  const itemClass = "shrink-0 border-b-2 py-3 text-[15px] lg:border-b-0 lg:border-l-2 lg:py-1.5 lg:pl-4";

  return (
    <nav
      aria-label="Menu akun"
      className="scrollbar-none -mx-4 flex gap-6 overflow-x-auto border-b px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:border-b-0 lg:px-0"
    >
      {LINKS.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              itemClass,
              active
                ? "border-foreground font-medium"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {link.label}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={handleLogout}
        disabled={leaving}
        className={cn(itemClass, "border-transparent text-left text-muted-foreground hover:text-foreground lg:mt-4")}
      >
        {leaving ? "Keluar…" : "Keluar"}
      </button>
    </nav>
  );
}
