import Link from "next/link";

import { logout } from "@/app/login/actions";
import { getCurrentUser } from "@/lib/auth";

export async function SessionHeader() {
  const user = await getCurrentUser();

  const dashboardHref =
    user?.role === "REGULATOR" ? "/regulator" : "/brand";
  const displayName =
    user?.role === "BRAND"
      ? (user.brandName || "Brand")
      : user?.role === "REGULATOR"
      ? "Regulator"
      : "";

  return (
    <header
      data-site-header
      className="border-b border-border bg-background text-ink"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-base font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
          >
            FakeCheck
          </Link>
          {user && (
            <Link
              href={dashboardHref}
              className="inline-flex min-h-11 items-center text-xs font-medium uppercase tracking-[0.12em] text-muted-text motion-safe:transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
            >
              Dashboard
            </Link>
          )}
        </div>

        {user ? (
          <div className="flex flex-wrap items-center gap-4">
            <span
              data-header-part="name"
              className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text"
            >
              {displayName}
            </span>
            <form action={logout}>
              <button
                type="submit"
                className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-xs font-medium uppercase tracking-[0.12em] text-ink motion-safe:transition-colors hover:border-ink/40 hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
              >
                Log out
              </button>
            </form>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-xs font-medium uppercase tracking-[0.12em] text-ink motion-safe:transition-colors hover:border-ink/40 hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 text-xs font-medium uppercase tracking-[0.12em] text-background motion-safe:transition-colors hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
