import Link from "next/link";

import { getCurrentUser } from "@/lib/auth";

/**
 * Links for visitors who are not signed in. Signed in visitors already have
 * the header and the pages they belong to.
 */
export async function SessionLinks() {
  const user = await getCurrentUser();

  if (user) {
    return null;
  }

  return (
    <div className="flex flex-wrap justify-center gap-3">
      <Link
        href="/login"
        className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:bg-zinc-100"
      >
        Log in
      </Link>
      <Link
        href="/signup"
        className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:bg-zinc-100"
      >
        Sign up
      </Link>
    </div>
  );
}
