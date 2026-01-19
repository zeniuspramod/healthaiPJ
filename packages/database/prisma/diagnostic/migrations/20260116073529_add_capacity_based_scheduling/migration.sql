-- AlterTable
ALTER TABLE "appointments" ADD COLUMN     "bookingType" TEXT NOT NULL DEFAULT 'scheduled',
ADD COLUMN     "capacityBlockId" TEXT,
ADD COLUMN     "collectionAddress" TEXT,
ADD COLUMN     "collectionLandmark" TEXT,
ADD COLUMN     "collectionPincode" TEXT,
ADD COLUMN     "homeCollectionSlotId" TEXT,
ADD COLUMN     "patientPhone" TEXT;

-- CreateTable
CREATE TABLE "capacity_blocks" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "serviceType" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "hourBlock" TEXT NOT NULL,
    "totalCapacity" INTEGER NOT NULL DEFAULT 12,
    "scheduledCount" INTEGER NOT NULL DEFAULT 0,
    "walkinCount" INTEGER NOT NULL DEFAULT 0,
    "availableCapacity" INTEGER NOT NULL DEFAULT 12,
    "equipmentId" TEXT,
    "roomId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "capacity_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "home_collection_slots" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "areaCode" TEXT NOT NULL,
    "areaName" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "timeWindow" TEXT NOT NULL,
    "maxCollections" INTEGER NOT NULL DEFAULT 8,
    "bookedCount" INTEGER NOT NULL DEFAULT 0,
    "routeId" TEXT,
    "phlebotomistId" TEXT,
    "routeStatus" TEXT NOT NULL DEFAULT 'pending',
    "estimatedStartTime" TIMESTAMP(3),
    "estimatedEndTime" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "home_collection_slots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "capacity_blocks_tenantId_date_serviceType_idx" ON "capacity_blocks"("tenantId", "date", "serviceType");

-- CreateIndex
CREATE INDEX "capacity_blocks_tenantId_date_availableCapacity_idx" ON "capacity_blocks"("tenantId", "date", "availableCapacity");

-- CreateIndex
CREATE UNIQUE INDEX "capacity_blocks_tenantId_serviceType_date_hourBlock_key" ON "capacity_blocks"("tenantId", "serviceType", "date", "hourBlock");

-- CreateIndex
CREATE INDEX "home_collection_slots_tenantId_date_areaCode_idx" ON "home_collection_slots"("tenantId", "date", "areaCode");

-- CreateIndex
CREATE INDEX "home_collection_slots_tenantId_date_bookedCount_idx" ON "home_collection_slots"("tenantId", "date", "bookedCount");

-- CreateIndex
CREATE UNIQUE INDEX "home_collection_slots_tenantId_areaCode_date_timeWindow_key" ON "home_collection_slots"("tenantId", "areaCode", "date", "timeWindow");

-- CreateIndex
CREATE INDEX "appointments_patientPhone_idx" ON "appointments"("patientPhone");

-- CreateIndex
CREATE INDEX "appointments_bookingType_idx" ON "appointments"("bookingType");

-- CreateIndex
CREATE INDEX "appointments_tenantId_appointmentDate_status_idx" ON "appointments"("tenantId", "appointmentDate", "status");

-- CreateIndex
CREATE INDEX "appointments_tenantId_bookingType_status_idx" ON "appointments"("tenantId", "bookingType", "status");

-- AddForeignKey
ALTER TABLE "capacity_blocks" ADD CONSTRAINT "capacity_blocks_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "equipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_capacityBlockId_fkey" FOREIGN KEY ("capacityBlockId") REFERENCES "capacity_blocks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_homeCollectionSlotId_fkey" FOREIGN KEY ("homeCollectionSlotId") REFERENCES "home_collection_slots"("id") ON DELETE SET NULL ON UPDATE CASCADE;
