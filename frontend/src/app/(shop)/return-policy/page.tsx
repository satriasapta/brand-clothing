import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

const policy = siteConfig.returnPolicy;

export const metadata: Metadata = {
  title: policy.title,
  description: policy.intro,
};

export default function ReturnPolicyPage() {
  return (
    <div className="container-shop max-w-3xl pt-12 pb-8 sm:pt-20">
      <h1 className="heading-display text-5xl sm:text-7xl">{policy.title}</h1>
      <p className="mt-6 text-lg leading-8 text-foreground/85">{policy.intro}</p>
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
  );
}
