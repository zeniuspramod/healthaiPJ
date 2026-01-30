-- AlterTable
ALTER TABLE "appointments" ADD COLUMN     "bufferTimeAfter" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "paymentRequired" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "paymentStatus" TEXT NOT NULL DEFAULT 'pending',
ADD COLUMN     "slotId" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "bufferTime" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "consultationFee" DOUBLE PRECISION,
ADD COLUMN     "maxDailyAppointments" INTEGER,
ADD COLUMN     "slotDuration" INTEGER NOT NULL DEFAULT 30;

-- CreateTable
CREATE TABLE "doctor_schedules" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "slotDuration" INTEGER NOT NULL,
    "bufferTime" INTEGER NOT NULL DEFAULT 0,
    "breakStartTime" TEXT,
    "breakEndTime" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effectiveUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "doctor_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doctor_availabilities" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "startTime" TEXT,
    "endTime" TEXT,
    "reason" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "doctor_availabilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_slots" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'available',
    "appointmentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointment_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_payments" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "paidAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "balanceAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paymentMethod" TEXT NOT NULL,
    "paymentStatus" TEXT NOT NULL DEFAULT 'pending',
    "transactionId" TEXT,
    "transactionDate" TIMESTAMP(3),
    "consultationFee" DOUBLE PRECISION NOT NULL,
    "registrationFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "additionalCharges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "insuranceClaimed" BOOLEAN NOT NULL DEFAULT false,
    "insuranceAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "refundAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "refundDate" TIMESTAMP(3),
    "refundReason" TEXT,
    "notes" TEXT,
    "receiptNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,

    CONSTRAINT "appointment_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_method_configs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "requiresAdvance" BOOLEAN NOT NULL DEFAULT false,
    "minAdvancePercent" INTEGER NOT NULL DEFAULT 0,
    "gatewayProvider" TEXT,
    "gatewayKey" TEXT,
    "gatewaySecret" TEXT,
    "allowPartialPayment" BOOLEAN NOT NULL DEFAULT true,
    "cancellationPolicy" JSONB,
    "refundPolicy" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_method_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "doctor_schedules_tenantId_idx" ON "doctor_schedules"("tenantId");

-- CreateIndex
CREATE INDEX "doctor_schedules_doctorId_idx" ON "doctor_schedules"("doctorId");

-- CreateIndex
CREATE INDEX "doctor_schedules_dayOfWeek_idx" ON "doctor_schedules"("dayOfWeek");

-- CreateIndex
CREATE UNIQUE INDEX "doctor_schedules_doctorId_dayOfWeek_effectiveFrom_key" ON "doctor_schedules"("doctorId", "dayOfWeek", "effectiveFrom");

-- CreateIndex
CREATE INDEX "doctor_availabilities_tenantId_idx" ON "doctor_availabilities"("tenantId");

-- CreateIndex
CREATE INDEX "doctor_availabilities_doctorId_idx" ON "doctor_availabilities"("doctorId");

-- CreateIndex
CREATE INDEX "doctor_availabilities_date_idx" ON "doctor_availabilities"("date");

-- CreateIndex
CREATE UNIQUE INDEX "doctor_availabilities_doctorId_date_key" ON "doctor_availabilities"("doctorId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "appointment_slots_appointmentId_key" ON "appointment_slots"("appointmentId");

-- CreateIndex
CREATE INDEX "appointment_slots_tenantId_idx" ON "appointment_slots"("tenantId");

-- CreateIndex
CREATE INDEX "appointment_slots_doctorId_date_idx" ON "appointment_slots"("doctorId", "date");

-- CreateIndex
CREATE INDEX "appointment_slots_status_idx" ON "appointment_slots"("status");

-- CreateIndex
CREATE UNIQUE INDEX "appointment_slots_doctorId_date_startTime_key" ON "appointment_slots"("doctorId", "date", "startTime");

-- CreateIndex
CREATE UNIQUE INDEX "appointment_payments_receiptNumber_key" ON "appointment_payments"("receiptNumber");

-- CreateIndex
CREATE INDEX "appointment_payments_tenantId_idx" ON "appointment_payments"("tenantId");

-- CreateIndex
CREATE INDEX "appointment_payments_appointmentId_idx" ON "appointment_payments"("appointmentId");

-- CreateIndex
CREATE INDEX "appointment_payments_paymentStatus_idx" ON "appointment_payments"("paymentStatus");

-- CreateIndex
CREATE INDEX "appointment_payments_transactionDate_idx" ON "appointment_payments"("transactionDate");

-- CreateIndex
CREATE UNIQUE INDEX "payment_method_configs_method_key" ON "payment_method_configs"("method");

-- CreateIndex
CREATE INDEX "payment_method_configs_tenantId_idx" ON "payment_method_configs"("tenantId");

-- AddForeignKey
ALTER TABLE "doctor_schedules" ADD CONSTRAINT "doctor_schedules_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_availabilities" ADD CONSTRAINT "doctor_availabilities_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_slots" ADD CONSTRAINT "appointment_slots_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_slots" ADD CONSTRAINT "appointment_slots_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_payments" ADD CONSTRAINT "appointment_payments_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
