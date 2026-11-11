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
      className="fixed right-4 bottom-4 z-40 inline-flex size-13 items-center justify-center rounded-full bg-[#1faa53] text-white shadow-[0_6px_18px_rgba(0,0,0,0.16)] transition hover:bg-[#178a43] sm:right-6 sm:bottom-6"
    >
      <MessageCircle className="size-6" strokeWidth={1.8} />
    </a>
  );
}
