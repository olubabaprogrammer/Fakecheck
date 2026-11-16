import Link from "next/link";

import { logout } from "@/app/login/actions";
import { getCurrentUser } from "@/lib/auth";

export async function SessionHeader() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="font-semibold">
          FakeCheck
        </Link>

        {user ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-zinc-600">
              {user.email} ({user.role})
            </span>
            <form action={logout}>
              <button
                type="submit"
                className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium transition hover:bg-zinc-100"
              >
                Log out
              </button>
            </form>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/login"
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium transition hover:bg-zinc-100"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-zinc-700"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
