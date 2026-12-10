"use client";

import { useState } from "react";

import { ArrowRightIcon } from "@/components/ui/Icons";

export function HeroVerifyForm() {
  const [code, setCode] = useState("");

  return (
    <form
      action="/verify"
      method="get"
      onSubmit={(event) => {
        const input = event.currentTarget.elements.namedItem("code");

        if (input instanceof HTMLInputElement) {
          const normalized = input.value.trim().toUpperCase();
          input.value = normalized;
          setCode(normalized);
        }
      }}
      className="w-full max-w-xl"
    >
      <label
        htmlFor="hero-code"
        className="block text-xs font-medium uppercase tracking-[0.12em] text-background/65"
      >
        Product code
      </label>
      <div className="mt-2.5 flex flex-col gap-3 sm:flex-row">
        <input
          id="hero-code"
          name="code"
          type="text"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          onBlur={(event) => setCode(event.target.value.trim().toUpperCase())}
          placeholder="7K2M9Q4P8X"
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          required
          className="h-14 min-w-0 flex-1 rounded-xl border border-background/25 bg-background/10 px-4 font-mono text-base uppercase tracking-[0.14em] text-background placeholder:normal-case placeholder:tracking-normal placeholder:text-background/40 motion-safe:transition-colors focus:border-moss focus:bg-background/15 focus:outline-none focus:ring-2 focus:ring-moss/40 sm:text-lg"
        />
        <button
          type="submit"
          className="group inline-flex h-14 min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-background px-7 text-xs font-medium uppercase tracking-[0.12em] text-ink motion-safe:transition-all motion-safe:duration-200 hover:bg-background/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
        >
          <span>Verify</span>
          <ArrowRightIcon className="h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-1" />
        </button>
      </div>
      <p className="mt-2.5 text-sm text-background/60">
        Spaces are trimmed automatically. No account needed.
      </p>
    </form>
  );
}
