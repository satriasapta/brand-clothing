import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  loading,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  href?: string;
  loading?: boolean;
}) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-full bg-muted">
          <Icon className="size-4" />
        </span>
      </div>
      <p className={cn("mt-3 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl", loading && "animate-pulse text-muted-foreground")}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </>
  );

  const className = "block rounded-xl bg-background p-5 ring-1 ring-foreground/10";
  return href ? (
    <Link href={href} className={cn(className, "transition hover:ring-foreground/30")}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}
