-- New enum values must be committed before a default can use them,
-- so they have their own migration.
ALTER TYPE "BrandStatus" ADD VALUE 'NOT_SUBMITTED';
ALTER TYPE "BrandStatus" ADD VALUE 'NEEDS_INFO';
