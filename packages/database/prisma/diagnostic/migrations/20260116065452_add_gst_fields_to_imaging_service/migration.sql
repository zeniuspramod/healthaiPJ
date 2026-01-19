-- AlterTable
ALTER TABLE "imaging_services" ADD COLUMN     "gstRate" DOUBLE PRECISION NOT NULL DEFAULT 5.0,
ADD COLUMN     "hsnCode" TEXT;
