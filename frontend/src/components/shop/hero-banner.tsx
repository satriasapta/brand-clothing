import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

export function HeroBanner() {
  const hero = siteConfig.hero;

  return (
    <section aria-labelledby="hero-title">
      <div className="container-shop">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface sm:aspect-[16/9] lg:aspect-[21/9]">
          <Image
            src={hero.image}
            alt={hero.imageAlt}
            fill
            priority
            unoptimized
            sizes="100vw"
            className="object-cover"
          />
        </div>
      </div>
      <div className="container-shop flex flex-col items-center py-10 text-center sm:py-14">
        <p className="text-[15px] font-medium">{hero.eyebrow}</p>
        <h1 id="hero-title" className="heading-display mt-3 max-w-5xl text-[52px] sm:text-7xl lg:text-[96px]">
          {hero.title}
        </h1>
        <p className="mt-5 max-w-xl text-[15px] leading-7 text-foreground/80">{hero.subtitle}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button
            asChild
            size="lg"
            className="group shadow-[0_8px_24px_-10px_rgb(17_17_17_/_0.7)] transition-transform hover:-translate-y-0.5"
          >
            <Link href={hero.primaryCta.href}>
              {hero.primaryCta.label}
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href={hero.secondaryCta.href}>{hero.secondaryCta.label}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
