import { connection } from "next/server";
import { Suspense } from "react";

import { Audience } from "@/components/landing/Audience";
import { Categories } from "@/components/landing/Categories";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LimitsStrip } from "@/components/landing/LimitsStrip";
import { TrustStats, TrustStatsSkeleton } from "@/components/landing/TrustStats";
import { WhatWeCatch } from "@/components/landing/WhatWeCatch";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-10 px-4 py-8">
      <main className="space-y-10">
        <Hero />

        <Categories />

        <section aria-labelledby="trust-title" className="space-y-4">
          <p>Live counts</p>
          <h2 id="trust-title">The platform, in numbers.</h2>
          <p>A signed-in brand sees its own counts.</p>

          <Suspense fallback={<TrustStatsSkeleton />}>
            <Counts />
          </Suspense>
        </section>

        <HowItWorks />
        <WhatWeCatch />
        <Audience />
        <LimitsStrip />
      </main>

      <LandingFooter />
    </div>
  );
}

async function Counts() {
  await connection();

  const user = await getCurrentUser();

  if (user && user.role === "BRAND" && user.brandId) {
    const brandId = user.brandId;
    const [batches, codes, scans] = await Promise.all([
      prisma.batch.count({ where: { brandId } }),
      prisma.code.count({ where: { batch: { brandId } } }),
      prisma.scanEvent.count({ where: { code: { batch: { brandId } } } }),
    ]);

    return (
      <TrustStats
        stats={[
          { label: "Your brand", value: 1 },
          { label: "Your batches", value: batches },
          { label: "Your codes", value: codes },
          { label: "Your scans", value: scans },
        ]}
      />
    );
  }

  const [brands, batches, codes, scans] = await Promise.all([
    prisma.brand.count(),
    prisma.batch.count(),
    prisma.code.count(),
    prisma.scanEvent.count(),
  ]);

  return (
    <TrustStats
      stats={[
        { label: "Brands", value: brands },
        { label: "Batches", value: batches },
        { label: "Codes", value: codes },
        { label: "Scans", value: scans },
      ]}
    />
  );
}
