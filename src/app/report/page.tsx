import Link from "next/link";
import { Suspense } from "react";

import { Card } from "@/components/ui/Card";
import { CheckCircleIcon } from "@/components/ui/Icons";

import { ReportForm } from "./report-form";

export const metadata = {
  title: "Report a fake | FakeCheck",
};

export default function ReportPage({ searchParams }: PageProps<"/report">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6 md:py-20">
      <div className="w-full max-w-xl">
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
          Report a fake
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-text">
          Tell us about a product you think is fake. No account needed.
        </p>

        <div className="mt-7">
          <Card>
            <Suspense
              fallback={
                <p className="text-[15px] text-muted-text">Loading form...</p>
              }
            >
              <ReportLoader searchParams={searchParams} />
            </Suspense>
          </Card>
        </div>
      </div>
    </main>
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
      <div className="space-y-3 rounded-xl border border-moss/30 bg-moss/12 p-5">
        <p className="flex items-center gap-2 text-[15px] font-medium text-moss-text">
          <CheckCircleIcon className="h-5 w-5 shrink-0" />
          <span>Thank you. A regulator will look at your report.</span>
        </p>
        <p className="text-sm leading-relaxed text-muted-text">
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
