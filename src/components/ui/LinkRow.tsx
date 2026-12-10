import Link from "next/link";

import { ArrowRightIcon } from "@/components/ui/Icons";

export function LinkRow({
  href,
  label,
  meta,
  dark = false,
}: {
  href: string;
  label: string;
  meta?: string;
  dark?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group flex min-h-11 items-center justify-between gap-4 border-b py-3.5 motion-safe:transition-colors motion-safe:duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss ${
        dark
          ? "border-background/15 text-background/85 hover:text-background"
          : "border-border text-ink hover:text-moss-text"
      }`}
    >
      <span className="text-[15px] font-normal">{label}</span>
      <span className="flex items-center gap-3">
        {meta ? (
          <span
            className={`text-xs font-medium uppercase tracking-[0.12em] ${
              dark ? "text-background/50" : "text-muted-text"
            }`}
          >
            {meta}
          </span>
        ) : null}
        <ArrowRightIcon className="h-4 w-4 shrink-0 opacity-0 -translate-x-2 motion-safe:transition-all motion-safe:duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
      </span>
    </Link>
  );
}
