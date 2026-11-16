-- CreateEnum
CREATE TYPE "ProductCategory" AS ENUM ('DRINK', 'FOOD', 'DRUG', 'SUPPLEMENT');

-- AlterTable
ALTER TABLE "Report" ADD COLUMN     "category" "ProductCategory";

-- AlterTable
ALTER TABLE "Batch" ADD COLUMN     "category" "ProductCategory" NOT NULL DEFAULT 'DRINK',
ADD COLUMN     "expiryDate" TIMESTAMP(3),
ADD COLUMN     "manufacturerName" TEXT,
ADD COLUMN     "regulatoryNumber" TEXT;

-- CreateIndex
CREATE INDEX "Batch_category_idx" ON "Batch"("category");

