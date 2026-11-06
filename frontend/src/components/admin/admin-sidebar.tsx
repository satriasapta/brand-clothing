"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { ExternalLink, LayoutDashboard, LogOut, Menu, Package, ShoppingCart, Tags, Truck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { siteConfig } from "@/config/site";
import { api, getErrorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { AdminUser } from "@/types/api";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Pesanan", icon: ShoppingCart },
  { href: "/admin/products", label: "Produk", icon: Package },
  { href: "/admin/categories", label: "Kategori", icon: Tags },
  { href: "/admin/settings/shipping", label: "Pengiriman", icon: Truck },
];

function SidebarContent({ admin, onNavigate }: { admin: AdminUser; onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();

  const logout = useMutation({
    mutationFn: () => api.post<null>("/admin/auth/logout"),
    onSuccess: () => {
      router.replace("/admin/login");
      router.refresh();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <Link href="/admin" onClick={onNavigate} className="font-display text-2xl uppercase tracking-tight">
          {siteConfig.name}
        </Link>
        <p className="text-xs text-muted-foreground">Panel Admin</p>
      </div>

      <nav className="flex-1 space-y-0.5 px-3" aria-label="Menu admin">
        {NAV_ITEMS.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                active ? "bg-foreground text-background" : "text-foreground/75 hover:bg-muted hover:text-foreground",
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-foreground/75 hover:bg-muted hover:text-foreground"
        >
          <ExternalLink className="size-4" /> Lihat Toko
        </a>
      </nav>

      <div className="border-t px-5 py-4">
        <p className="truncate text-sm font-medium">{admin.name}</p>
        <p className="truncate text-xs text-muted-foreground">{admin.email}</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3 w-full"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          <LogOut /> Keluar
        </Button>
      </div>
    </div>
  );
}

export function AdminSidebar({ admin }: { admin: AdminUser }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r bg-background lg:block">
        <SidebarContent admin={admin} />
      </aside>

      {/* Mobile */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background px-4 lg:hidden">
        <Link href="/admin" className="font-display text-xl uppercase tracking-tight">
          {siteConfig.name}
        </Link>
        <Button variant="ghost" size="icon" aria-label="Buka menu admin" onClick={() => setOpen(true)}>
          <Menu className="size-5" />
        </Button>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0" showCloseButton>
          <SheetHeader className="sr-only">
            <SheetTitle>Menu Admin</SheetTitle>
            <SheetDescription>Navigasi panel admin</SheetDescription>
          </SheetHeader>
          <SidebarContent admin={admin} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}
