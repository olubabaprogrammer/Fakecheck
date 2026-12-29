import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { ArrowRightIcon } from "@/components/ui/Icons";

type Variant = "primary" | "secondary";

const variants: Record<Variant, string> = {
  primary: "bg-[#cbe1f1] text-[#071322] hover:bg-[#dcecf8]",
  secondary:
    "border border-border bg-white/[0.05] text-ink hover:bg-white/[0.12]",
};

const base =
  "group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium motion-safe:transition-colors motion-safe:duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice disabled:cursor-not-allowed disabled:opacity-50";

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
    <button {...props} className={`${base} ${variants[variant]} ${className}`}>
      <span>{children}</span>
      {trailingArrow ? (
        <ArrowRightIcon className="h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1" />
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
        <ArrowRightIcon className="h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1" />
      ) : null}
    </Link>
  );
}
