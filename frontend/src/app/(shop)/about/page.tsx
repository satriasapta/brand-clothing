import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

const about = siteConfig.about;

export const metadata: Metadata = {
  title: about.title,
  description: about.intro,
};

export default function AboutPage() {
  return (
    <div className="container-shop pt-10 pb-8 sm:pt-16">
      <div className="max-w-2xl">
        <h1 className="display text-[clamp(2.75rem,12vw,5.5rem)]">{about.title}</h1>
        <p className="mt-6 text-lg leading-8 text-foreground/80">{about.intro}</p>
        <div className="prose-shop mt-4">
          {about.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}
        </div>
        <Button asChild size="xl" className="mt-10">
          <Link href="/products">Lihat produk</Link>
        </Button>
      </div>
    </div>
  );
}
