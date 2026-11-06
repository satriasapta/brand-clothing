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
    <div className="container-shop max-w-3xl pt-12 pb-8 sm:pt-20">
      <h1 className="heading-display text-5xl sm:text-7xl">{about.title}</h1>
      <p className="mt-6 text-lg leading-8 text-foreground/85">{about.intro}</p>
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
      <Button asChild size="lg" className="mt-10">
        <Link href="/products">Lihat Koleksi</Link>
      </Button>
    </div>
  );
}
