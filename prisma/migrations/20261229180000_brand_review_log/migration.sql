-- CreateEnum
CREATE TYPE "BrandReviewDecision" AS ENUM ('APPROVED', 'REJECTED', 'NEEDS_INFO');

-- CreateTable
CREATE TABLE "BrandReviewLog" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "decision" "BrandReviewDecision" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandReviewLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BrandReviewLog_brandId_createdAt_idx" ON "BrandReviewLog"("brandId", "createdAt");

-- CreateIndex
CREATE INDEX "BrandReviewLog_reviewerId_idx" ON "BrandReviewLog"("reviewerId");

-- AddForeignKey
ALTER TABLE "BrandReviewLog" ADD CONSTRAINT "BrandReviewLog_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandReviewLog" ADD CONSTRAINT "BrandReviewLog_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
