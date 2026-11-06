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
      className="fixed right-4 bottom-4 z-40 inline-flex h-14 items-center gap-2 rounded-full bg-[#25D366] px-4 text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition hover:brightness-95 sm:right-6 sm:bottom-6 sm:px-5"
    >
      <MessageCircle className="size-6" strokeWidth={2} />
      <span className="hidden text-sm font-semibold sm:inline">WhatsApp</span>
    </a>
  );
}
