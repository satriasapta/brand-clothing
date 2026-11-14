import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

const policy = siteConfig.returnPolicy;

export const metadata: Metadata = {
  title: policy.title,
  description: policy.intro,
};

export default function ReturnPolicyPage() {
  return (
    <div className="container-shop pt-10 pb-8 sm:pt-16">
      <div className="max-w-2xl">
      <h1 className="display text-[clamp(2.5rem,10.5vw,5rem)]">{policy.title}</h1>
      <p className="mt-6 text-lg leading-8 text-foreground/80">{policy.intro}</p>
      <div className="prose-shop mt-4">
        {policy.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            <ul>
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      </div>
    </div>
  );
}
