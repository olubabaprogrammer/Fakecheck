-- CreateEnum
CREATE TYPE "FlagType" AS ENUM ('MULTI_DEVICE', 'MULTI_REGION', 'REGION_MISMATCH', 'BURNED', 'NOT_FOUND_SPIKE');

-- CreateEnum
CREATE TYPE "FlagSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateTable
CREATE TABLE "Flag" (
    "id" TEXT NOT NULL,
    "batchId" TEXT,
    "codeId" TEXT,
    "type" "FlagType" NOT NULL,
    "severity" "FlagSeverity" NOT NULL,
    "details" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Flag_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Flag_batchId_idx" ON "Flag"("batchId");

-- CreateIndex
CREATE INDEX "Flag_codeId_idx" ON "Flag"("codeId");

-- CreateIndex
CREATE INDEX "Flag_type_idx" ON "Flag"("type");

-- CreateIndex
CREATE INDEX "Flag_resolved_idx" ON "Flag"("resolved");

-- CreateIndex
CREATE INDEX "Flag_createdAt_idx" ON "Flag"("createdAt");

-- AddForeignKey
ALTER TABLE "Flag" ADD CONSTRAINT "Flag_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "Batch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flag" ADD CONSTRAINT "Flag_codeId_fkey" FOREIGN KEY ("codeId") REFERENCES "Code"("id") ON DELETE CASCADE ON UPDATE CASCADE;

