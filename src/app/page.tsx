import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";

import { SessionLinks } from "@/components/SessionLinks";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-zinc-50 px-6 py-16">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight">FakeCheck</h1>
        <p className="mt-2 text-zinc-600">
          Codes for real products. Scans that prove they are real.
        </p>
      </div>

      <Suspense fallback={<p className="text-zinc-500">Loading counts...</p>}>
        <Counts />
      </Suspense>

      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/verify"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700"
        >
          Verify a product
        </Link>
        <Link
          href="/brand"
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:bg-zinc-100"
        >
          Manage batches
        </Link>
        <Link
          href="/brand/dashboard"
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:bg-zinc-100"
        >
          Brand dashboard
        </Link>
        <Link
          href="/regulator"
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:bg-zinc-100"
        >
          Regulator view
        </Link>
      </div>

      <Suspense fallback={null}>
        <SessionLinks />
      </Suspense>
    </main>
  );
}

async function Counts() {
  await connection();

  const user = await getCurrentUser();

  // A brand only ever sees its own numbers. Everyone else sees the size of
  // the platform.
  if (user && user.role === "BRAND" && user.brandId) {
    const brandId = user.brandId;
    const [batches, codes, scans] = await Promise.all([
      prisma.batch.count({ where: { brandId } }),
      prisma.code.count({ where: { batch: { brandId } } }),
      prisma.scanEvent.count({ where: { code: { batch: { brandId } } } }),
    ]);

    return <Stats stats={[
      { label: "Your batches", value: batches },
      { label: "Your codes", value: codes },
      { label: "Your scans", value: scans },
    ]} />;
  }

  const [brands, batches, codes] = await Promise.all([
    prisma.brand.count(),
    prisma.batch.count(),
    prisma.code.count(),
  ]);

  return <Stats stats={[
    { label: "Brands", value: brands },
    { label: "Batches", value: batches },
    { label: "Codes", value: codes },
  ]} />;
}

function Stats({
  stats,
}: {
  stats: { label: string; value: number }[];
}) {
  return (
    <div className="grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-lg border border-zinc-200 bg-white p-6 text-center"
        >
          <p className="text-4xl font-semibold tabular-nums">{stat.value}</p>
          <p className="mt-1 text-sm uppercase tracking-wide text-zinc-500">
            {stat.label}
          </p>
        </div>
      ))}
    </div>
  );
}
