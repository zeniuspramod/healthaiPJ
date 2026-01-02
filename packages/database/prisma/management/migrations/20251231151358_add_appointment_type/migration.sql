-- AlterTable
ALTER TABLE "appointments" ADD COLUMN     "appointmentType" TEXT NOT NULL DEFAULT 'scheduled';

-- CreateIndex
CREATE INDEX "appointments_appointmentType_idx" ON "appointments"("appointmentType");

-- CreateIndex
CREATE INDEX "appointments_serviceType_idx" ON "appointments"("serviceType");
