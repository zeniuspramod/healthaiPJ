-- AlterTable
ALTER TABLE "appointments" ADD COLUMN     "advanceAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "balanceAmount" DOUBLE PRECISION,
ADD COLUMN     "bookingSource" TEXT NOT NULL DEFAULT 'staff',
ADD COLUMN     "paidAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "patientNotes" TEXT,
ADD COLUMN     "paymentRequired" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "paymentStatus" TEXT NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "paymentTiming" TEXT NOT NULL DEFAULT 'on_service',
ADD COLUMN     "testsConfirmed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "totalAmount" DOUBLE PRECISION;

-- CreateIndex
CREATE INDEX "appointments_bookingSource_idx" ON "appointments"("bookingSource");

-- CreateIndex
CREATE INDEX "appointments_paymentStatus_idx" ON "appointments"("paymentStatus");
