import Link from "next/link";

import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";

import { SignupForm } from "./signup-form";

export const metadata = {
  title: "Create a brand account | FakeCheck",
};

export default function SignupPage() {
  return (
    <PageShell
      title="Create a brand account"
      description="Start generating codes for your products."
      breadcrumb={
        <Link href="/" className="hover:underline">
          FakeCheck
        </Link>
      }
    >
      <div className="max-w-md">
        <Card>
          <SignupForm />
        </Card>

        <p className="mt-4 text-sm text-zinc-600">
          Already have an account?{" "}
          <Link href="/login" className="font-medium hover:underline">
            Log in
          </Link>
          .
        </p>
      </div>
    </PageShell>
  );
}
