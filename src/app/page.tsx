import { Inter_Tight } from "next/font/google";
import { connection } from "next/server";
import { Suspense } from "react";

import { Anatomy } from "@/components/landing/Anatomy";
import { Audience } from "@/components/landing/Audience";
import { Categories } from "@/components/landing/Categories";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LimitsStrip } from "@/components/landing/LimitsStrip";
import { ScanResultMock } from "@/components/landing/ScanResultMock";
import { StageScroll } from "@/components/landing/StageScroll";
import { TrustStats, TrustStatsSkeleton } from "@/components/landing/TrustStats";
import { WhatWeCatch } from "@/components/landing/WhatWeCatch";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import "./landing.css";

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-inter-tight",
  display: "swap",
});

export default function Home() {
  return (
    <div className={`landing-root ${interTight.variable}`}>
      <main>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var html=document.documentElement;if(html.classList.contains("intro-pending")){return;}var seen=false;try{seen=sessionStorage.getItem("fc-intro-seen")==="1";}catch(error){}var force=false;try{force=new URLSearchParams(window.location.search).get("intro")==="1";}catch(error){}var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;if(window.scrollY!==0||window.location.hash||reduced||window.innerHeight<=700||window.innerWidth<=768||(!force&&seen)){return;}html.classList.add("intro-pending");html.dataset.introDeadline=String(performance.now()+4000);window.setTimeout(function(){html.classList.remove("intro-pending");},4000);})();`,
          }}
        />
        <div className="stage-runway" data-stage-runway>
          <div className="stage" data-stage>
            <Hero />
            <Anatomy />
          </div>
        </div>

        <StageScroll />

        <div className="landing-content">
          <ScanResultMock />

          <Categories />

          <section
            aria-labelledby="trust-title"
            className="landing-section live-counts"
          >
            <div
              className="landing-section__inner live-counts__inner"
              data-reveal
            >
              <div className="live-counts__intro">
                <p className="landing-eyebrow">Live counts</p>
                <h2 id="trust-title" className="landing-heading">
                  The platform, in numbers.
                </h2>
                <p className="landing-copy live-counts__note">
                  A signed-in brand sees its own counts.
                </p>
              </div>

              <div className="live-counts__stats">
                <Suspense fallback={<TrustStatsSkeleton />}>
                  <Counts />
                </Suspense>
              </div>
            </div>
          </section>

          <HowItWorks />
          <WhatWeCatch />
          <Audience />
          <LimitsStrip />
        </div>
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
