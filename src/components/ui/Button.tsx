import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { ArrowRightIcon } from "@/components/ui/Icons";

type Variant = "primary" | "secondary";

const variants: Record<Variant, string> = {
  primary:
    "bg-ink text-background hover:bg-ink/85",
  secondary:
    "border border-border bg-transparent text-ink hover:border-ink/40 hover:bg-muted/60",
};

const base =
  "group inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] motion-safe:transition-all motion-safe:duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss disabled:cursor-not-allowed disabled:opacity-50";

export function Button({
  variant = "primary",
  trailingArrow = false,
  className = "",
  children,
  ...props
}: ComponentProps<"button"> & {
  variant?: Variant;
  trailingArrow?: boolean;
  children?: ReactNode;
}) {
  return (
    <button
      {...props}
      className={`${base} ${variants[variant]} ${className}`}
    >
      <span>{children}</span>
      {trailingArrow ? (
        <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1" />
      ) : null}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  trailingArrow = false,
  className = "",
  children,
  ...props
}: ComponentProps<typeof Link> & {
  variant?: Variant;
  trailingArrow?: boolean;
  children?: ReactNode;
}) {
  return (
    <Link {...props} className={`${base} ${variants[variant]} ${className}`}>
      <span>{children}</span>
      {trailingArrow ? (
        <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1" />
      ) : null}
    </Link>
  );
}
