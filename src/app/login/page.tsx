import Link from "next/link";

import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";

import { LoginForm } from "./login-form";

export const metadata = {
  title: "Sign in | FakeCheck",
};

export default function LoginPage() {
  return (
    <PageShell
      title="Sign in"
      description="Brands and regulators use the same login."
      breadcrumb={
        <Link href="/" className="hover:underline">
          FakeCheck
        </Link>
      }
    >
      <div className="max-w-md">
        <Card>
          <LoginForm />
        </Card>

        <p className="mt-4 text-sm text-zinc-600">
          No account yet?{" "}
          <Link href="/signup" className="font-medium hover:underline">
            Create a brand account
          </Link>
          .
        </p>
      </div>
    </PageShell>
  );
}
