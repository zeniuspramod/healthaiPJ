/*
  Warnings:

  - Added the required column `enteredBy` to the `lab_results` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable: Add column with default value for existing records
ALTER TABLE "lab_results" ADD COLUMN "enteredBy" TEXT NOT NULL DEFAULT 'System';

-- Update existing records to have a meaningful value
UPDATE "lab_results" SET "enteredBy" = 'Lab Technician' WHERE "enteredBy" = 'System';

-- Remove default for future inserts (they must provide enteredBy)
ALTER TABLE "lab_results" ALTER COLUMN "enteredBy" DROP DEFAULT;

