"use client";

import { MessageCircle } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { siteConfig, whatsappUrl } from "@/config/site";

// Pesan WhatsApp per halaman: halaman memasang <WhatsAppMessage text="..." />,
// tombol melayang di layout membaca pesan tersebut (default jika tidak ada).

let currentMessage: string | null = null;
const listeners = new Set<() => void>();

function setMessage(message: string | null) {
  currentMessage = message;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function WhatsAppMessage({ text }: { text: string }) {
  useEffect(() => {
    setMessage(text);
    return () => setMessage(null);
  }, [text]);
  return null;
}

export function WhatsAppButton() {
  const message = useSyncExternalStore(
    subscribe,
    () => currentMessage,
    () => null,
  );

  if (!siteConfig.whatsappNumber) return null;

  return (
    <a
      href={whatsappUrl(message ?? siteConfig.whatsapp.defaultMessage)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat via WhatsApp"
      // Naik otomatis bila ada bar yang menempel di bawah layar (--bottom-bar-h), agar tidak bertumpuk.
      style={{ bottom: "calc(1rem + var(--bottom-bar-h, 0px) + env(safe-area-inset-bottom, 0px))" }}
      className="fixed right-4 z-40 inline-flex size-13 items-center justify-center rounded-full bg-[#178a43] text-white shadow-[0_6px_18px_rgba(0,0,0,0.18)] transition-[bottom,background-color,transform] duration-300 ease-smooth hover:bg-[#126e36] active:scale-95 sm:right-6"
    >
      <MessageCircle className="size-6" strokeWidth={1.8} />
    </a>
  );
}
