/*
  Warnings:

  - You are about to drop the column `databaseStrategy` on the `tenants` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "tenants_databaseStrategy_idx";

-- AlterTable
ALTER TABLE "tenants" DROP COLUMN "databaseStrategy";
