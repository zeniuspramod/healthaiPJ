-- CreateTable
CREATE TABLE "test_constraints" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "testType" TEXT NOT NULL,
    "testName" TEXT NOT NULL,
    "estimatedDuration" INTEGER NOT NULL DEFAULT 15,
    "requiresFasting" BOOLEAN NOT NULL DEFAULT false,
    "morningOnly" BOOLEAN NOT NULL DEFAULT false,
    "requiresEquipment" BOOLEAN NOT NULL DEFAULT false,
    "equipmentType" TEXT,
    "capacityWeight" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_constraints_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "test_constraints_tenantId_testType_idx" ON "test_constraints"("tenantId", "testType");

-- CreateIndex
CREATE UNIQUE INDEX "test_constraints_tenantId_testId_testType_key" ON "test_constraints"("tenantId", "testId", "testType");
