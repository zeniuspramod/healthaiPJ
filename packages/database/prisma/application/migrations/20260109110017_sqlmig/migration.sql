/*
  Warnings:

  - You are about to drop the column `currency` on the `tenant_config` table. All the data in the column will be lost.
  - You are about to drop the column `dateFormat` on the `tenant_config` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tenant_config" DROP COLUMN "currency",
DROP COLUMN "dateFormat";

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "password" TEXT;
