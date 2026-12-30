import { connection } from "next/server";

import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { requireRegulatorUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function BrandVerificationCard() {
  await requireRegulatorUser();
  await connection();

  const pending = await prisma.brand.count({ where: { status: "PENDING" } });

  return (
    <Card title="Brand verification">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-[15px] text-muted-text">
          {pending === 0
            ? "No brands are waiting for review."
            : `${pending} ${pending === 1 ? "brand is" : "brands are"} waiting for review.`}
        </p>
        <ButtonLink href="/regulator/brands" variant="secondary" trailingArrow>
          Review brands
        </ButtonLink>
      </div>
    </Card>
  );
}
