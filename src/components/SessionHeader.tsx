import Link from "next/link";

import { logout } from "@/app/login/actions";
import { getCurrentUser } from "@/lib/auth";

export async function SessionHeader() {
  const user = await getCurrentUser();

  const dashboardHref =
    user?.role === "REGULATOR" ? "/regulator" : "/brand";
  const displayName =
    user?.role === "BRAND"
      ? user.brandName || "Brand"
      : user?.role === "REGULATOR"
      ? "Regulator"
      : "";
  const initial = displayName.trim().charAt(0).toUpperCase() || "B";

  return (
    <header
      data-site-header
      className="border-b border-border bg-[#040d1a]/70 text-ink backdrop-blur-md"
    >
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 sm:gap-6">
          <Link
            href="/"
            className="inline-flex h-9 items-center text-lg font-medium leading-none tracking-[-0.03em] text-ink sm:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
          >
            FakeCheck
          </Link>
          {user && (
            <Link
              href={dashboardHref}
              className="inline-flex h-9 items-center text-sm font-medium leading-none text-ice motion-safe:transition-colors hover:text-ink sm:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
            >
              Dashboard
            </Link>
          )}
        </div>

        {user ? (
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
            <span
              data-header-part="name"
              title={displayName}
              aria-label={displayName}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold leading-none tracking-normal text-[#1D4ED8]"
            >
              {initial}
            </span>
            <form action={logout} className="flex items-center">
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center rounded-xl border border-border bg-white/[0.06] px-3.5 text-sm font-medium leading-none text-ink motion-safe:transition-colors hover:bg-white/[0.12] sm:min-h-11 sm:px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
              >
                Log out
              </button>
            </form>
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-xl border border-border bg-white/[0.06] px-3.5 text-sm font-medium leading-none text-ink motion-safe:transition-colors hover:bg-white/[0.12] sm:min-h-11 sm:px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-9 items-center justify-center rounded-xl bg-[#cbe1f1] px-3.5 text-sm font-medium leading-none text-[#071322] motion-safe:transition-colors hover:bg-[#dcecf8] sm:min-h-11 sm:px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
