/*
  Warnings:

  - A unique constraint covering the columns `[tenantId,queueToken,queueDate]` on the table `lab_orders` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "lab_orders_queueToken_key";

-- AlterTable
ALTER TABLE "lab_orders" ADD COLUMN     "queueDate" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "lab_orders_tenantId_queueToken_queueDate_key" ON "lab_orders"("tenantId", "queueToken", "queueDate");
