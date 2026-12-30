"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { logout } from "@/app/login/actions";
import {
  isEditableStatus,
  statusLabels,
  type BrandStatusValue,
} from "@/lib/verification";

/** The status in words, and a marker when the brand has to do something. */
function VerificationState({ status }: { status: BrandStatusValue }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span className="rounded-md border border-current/40 px-1.5 py-0.5 text-[11px] leading-tight font-medium">
        {status === "NEEDS_INFO" ? "Needs info" : statusLabels[status]}
      </span>
      {isEditableStatus(status) ? (
        <span className="rounded-md bg-amber px-1.5 py-0.5 text-[11px] leading-tight font-semibold text-[#141613]">
          Action needed
        </span>
      ) : null}
    </span>
  );
}

export function BrandShell({
  brandName,
  userEmail,
  status,
  children,
}: {
  brandName: string;
  userEmail: string;
  status: BrandStatusValue;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const initial = brandName.trim().charAt(0).toUpperCase() || "B";
  const userInitial = userEmail.trim().charAt(0).toUpperCase() || "U";

  const navItems = [
    {
      href: "/brand",
      label: "Batches",
      active:
        pathname === "/brand" || pathname.startsWith("/brand/batches"),
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      ),
    },
    {
      href: "/brand/dashboard",
      label: "Analytics",
      active: pathname === "/brand/dashboard",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 20h16M7 16v-5M12 16V7M17 16v-8"
          />
        </svg>
      ),
    },
    {
      href: "/brand/verification",
      label: "Verification",
      active: pathname === "/brand/verification",
      state: <VerificationState status={status} />,
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6zM9 12l2 2 4-4"
          />
        </svg>
      ),
    },
    {
      href: "/verify",
      label: "Verify",
      active: pathname === "/verify",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m9 12.2 2 2 4.2-4.2"
          />
        </svg>
      ),
    },
  ];

  return (
    <div className="brand-shell flex min-h-screen w-full flex-col lg:flex-row">
      {/* Mobile top bar */}
      <div className="border-b border-white/10 bg-[#050c19] px-4 py-3 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/brand"
            className="flex items-center gap-2.5 text-base font-semibold text-ink"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-sm font-bold text-white">
              {initial}
            </span>
            <span className="truncate">{brandName}</span>
          </Link>

          <form action={logout}>
            <button
              type="submit"
              className="rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-ink hover:bg-white/[0.1]"
            >
              Log out
            </button>
          </form>
        </div>

        <nav
          aria-label="Brand navigation"
          className="mt-3 flex flex-wrap gap-1.5"
        >
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice ${
                item.active
                  ? "bg-[#2563EB] text-white"
                  : "text-muted-text hover:bg-white/[0.06] hover:text-ink"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.state}
            </Link>
          ))}
        </nav>
      </div>

      {/* Desktop fixed-width left sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-white/10 bg-[#050c19] px-4 py-6 lg:flex">
        <div>
          <Link
            href="/brand"
            className="flex items-center gap-3 px-2 text-lg font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-base font-bold text-white">
              {initial}
            </span>
            <span className="truncate">{brandName}</span>
          </Link>

          <nav aria-label="Brand navigation" className="mt-8 space-y-1.5">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice ${
                  item.active
                    ? "bg-[#2563EB] text-white shadow-sm"
                    : "text-muted-text hover:bg-white/[0.06] hover:text-ink"
                }`}
              >
                {item.icon}
                <span className="min-w-0 space-y-1.5">
                  <span className="block">{item.label}</span>
                  {item.state}
                </span>
              </Link>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/10 pt-4">
          <div className="flex items-center gap-3 px-1">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-semibold text-white">
              {userInitial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">
                {brandName}
              </p>
              <p className="truncate text-xs text-muted-text">{userEmail}</p>
            </div>
          </div>

          <form action={logout} className="mt-3">
            <button
              type="submit"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-left text-xs font-medium text-muted-text transition-colors hover:bg-white/[0.09] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
            >
              Log out
            </button>
          </form>
        </div>
      </aside>

      {/* Main canvas */}
      <main className="min-w-0 flex-1 bg-[radial-gradient(ellipse_85%_65%_at_85%_15%,#16406e_0%,#091d36_50%,#050d1a_100%)]">
        <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
