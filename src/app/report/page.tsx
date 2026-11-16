import Link from "next/link";
import { Suspense } from "react";

import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";

import { ReportForm } from "./report-form";

export const metadata = {
  title: "Report a fake | FakeCheck",
};

export default function ReportPage({ searchParams }: PageProps<"/report">) {
  return (
    <PageShell
      title="Report a fake"
      description="Tell us about a product you think is fake. No account needed."
      breadcrumb={
        <Link href="/" className="hover:underline">
          FakeCheck
        </Link>
      }
    >
      <div className="max-w-xl">
        <Card>
          <Suspense fallback={<p className="text-sm text-zinc-600">Loading form...</p>}>
            <ReportLoader searchParams={searchParams} />
          </Suspense>
        </Card>
      </div>
    </PageShell>
  );
}

async function ReportLoader({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const query = await searchParams;

  if (first(query.sent) === "1") {
    return (
      <div className="space-y-3">
        <p className="text-sm font-medium text-green-700">
          Thank you. A regulator will look at your report.
        </p>
        <p className="text-sm text-zinc-600">
          You can close this page. If the product was fake, do not use it.
        </p>
      </div>
    );
  }

  const code = first(query.code).toUpperCase();
  const region = first(query.region);
  const category = first(query.category);

  return (
    <ReportForm
      initialCode={code}
      initialRegion={region}
      initialCategory={category}
    />
  );
}

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}
