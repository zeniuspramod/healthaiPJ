-- AlterTable
ALTER TABLE "lab_result_items" ADD COLUMN     "parameterId" TEXT;

-- CreateTable
CREATE TABLE "test_parameters" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "dataType" TEXT NOT NULL,
    "unit" TEXT,
    "minValue" DOUBLE PRECISION,
    "maxValue" DOUBLE PRECISION,
    "decimalPlaces" INTEGER NOT NULL DEFAULT 2,
    "allowedValues" TEXT,
    "groupName" TEXT,
    "isMandatory" BOOLEAN NOT NULL DEFAULT true,
    "isCritical" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_parameters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_parameter_reference_ranges" (
    "id" TEXT NOT NULL,
    "parameterId" TEXT NOT NULL,
    "gender" TEXT,
    "ageMin" INTEGER,
    "ageMax" INTEGER,
    "minValue" DOUBLE PRECISION,
    "maxValue" DOUBLE PRECISION,
    "textValue" TEXT,
    "interpretation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "test_parameter_reference_ranges_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "test_parameters_tenantId_idx" ON "test_parameters"("tenantId");

-- CreateIndex
CREATE INDEX "test_parameters_testId_idx" ON "test_parameters"("testId");

-- CreateIndex
CREATE UNIQUE INDEX "test_parameters_testId_code_key" ON "test_parameters"("testId", "code");

-- CreateIndex
CREATE INDEX "test_parameter_reference_ranges_parameterId_idx" ON "test_parameter_reference_ranges"("parameterId");

-- AddForeignKey
ALTER TABLE "test_parameters" ADD CONSTRAINT "test_parameters_testId_fkey" FOREIGN KEY ("testId") REFERENCES "lab_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_parameter_reference_ranges" ADD CONSTRAINT "test_parameter_reference_ranges_parameterId_fkey" FOREIGN KEY ("parameterId") REFERENCES "test_parameters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
