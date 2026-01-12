/*
  Warnings:

  - You are about to drop the column `systemOfMeasurement` on the `tenant_config` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tenant_config" DROP COLUMN "systemOfMeasurement";
