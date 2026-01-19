/*
  Warnings:

  - You are about to drop the column `duration` on the `imaging_services` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "imaging_services" DROP COLUMN "duration",
ADD COLUMN     "capacityWeight" INTEGER NOT NULL DEFAULT 2,
ADD COLUMN     "morningOnly" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "testingDuration" INTEGER NOT NULL DEFAULT 30;

-- AlterTable
ALTER TABLE "lab_tests" ADD COLUMN     "capacityWeight" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "fastingHours" INTEGER,
ADD COLUMN     "morningOnly" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "testingDuration" INTEGER NOT NULL DEFAULT 10;
