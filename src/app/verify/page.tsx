import Link from "next/link";
import { Suspense } from "react";

import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";

import { VerifyForm } from "./verify-form";

export const metadata = {
  title: "Verify a product | FakeCheck",
};

export default function VerifyPage({ searchParams }: PageProps<"/verify">) {
  return (
    <PageShell
      title="Verify a product"
      description="Enter the code printed on the pack to see if it is genuine."
      breadcrumb={
        <Link
          href="/"
          className="hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss"
        >
          FakeCheck
        </Link>
      }
    >
      <div className="mx-auto max-w-2xl">
        <Card>
          <Suspense
            fallback={<p className="text-[15px] text-muted-text">Loading...</p>}
          >
            <VerifyFormLoader searchParams={searchParams} />
          </Suspense>
        </Card>
      </div>
    </PageShell>
  );
}

async function VerifyFormLoader({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const query = await searchParams;
  const code = Array.isArray(query.code) ? query.code[0] : query.code;

  return <VerifyForm initialCode={code ?? ""} />;
}
