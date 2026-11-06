import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig, whatsappUrl } from "@/config/site";

const contact = siteConfig.contact;

export const metadata: Metadata = {
  title: contact.title,
  description: contact.intro,
};

export default function ContactPage() {
  const items = [
    { icon: MessageCircle, label: "WhatsApp", value: contact.phoneDisplay },
    { icon: Mail, label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    { icon: MapPin, label: "Alamat", value: contact.address },
    { icon: Clock, label: "Jam operasional", value: contact.hours },
  ];

  return (
    <div className="container-shop max-w-3xl pt-12 pb-8 sm:pt-20">
      <h1 className="heading-display text-5xl sm:text-7xl">{contact.title}</h1>
      <p className="mt-6 text-lg leading-8 text-foreground/85">{contact.intro}</p>

      <dl className="mt-10 divide-y border-y">
        {items.map((item) => (
          <div key={item.label} className="flex gap-4 py-5">
            <item.icon className="mt-0.5 size-5 shrink-0" strokeWidth={1.5} />
            <div>
              <dt className="text-sm text-muted-foreground">{item.label}</dt>
              <dd className="mt-0.5 text-[15px] font-medium">
                {item.href ? (
                  <a href={item.href} className="underline-offset-4 hover:underline">
                    {item.value}
                  </a>
                ) : (
                  item.value
                )}
              </dd>
            </div>
          </div>
        ))}
      </dl>

      {siteConfig.whatsappNumber && (
        <Button asChild size="xl" className="mt-10 w-full sm:w-auto">
          <a href={whatsappUrl(siteConfig.whatsapp.defaultMessage)} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-5" /> Chat via WhatsApp
          </a>
        </Button>
      )}
    </div>
  );
}
