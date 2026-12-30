-- AlterEnum
-- Needs PostgreSQL 12 or later: both values are added in one transaction and
-- are not used in it.
ALTER TYPE "BrandReviewDecision" ADD VALUE 'UPDATED';
ALTER TYPE "BrandReviewDecision" ADD VALUE 'KEEP_APPROVED';

-- AlterTable
ALTER TABLE "Brand" ADD COLUMN     "changedSinceApprovalAt" TIMESTAMP(3);
