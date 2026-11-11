import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { siteConfig, whatsappUrl } from "@/config/site";

const contact = siteConfig.contact;

export const metadata: Metadata = {
  title: contact.title,
  description: contact.intro,
};

export default function ContactPage() {
  const items = [
    { label: "WhatsApp", value: contact.phoneDisplay },
    { label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    { label: "Alamat", value: contact.address },
    { label: "Jam operasional", value: contact.hours },
  ];

  return (
    <div className="container-shop pt-10 pb-8 sm:pt-16">
      <div className="max-w-2xl">
      <h1 className="heading-display text-4xl sm:text-6xl">{contact.title}</h1>
      <p className="mt-6 text-lg leading-8 text-foreground/80">{contact.intro}</p>

      <dl className="mt-10 border-t border-foreground">
        {items.map((item) => (
          <div key={item.label} className="grid gap-1 border-b py-4 sm:grid-cols-[180px_1fr] sm:gap-6">
            <dt className="text-sm text-muted-foreground">{item.label}</dt>
            <dd className="text-[15px]">
              {item.href ? (
                <a href={item.href} className="link-underline">
                  {item.value}
                </a>
              ) : (
                item.value
              )}
            </dd>
          </div>
        ))}
      </dl>

      {siteConfig.whatsappNumber && (
        <Button asChild size="xl" className="mt-10 w-full sm:w-auto">
          <a href={whatsappUrl(siteConfig.whatsapp.defaultMessage)} target="_blank" rel="noopener noreferrer">
            Chat via WhatsApp
          </a>
        </Button>
      )}
      </div>
    </div>
  );
}
