import "dotenv/config";
import { randomInt } from "node:crypto";

import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";
import { Pool } from "pg";

import { PrismaClient } from "../src/generated/prisma/client";

const CODE_LENGTH = 10;
const CODE_COUNT = 20;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const DEMO_PASSWORD = "Demo12345!";

type DemoBatch = {
  productName: string;
  category: "DRINK" | "FOOD" | "DRUG" | "SUPPLEMENT";
  expectedRegion: string;
  expiryDate: Date | null;
  regulatoryNumber: string | null;
  manufacturerName: string | null;
};

/**
 * The demo batches. The regulatory numbers are made up, they only exist to
 * show the fields.
 */
function demoBatches(): DemoBatch[] {
  const nextYear = new Date();
  nextYear.setUTCFullYear(nextYear.getUTCFullYear() + 1);
  nextYear.setUTCHours(0, 0, 0, 0);

  return [
    {
      productName: "Demo Water 50cl",
      category: "DRINK",
      expectedRegion: "Lagos",
      expiryDate: null,
      regulatoryNumber: null,
      manufacturerName: null,
    },
    {
      productName: "Demo Paracetamol 500mg",
      category: "DRUG",
      expectedRegion: "FCT - Abuja",
      expiryDate: nextYear,
      regulatoryNumber: "NAFDAC-0000-0000-DEMO",
      manufacturerName: "Demo Pharma Ltd",
    },
    {
      productName: "Demo Biscuits",
      category: "FOOD",
      expectedRegion: "Kano",
      expiryDate: nextYear,
      regulatoryNumber: null,
      manufacturerName: "Demo Foods Ltd",
    },
  ];
}

function randomCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Add it to .env");
  }

  const pool = new Pool({ connectionString });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    const brand =
      (await prisma.brand.findFirst({ where: { name: "Demo Drinks" } })) ??
      (await prisma.brand.create({
        data: { name: "Demo Drinks", status: "APPROVED" },
      }));

    const batchNames: string[] = [];

    for (const demo of demoBatches()) {
      let batch = await prisma.batch.findFirst({
        where: { brandId: brand.id, productName: demo.productName },
      });

      if (!batch) {
        batch = await prisma.batch.create({
          data: {
            brandId: brand.id,
            productName: demo.productName,
            quantity: CODE_COUNT,
            producedAt: new Date(),
            expectedRegion: demo.expectedRegion,
            category: demo.category,
            expiryDate: demo.expiryDate,
            regulatoryNumber: demo.regulatoryNumber,
            manufacturerName: demo.manufacturerName,
          },
        });
      }

      const existingCodes = await prisma.code.count({
        where: { batchId: batch.id },
      });

      if (existingCodes === 0) {
        const codes = new Set<string>();
        while (codes.size < CODE_COUNT) {
          codes.add(randomCode());
        }

        await prisma.code.createMany({
          data: Array.from(codes).map((value) => ({
            batchId: batch.id,
            value,
          })),
        });
      }

      batchNames.push(batch.productName);
    }

    const passwordHash = await hash(DEMO_PASSWORD, 10);

    await prisma.user.upsert({
      where: { email: "brand@demo.test" },
      update: { brandId: brand.id, role: "BRAND" },
      create: {
        email: "brand@demo.test",
        passwordHash,
        role: "BRAND",
        brandId: brand.id,
      },
    });

    await prisma.user.upsert({
      where: { email: "regulator@demo.test" },
      update: { role: "REGULATOR" },
      create: {
        email: "regulator@demo.test",
        passwordHash,
        role: "REGULATOR",
      },
    });

    console.log(
      `Seeded brand "${brand.name}", the batches ${batchNames.join(", ")} and the demo logins brand@demo.test / regulator@demo.test (password ${DEMO_PASSWORD}).`,
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
