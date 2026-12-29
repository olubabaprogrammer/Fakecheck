-- CreateEnum
CREATE TYPE "VerificationDocumentKind" AS ENUM ('CAC_CERTIFICATE', 'NAFDAC_CERTIFICATE');

ALTER TABLE "Brand" ALTER COLUMN "status" SET DEFAULT 'NOT_SUBMITTED';

-- CreateTable
CREATE TABLE "BrandVerification" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "companyName" TEXT,
    "cacNumber" TEXT,
    "tinNumber" TEXT,
    "nafdacNumber" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "website" TEXT,
    "submittedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationDocument" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "kind" "VerificationDocumentKind" NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VerificationDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BrandVerification_brandId_key" ON "BrandVerification"("brandId");

-- CreateIndex
CREATE INDEX "BrandVerification_reviewedById_idx" ON "BrandVerification"("reviewedById");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationDocument_brandId_kind_key" ON "VerificationDocument"("brandId", "kind");

-- AddForeignKey
ALTER TABLE "BrandVerification" ADD CONSTRAINT "BrandVerification_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandVerification" ADD CONSTRAINT "BrandVerification_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationDocument" ADD CONSTRAINT "VerificationDocument_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;
