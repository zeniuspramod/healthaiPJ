/*
  Warnings:

  - You are about to drop the column `password` on the `super_admins` table. All the data in the column will be lost.
  - You are about to drop the column `currency` on the `tenant_config` table. All the data in the column will be lost.
  - You are about to drop the column `dateFormat` on the `tenant_config` table. All the data in the column will be lost.
  - You are about to drop the column `systemOfMeasurement` on the `tenant_config` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "super_admins" DROP COLUMN "password";

-- AlterTable
ALTER TABLE "tenant_config" DROP COLUMN "currency",
DROP COLUMN "dateFormat",
DROP COLUMN "systemOfMeasurement";
