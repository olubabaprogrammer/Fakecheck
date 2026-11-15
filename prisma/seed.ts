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
      (await prisma.brand.create({ data: { name: "Demo Drinks" } }));

    let batch = await prisma.batch.findFirst({
      where: { brandId: brand.id, productName: "Demo Water 50cl" },
    });

    if (!batch) {
      batch = await prisma.batch.create({
        data: {
          brandId: brand.id,
          productName: "Demo Water 50cl",
          quantity: CODE_COUNT,
          producedAt: new Date(),
          expectedRegion: "Lagos",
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
      `Seeded brand "${brand.name}", batch "${batch.productName}" and the demo logins brand@demo.test / regulator@demo.test (password ${DEMO_PASSWORD}).`,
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
