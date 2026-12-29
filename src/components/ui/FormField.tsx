import type { ReactNode } from "react";

import { AlertCircleIcon } from "@/components/ui/Icons";

export const inputClassName =
  "w-full min-h-11 rounded-xl border border-border bg-white/[0.06] px-3.5 py-2.5 text-[15px] text-ink placeholder:text-muted-text/60 motion-safe:transition-colors motion-safe:duration-200 focus:border-ice focus:bg-white/[0.09] focus:outline-none focus:ring-2 focus:ring-ice/25";

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-[13px] font-medium text-ice"
      >
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p className="mt-1.5 text-xs leading-relaxed text-muted-text">{hint}</p>
      ) : null}
      {error ? (
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-terracotta-text">
          <AlertCircleIcon className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
