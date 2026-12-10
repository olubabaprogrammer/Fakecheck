import Link from "next/link";

import { Card } from "@/components/ui/Card";

import { SignupForm } from "./signup-form";

export const metadata = {
  title: "Create a brand account | FakeCheck",
};

export default function SignupPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6 md:py-20">
      <div className="w-full max-w-md">
        <nav
          aria-label="Breadcrumb"
          className="mb-3 text-xs font-medium uppercase tracking-[0.12em] text-muted-text"
        >
          <Link
            href="/"
            className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
          >
            FakeCheck
          </Link>
        </nav>

        <h1 className="text-3xl font-light tracking-tight text-ink sm:text-4xl">
          Create a brand account
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-text">
          Start generating codes for your products.
        </p>

        <div className="mt-7">
          <Card>
            <SignupForm />
          </Card>
        </div>

        <p className="mt-5 text-sm text-muted-text">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-ink underline decoration-border underline-offset-4 hover:decoration-moss focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
          >
            Log in
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
