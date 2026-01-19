/*
  Warnings:

  - You are about to drop the column `slotId` on the `appointments` table. All the data in the column will be lost.
  - You are about to drop the `test_constraints` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "appointments" DROP CONSTRAINT "appointments_slotId_fkey";

-- AlterTable
ALTER TABLE "appointments" DROP COLUMN "slotId",
ADD COLUMN     "appointmentSlotId" TEXT,
ADD COLUMN     "capacityWeight" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "capacity_blocks" ADD COLUMN     "blockReason" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'available';

-- DropTable
DROP TABLE "test_constraints";

-- CreateIndex
CREATE INDEX "capacity_blocks_tenantId_status_isActive_idx" ON "capacity_blocks"("tenantId", "status", "isActive");

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_appointmentSlotId_fkey" FOREIGN KEY ("appointmentSlotId") REFERENCES "appointment_slots"("id") ON DELETE SET NULL ON UPDATE CASCADE;
