-- CreateTable
CREATE TABLE "serviceable_areas" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "areaName" TEXT NOT NULL,
    "city" TEXT,
    "state" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "homeCollectionFee" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "serviceable_areas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "serviceable_areas_tenantId_isActive_idx" ON "serviceable_areas"("tenantId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "serviceable_areas_tenantId_pincode_key" ON "serviceable_areas"("tenantId", "pincode");
