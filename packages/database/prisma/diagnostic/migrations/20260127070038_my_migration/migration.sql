/*
  Warnings:

  - A unique constraint covering the columns `[tenantId,queueToken,queueDate]` on the table `imaging_orders` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "imaging_orders_queueToken_key";

-- AlterTable
ALTER TABLE "imaging_orders" ADD COLUMN     "queueDate" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "imaging_orders_tenantId_queueToken_queueDate_key" ON "imaging_orders"("tenantId", "queueToken", "queueDate");
