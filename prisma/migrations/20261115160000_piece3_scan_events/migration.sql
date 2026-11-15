-- AlterTable
ALTER TABLE "ScanEvent" ADD COLUMN     "deviceId" TEXT NOT NULL,
ADD COLUMN     "enteredCode" TEXT NOT NULL,
ADD COLUMN     "message" TEXT,
ALTER COLUMN "codeId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "ScanEvent_deviceId_idx" ON "ScanEvent"("deviceId");

-- CreateIndex
CREATE INDEX "ScanEvent_enteredCode_idx" ON "ScanEvent"("enteredCode");

