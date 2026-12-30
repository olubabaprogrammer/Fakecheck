-- AlterTable
ALTER TABLE "Brand" ADD COLUMN     "reviewVersion" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "BrandReviewLog" ADD COLUMN     "previousStatus" TEXT;
