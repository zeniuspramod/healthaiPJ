-- CreateEnum
CREATE TYPE "AppointmentStatus" AS ENUM ('SCHEDULED', 'CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW', 'RESCHEDULED');

-- CreateEnum
CREATE TYPE "ConsultationType" AS ENUM ('FIRST_VISIT', 'FOLLOW_UP', 'TELECONSULT', 'EMERGENCY', 'ROUTINE_CHECKUP');

-- CreateEnum
CREATE TYPE "AdmissionStatus" AS ENUM ('ADMITTED', 'DISCHARGED', 'TRANSFERRED', 'ABSCONDED', 'DECEASED');

-- CreateEnum
CREATE TYPE "RoomCategory" AS ENUM ('GENERAL', 'SEMI_PRIVATE', 'PRIVATE', 'DELUXE', 'SUPER_DELUXE', 'ICU', 'NICU', 'PICU');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'CARD', 'UPI', 'NET_BANKING', 'CHEQUE', 'INSURANCE', 'CORPORATE', 'GOVERNMENT_SCHEME', 'WALLET');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED');

-- CreateEnum
CREATE TYPE "PolicyType" AS ENUM ('CASHLESS', 'REIMBURSEMENT', 'HYBRID');

-- CreateEnum
CREATE TYPE "ClaimStatus" AS ENUM ('INITIATED', 'PRE_AUTH_PENDING', 'PRE_AUTH_APPROVED', 'PRE_AUTH_REJECTED', 'CLAIM_SUBMITTED', 'CLAIM_APPROVED', 'CLAIM_REJECTED', 'SETTLED', 'PARTIALLY_SETTLED');

-- CreateEnum
CREATE TYPE "GovernmentSchemeType" AS ENUM ('CGHS', 'ECHS', 'ESIC', 'PMJAY', 'STATE_SCHEME');

-- CreateEnum
CREATE TYPE "ConsentType" AS ENUM ('DATA_SHARING', 'TELEMEDICINE', 'RESEARCH', 'INSURANCE', 'MARKETING', 'SURGERY', 'ANESTHESIA', 'BLOOD_TRANSFUSION', 'PROCEDURE');

-- CreateEnum
CREATE TYPE "ConsentStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED', 'PENDING');

-- CreateEnum
CREATE TYPE "SampleStatus" AS ENUM ('COLLECTED', 'PROCESSING', 'COMPLETED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TestStatus" AS ENUM ('ORDERED', 'SAMPLE_COLLECTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED');

-- CreateEnum
CREATE TYPE "DrugSchedule" AS ENUM ('H', 'H1', 'X', 'GENERAL');

-- CreateEnum
CREATE TYPE "StockMovementType" AS ENUM ('PURCHASE', 'SALE', 'RETURN', 'WASTAGE', 'ADJUSTMENT', 'TRANSFER');

-- CreateEnum
CREATE TYPE "ComplaintSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "ComplaintStatus" AS ENUM ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED');

-- CreateEnum
CREATE TYPE "ComplaintCategory" AS ENUM ('BILLING', 'STAFF_BEHAVIOR', 'CLEANLINESS', 'MEDICAL_CARE', 'FACILITY', 'FOOD', 'OTHER');

-- CreateEnum
CREATE TYPE "NPSCategory" AS ENUM ('DETRACTOR', 'PASSIVE', 'PROMOTER');

-- CreateEnum
CREATE TYPE "SentinelEventType" AS ENUM ('MEDICATION_ERROR', 'FALL', 'INFECTION', 'NEAR_MISS', 'EQUIPMENT_FAILURE', 'SURGICAL_COMPLICATION', 'ADVERSE_DRUG_REACTION', 'OTHER');

-- CreateEnum
CREATE TYPE "SentinelEventSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "EmploymentType" AS ENUM ('FULL_TIME', 'PART_TIME', 'VISITING', 'CONSULTANT', 'CONTRACT', 'INTERN');

-- CreateEnum
CREATE TYPE "StaffStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ON_LEAVE', 'SUSPENDED', 'TERMINATED');

-- CreateEnum
CREATE TYPE "AmbulanceType" AS ENUM ('BASIC', 'ADVANCED', 'ICU', 'NEONATAL');

-- CreateEnum
CREATE TYPE "AmbulanceStatus" AS ENUM ('AVAILABLE', 'ON_TRIP', 'MAINTENANCE', 'OUT_OF_SERVICE');

-- CreateEnum
CREATE TYPE "TripType" AS ENUM ('PICKUP', 'DROP', 'TRANSFER', 'EMERGENCY');

-- CreateEnum
CREATE TYPE "RecordStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ARCHIVED', 'DELETED');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY');

-- CreateEnum
CREATE TYPE "TriageLevel" AS ENUM ('IMMEDIATE', 'VERY_URGENT', 'URGENT', 'STANDARD', 'NON_URGENT');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('DRAFT', 'SENT', 'PAID', 'PARTIALLY_PAID', 'OVERDUE', 'CANCELLED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "MessageStatus" AS ENUM ('SENT', 'DELIVERED', 'READ', 'FAILED');

-- CreateEnum
CREATE TYPE "TemplateCategory" AS ENUM ('APPOINTMENT', 'REPORT', 'PAYMENT', 'FOLLOW_UP', 'REMINDER', 'MARKETING', 'EMERGENCY');

-- CreateEnum
CREATE TYPE "TemplateStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "AdvanceDepositStatus" AS ENUM ('ACTIVE', 'FULLY_USED', 'REFUNDED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "OCRStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'VERIFIED', 'REJECTED', 'FAILED');

-- CreateEnum
CREATE TYPE "POSHComplaintStatus" AS ENUM ('FILED', 'UNDER_INVESTIGATION', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "AttendantPassStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED', 'SUSPENDED');

-- CreateTable
CREATE TABLE "ambulances" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "vehicleNumber" TEXT NOT NULL,
    "vehicleModel" TEXT,
    "vehicleYear" INTEGER,
    "chassisNumber" TEXT,
    "engineNumber" TEXT,
    "registrationExpiry" TIMESTAMP(3),
    "insuranceExpiry" TIMESTAMP(3),
    "pollutionExpiry" TIMESTAMP(3),
    "fitnessExpiry" TIMESTAMP(3),
    "ambulanceType" "AmbulanceType" NOT NULL DEFAULT 'BASIC',
    "hasOxygenCylinder" BOOLEAN NOT NULL DEFAULT false,
    "hasVentilator" BOOLEAN NOT NULL DEFAULT false,
    "hasDefibrillator" BOOLEAN NOT NULL DEFAULT false,
    "hasStretcher" BOOLEAN NOT NULL DEFAULT true,
    "hasWheelchair" BOOLEAN NOT NULL DEFAULT false,
    "hasFirstAidKit" BOOLEAN NOT NULL DEFAULT true,
    "hasFireExtinguisher" BOOLEAN NOT NULL DEFAULT true,
    "hasGPS" BOOLEAN NOT NULL DEFAULT false,
    "equipmentList" TEXT,
    "patientCapacity" INTEGER NOT NULL DEFAULT 1,
    "attendantSeats" INTEGER NOT NULL DEFAULT 2,
    "primaryDriverId" TEXT,
    "primaryDriverName" TEXT,
    "primaryDriverPhone" TEXT,
    "secondaryDriverId" TEXT,
    "secondaryDriverName" TEXT,
    "secondaryDriverPhone" TEXT,
    "assignedParamedicId" TEXT,
    "assignedParamedicName" TEXT,
    "assignedParamedicPhone" TEXT,
    "status" "AmbulanceStatus" NOT NULL DEFAULT 'AVAILABLE',
    "currentLocation" TEXT,
    "currentLatitude" DOUBLE PRECISION,
    "currentLongitude" DOUBLE PRECISION,
    "lastLocationUpdate" TIMESTAMP(3),
    "baseLocation" TEXT,
    "baseLatitude" DOUBLE PRECISION,
    "baseLongitude" DOUBLE PRECISION,
    "lastMaintenanceDate" TIMESTAMP(3),
    "nextMaintenanceDate" TIMESTAMP(3),
    "maintenanceDueKm" INTEGER,
    "currentOdometer" INTEGER,
    "maintenanceNotes" TEXT,
    "fuelType" TEXT,
    "fuelCapacity" DOUBLE PRECISION,
    "currentFuelLevel" DOUBLE PRECISION,
    "lastRefuelDate" TIMESTAMP(3),
    "lastRefuelAmount" DOUBLE PRECISION,
    "isOperational" BOOLEAN NOT NULL DEFAULT true,
    "isEmergencyOnly" BOOLEAN NOT NULL DEFAULT false,
    "operatingHours" TEXT,
    "baseCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "perKmCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "waitingCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "nightCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "emergencyCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "registrationCertificate" TEXT,
    "insuranceDocument" TEXT,
    "pollutionCertificate" TEXT,
    "fitnessCertificate" TEXT,
    "permitDocument" TEXT,
    "documents" JSONB,
    "contactNumber" TEXT,
    "emergencyContact" TEXT,
    "notes" TEXT,
    "specialInstructions" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "ambulances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ambulance_trips" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "ambulanceId" TEXT NOT NULL,
    "vehicleNumber" TEXT,
    "ambulanceType" "AmbulanceType",
    "tripNumber" TEXT NOT NULL,
    "tripType" "TripType" NOT NULL DEFAULT 'PICKUP',
    "patientId" TEXT,
    "patientName" TEXT,
    "patientPhone" TEXT,
    "attendantName" TEXT,
    "attendantPhone" TEXT,
    "numberOfAttendants" INTEGER NOT NULL DEFAULT 1,
    "medicalCondition" TEXT,
    "isEmergency" BOOLEAN NOT NULL DEFAULT false,
    "requiresOxygen" BOOLEAN NOT NULL DEFAULT false,
    "requiresVentilator" BOOLEAN NOT NULL DEFAULT false,
    "requiresStretcher" BOOLEAN NOT NULL DEFAULT true,
    "specialRequirements" TEXT,
    "driverId" TEXT,
    "driverName" TEXT,
    "driverPhone" TEXT,
    "paramedicId" TEXT,
    "paramedicName" TEXT,
    "nurseId" TEXT,
    "nurseName" TEXT,
    "pickupLocation" TEXT NOT NULL,
    "pickupLatitude" DOUBLE PRECISION,
    "pickupLongitude" DOUBLE PRECISION,
    "pickupLandmark" TEXT,
    "pickupContact" TEXT,
    "pickupPhone" TEXT,
    "dropLocation" TEXT NOT NULL,
    "dropLatitude" DOUBLE PRECISION,
    "dropLongitude" DOUBLE PRECISION,
    "dropLandmark" TEXT,
    "dropContact" TEXT,
    "dropPhone" TEXT,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requestedBy" TEXT,
    "scheduledPickupTime" TIMESTAMP(3),
    "scheduledDropTime" TIMESTAMP(3),
    "dispatchedAt" TIMESTAMP(3),
    "dispatchedBy" TEXT,
    "arrivedAtPickupAt" TIMESTAMP(3),
    "pickupCompletedAt" TIMESTAMP(3),
    "arrivedAtDropAt" TIMESTAMP(3),
    "dropCompletedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "completedBy" TEXT,
    "estimatedDistance" DOUBLE PRECISION,
    "actualDistance" DOUBLE PRECISION,
    "estimatedDuration" INTEGER,
    "actualDuration" INTEGER,
    "waitingTime" INTEGER,
    "startOdometer" INTEGER,
    "endOdometer" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'requested',
    "baseCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "distanceCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "waitingCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "nightCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "emergencyCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "tollCharges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "parkingCharges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "otherCharges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "paidAt" TIMESTAMP(3),
    "paymentMethod" "PaymentMethod",
    "invoiceId" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "cancelledBy" TEXT,
    "cancellationReason" TEXT,
    "routeTaken" TEXT,
    "routeGPSData" JSONB,
    "trafficConditions" TEXT,
    "weatherConditions" TEXT,
    "pickupVitals" JSONB,
    "dropVitals" JSONB,
    "medicalNotes" TEXT,
    "incidentReport" TEXT,
    "handoverToName" TEXT,
    "handoverToDesignation" TEXT,
    "handoverToPhone" TEXT,
    "handoverNotes" TEXT,
    "handoverSignature" TEXT,
    "patientFeedback" TEXT,
    "rating" INTEGER,
    "feedbackReceivedAt" TIMESTAMP(3),
    "tripStartPhoto" TEXT,
    "pickupPhoto" TEXT,
    "dropPhoto" TEXT,
    "tripEndPhoto" TEXT,
    "documents" JSONB,
    "smsNotificationSent" BOOLEAN NOT NULL DEFAULT false,
    "whatsappNotificationSent" BOOLEAN NOT NULL DEFAULT false,
    "notificationsSentAt" TIMESTAMP(3),
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "bookingSource" TEXT NOT NULL DEFAULT 'reception',
    "metadata" JSONB,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ambulance_trips_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_types" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "consultationType" "ConsultationType" NOT NULL DEFAULT 'ROUTINE_CHECKUP',
    "defaultDuration" INTEGER NOT NULL DEFAULT 30,
    "bufferTime" INTEGER NOT NULL DEFAULT 0,
    "basePrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "isPriceFixed" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "requiresApproval" BOOLEAN NOT NULL DEFAULT false,
    "allowOnlineBooking" BOOLEAN NOT NULL DEFAULT true,
    "allowWalkIn" BOOLEAN NOT NULL DEFAULT true,
    "departmentId" TEXT,
    "specialtyId" TEXT,
    "colorCode" TEXT,
    "preAppointmentInstructions" TEXT,
    "postAppointmentInstructions" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointment_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "providerName" TEXT,
    "departmentId" TEXT,
    "specialtyId" TEXT,
    "appointmentTypeId" TEXT,
    "consultationType" "ConsultationType" NOT NULL DEFAULT 'ROUTINE_CHECKUP',
    "appointmentDate" TIMESTAMP(3) NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3) NOT NULL,
    "duration" INTEGER NOT NULL DEFAULT 30,
    "queueTokenId" TEXT,
    "tokenNumber" TEXT,
    "tokenIssueTime" TIMESTAMP(3),
    "status" "AppointmentStatus" NOT NULL DEFAULT 'SCHEDULED',
    "checkedInAt" TIMESTAMP(3),
    "checkedInBy" TEXT,
    "checkedOutAt" TIMESTAMP(3),
    "checkedOutBy" TEXT,
    "consultationStartTime" TIMESTAMP(3),
    "consultationEndTime" TIMESTAMP(3),
    "actualDuration" INTEGER,
    "reasonForVisit" TEXT,
    "symptoms" TEXT,
    "notes" TEXT,
    "vitalsRecorded" BOOLEAN NOT NULL DEFAULT false,
    "vitalsData" JSONB,
    "consultationFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "paidAt" TIMESTAMP(3),
    "paymentMethod" "PaymentMethod",
    "invoiceId" TEXT,
    "isFollowUp" BOOLEAN NOT NULL DEFAULT false,
    "previousAppointmentId" TEXT,
    "requiresFollowUp" BOOLEAN NOT NULL DEFAULT false,
    "followUpDate" TIMESTAMP(3),
    "followUpNotes" TEXT,
    "reminderSent" BOOLEAN NOT NULL DEFAULT false,
    "reminderSentAt" TIMESTAMP(3),
    "confirmationSent" BOOLEAN NOT NULL DEFAULT false,
    "confirmationSentAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancelledBy" TEXT,
    "cancellationReason" TEXT,
    "cancellationType" TEXT,
    "rescheduledFrom" TEXT,
    "rescheduledTo" TEXT,
    "rescheduledAt" TIMESTAMP(3),
    "rescheduledBy" TEXT,
    "rescheduleReason" TEXT,
    "noShowMarkedAt" TIMESTAMP(3),
    "noShowMarkedBy" TEXT,
    "noShowReason" TEXT,
    "isTeleconsult" BOOLEAN NOT NULL DEFAULT false,
    "teleconsultLink" TEXT,
    "teleconsultPlatform" TEXT,
    "teleconsultStarted" BOOLEAN NOT NULL DEFAULT false,
    "teleconsultStartedAt" TIMESTAMP(3),
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "isEmergency" BOOLEAN NOT NULL DEFAULT false,
    "bookingSource" TEXT NOT NULL DEFAULT 'reception',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "queue_tokens" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "tokenNumber" TEXT NOT NULL,
    "tokenPrefix" TEXT,
    "tokenSequence" INTEGER NOT NULL,
    "displayToken" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "patientName" TEXT,
    "providerId" TEXT,
    "providerName" TEXT,
    "departmentId" TEXT,
    "specialtyId" TEXT,
    "queueDate" TIMESTAMP(3) NOT NULL,
    "issueTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "issuedBy" TEXT,
    "queueType" TEXT NOT NULL DEFAULT 'opd',
    "status" TEXT NOT NULL DEFAULT 'waiting',
    "calledAt" TIMESTAMP(3),
    "calledBy" TEXT,
    "consultationStart" TIMESTAMP(3),
    "consultationEnd" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "estimatedWaitTime" INTEGER,
    "actualWaitTime" INTEGER,
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "isEmergency" BOOLEAN NOT NULL DEFAULT false,
    "isPriority" BOOLEAN NOT NULL DEFAULT false,
    "appointmentId" TEXT,
    "counterNumber" TEXT,
    "floorNumber" TEXT,
    "buildingName" TEXT,
    "smsNotificationSent" BOOLEAN NOT NULL DEFAULT false,
    "smsNotificationSentAt" TIMESTAMP(3),
    "whatsappNotificationSent" BOOLEAN NOT NULL DEFAULT false,
    "whatsappNotificationSentAt" TIMESTAMP(3),
    "appNotificationSent" BOOLEAN NOT NULL DEFAULT false,
    "appNotificationSentAt" TIMESTAMP(3),
    "displayOnBoard" BOOLEAN NOT NULL DEFAULT true,
    "displayMessage" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "cancelledBy" TEXT,
    "cancellationReason" TEXT,
    "noShowMarkedAt" TIMESTAMP(3),
    "noShowMarkedBy" TEXT,
    "metadata" JSONB,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "queue_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consultation_notes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "noteType" TEXT NOT NULL DEFAULT 'consultation',
    "chiefComplaint" TEXT,
    "historyOfPresentIllness" TEXT,
    "pastMedicalHistory" TEXT,
    "familyHistory" TEXT,
    "socialHistory" TEXT,
    "allergies" TEXT,
    "currentMedications" TEXT,
    "generalExamination" TEXT,
    "systemicExamination" TEXT,
    "vitals" JSONB,
    "provisionalDiagnosis" TEXT,
    "finalDiagnosis" TEXT,
    "icdCodes" TEXT[],
    "differentialDiagnosis" TEXT,
    "investigationsOrdered" TEXT,
    "investigationResults" TEXT,
    "treatmentPlan" TEXT,
    "prescriptions" TEXT,
    "procedures" TEXT,
    "referrals" TEXT,
    "followUpAdvice" TEXT,
    "dietaryAdvice" TEXT,
    "lifestyleAdvice" TEXT,
    "precautions" TEXT,
    "warningSymptoms" TEXT,
    "requiresFollowUp" BOOLEAN NOT NULL DEFAULT false,
    "followUpDate" TIMESTAMP(3),
    "followUpReason" TEXT,
    "attachments" JSONB,
    "language" TEXT NOT NULL DEFAULT 'en',
    "translation" JSONB,
    "isDraft" BOOLEAN NOT NULL DEFAULT false,
    "isFinalized" BOOLEAN NOT NULL DEFAULT false,
    "finalizedAt" TIMESTAMP(3),
    "finalizedBy" TEXT,
    "isSigned" BOOLEAN NOT NULL DEFAULT false,
    "signedAt" TIMESTAMP(3),
    "signedBy" TEXT,
    "signature" TEXT,
    "isReviewed" BOOLEAN NOT NULL DEFAULT false,
    "reviewedAt" TIMESTAMP(3),
    "reviewedBy" TEXT,
    "reviewNotes" TEXT,
    "isSensitive" BOOLEAN NOT NULL DEFAULT false,
    "accessLog" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "consultation_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telehealth_sessions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "sessionType" TEXT NOT NULL DEFAULT 'video',
    "platform" TEXT,
    "roomId" TEXT,
    "roomUrl" TEXT,
    "roomPin" TEXT,
    "status" TEXT NOT NULL DEFAULT 'scheduled',
    "scheduledStartTime" TIMESTAMP(3) NOT NULL,
    "scheduledEndTime" TIMESTAMP(3) NOT NULL,
    "actualStartTime" TIMESTAMP(3),
    "actualEndTime" TIMESTAMP(3),
    "duration" INTEGER,
    "patientJoinedAt" TIMESTAMP(3),
    "providerJoinedAt" TIMESTAMP(3),
    "patientLeftAt" TIMESTAMP(3),
    "providerLeftAt" TIMESTAMP(3),
    "connectionQuality" TEXT,
    "technicalIssues" TEXT,
    "patientFeedback" TEXT,
    "providerFeedback" TEXT,
    "isRecorded" BOOLEAN NOT NULL DEFAULT false,
    "recordingUrl" TEXT,
    "recordingStarted" TIMESTAMP(3),
    "recordingStopped" TIMESTAMP(3),
    "recordingSize" INTEGER,
    "recordingConsent" BOOLEAN NOT NULL DEFAULT false,
    "recordingConsentAt" TIMESTAMP(3),
    "dataPrivacyConsent" BOOLEAN NOT NULL DEFAULT false,
    "dataPrivacyConsentAt" TIMESTAMP(3),
    "consentDocumentUrl" TEXT,
    "consentDocumentId" TEXT,
    "prescriptionShared" BOOLEAN NOT NULL DEFAULT false,
    "documentsShared" JSONB,
    "labReportsShared" JSONB,
    "chatTranscript" TEXT,
    "sessionNotes" TEXT,
    "followUpNotes" TEXT,
    "deviceType" TEXT,
    "browserType" TEXT,
    "operatingSystem" TEXT,
    "networkType" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "bandwidthQuality" TEXT,
    "consultationFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "paidAt" TIMESTAMP(3),
    "paymentMethod" "PaymentMethod",
    "invoiceId" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "cancelledBy" TEXT,
    "cancellationReason" TEXT,
    "noShowMarkedAt" TIMESTAMP(3),
    "noShowMarkedBy" TEXT,
    "noShowReason" TEXT,
    "requiresFollowUp" BOOLEAN NOT NULL DEFAULT false,
    "followUpDate" TIMESTAMP(3),
    "followUpType" TEXT,
    "reminderSent" BOOLEAN NOT NULL DEFAULT false,
    "reminderSentAt" TIMESTAMP(3),
    "invitationSent" BOOLEAN NOT NULL DEFAULT false,
    "invitationSentAt" TIMESTAMP(3),
    "completionNotified" BOOLEAN NOT NULL DEFAULT false,
    "completionNotifiedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "tags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "telehealth_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medical_records" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "recordNumber" TEXT NOT NULL,
    "recordType" TEXT NOT NULL,
    "recordDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "visitId" TEXT,
    "visitType" TEXT,
    "departmentId" TEXT,
    "providerId" TEXT,
    "providerName" TEXT,
    "chiefComplaint" TEXT NOT NULL,
    "chiefComplaintLocal" TEXT,
    "chiefComplaintLanguage" TEXT,
    "historyOfPresentIllness" TEXT,
    "pastMedicalHistory" TEXT,
    "pastSurgicalHistory" TEXT,
    "familyHistory" TEXT,
    "socialHistory" TEXT,
    "allergies" TEXT,
    "currentMedications" TEXT,
    "generalExamination" TEXT,
    "systemicExamination" TEXT,
    "clinicalNotes" TEXT,
    "clinicalNotesLocal" TEXT,
    "notesLanguage" TEXT,
    "translatedFrom" TEXT,
    "translatedBy" TEXT,
    "translatedAt" TIMESTAMP(3),
    "assessment" TEXT,
    "differentialDiagnosis" TEXT,
    "plan" TEXT,
    "followUpInstructions" TEXT,
    "followUpDate" TIMESTAMP(3),
    "investigationsOrdered" TEXT,
    "referralRequired" BOOLEAN NOT NULL DEFAULT false,
    "referralTo" TEXT,
    "referralReason" TEXT,
    "referralDate" TIMESTAMP(3),
    "attachments" JSONB,
    "primaryLanguage" TEXT NOT NULL DEFAULT 'en',
    "availableLanguages" TEXT[],
    "requiresTranslation" BOOLEAN NOT NULL DEFAULT false,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "isConfidential" BOOLEAN NOT NULL DEFAULT false,
    "isSigned" BOOLEAN NOT NULL DEFAULT false,
    "signedBy" TEXT,
    "signedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "medical_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vitals" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "medicalRecordId" TEXT,
    "temperature" DOUBLE PRECISION,
    "temperatureUnit" TEXT NOT NULL DEFAULT 'C',
    "bloodPressureSystolic" INTEGER,
    "bloodPressureDiastolic" INTEGER,
    "heartRate" INTEGER,
    "respiratoryRate" INTEGER,
    "oxygenSaturation" DOUBLE PRECISION,
    "weight" DOUBLE PRECISION,
    "weightUnit" TEXT NOT NULL DEFAULT 'kg',
    "height" DOUBLE PRECISION,
    "heightUnit" TEXT NOT NULL DEFAULT 'cm',
    "bmi" DOUBLE PRECISION,
    "headCircumference" DOUBLE PRECISION,
    "waistCircumference" DOUBLE PRECISION,
    "hipCircumference" DOUBLE PRECISION,
    "waistHipRatio" DOUBLE PRECISION,
    "painScore" INTEGER,
    "painLocation" TEXT,
    "painType" TEXT,
    "bloodGlucose" DOUBLE PRECISION,
    "bloodGlucoseType" TEXT,
    "peakFlowRate" DOUBLE PRECISION,
    "pupilResponse" TEXT,
    "consciousness" TEXT,
    "glasgowComaScale" INTEGER,
    "measuredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "measuredBy" TEXT,
    "measurementLocation" TEXT,
    "position" TEXT,
    "notes" TEXT,
    "isAbnormal" BOOLEAN NOT NULL DEFAULT false,
    "alertFlags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vitals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "diagnoses" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "medicalRecordId" TEXT,
    "diagnosisCode" TEXT NOT NULL,
    "diagnosisName" TEXT NOT NULL,
    "diagnosisDescription" TEXT,
    "icd10Code" TEXT NOT NULL,
    "icd10Category" TEXT,
    "icd10Chapter" TEXT,
    "diagnosisType" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "severity" TEXT,
    "onset" TEXT,
    "onsetDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'active',
    "resolvedDate" TIMESTAMP(3),
    "diagnosisNameLocal" TEXT,
    "language" TEXT,
    "clinicalNotes" TEXT,
    "complications" TEXT,
    "diagnosedBy" TEXT,
    "diagnosedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedBy" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "diagnoses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescriptions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "medicalRecordId" TEXT,
    "prescriptionNumber" TEXT NOT NULL,
    "prescriptionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" TIMESTAMP(3),
    "providerId" TEXT NOT NULL,
    "providerName" TEXT NOT NULL,
    "providerRegistrationNumber" TEXT,
    "providerSignature" TEXT,
    "medicationId" TEXT,
    "medicationName" TEXT NOT NULL,
    "genericName" TEXT,
    "brandName" TEXT,
    "dosage" TEXT NOT NULL,
    "dosageForm" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "frequencyCode" TEXT,
    "duration" TEXT NOT NULL,
    "durationDays" INTEGER,
    "instructions" TEXT NOT NULL,
    "instructionsLocal" TEXT,
    "instructionsLanguage" TEXT,
    "beforeFood" BOOLEAN,
    "afterFood" BOOLEAN,
    "withFood" BOOLEAN,
    "specialInstructions" TEXT,
    "quantity" INTEGER NOT NULL,
    "quantityUnit" TEXT NOT NULL,
    "refills" INTEGER NOT NULL DEFAULT 0,
    "drugSchedule" "DrugSchedule",
    "hasInteractions" BOOLEAN NOT NULL DEFAULT false,
    "interactionWarnings" TEXT,
    "interactionSeverity" TEXT,
    "interactionCheckedAt" TIMESTAMP(3),
    "interactionCheckedBy" TEXT,
    "substitutionAllowed" BOOLEAN NOT NULL DEFAULT true,
    "substitutionNotes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "isDispensed" BOOLEAN NOT NULL DEFAULT false,
    "dispensedAt" TIMESTAMP(3),
    "dispensedBy" TEXT,
    "discontinuedAt" TIMESTAMP(3),
    "discontinuedBy" TEXT,
    "discontinuedReason" TEXT,
    "primaryLanguage" TEXT NOT NULL DEFAULT 'en',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treatment_plans" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "medicalRecordId" TEXT,
    "planName" TEXT NOT NULL,
    "planDescription" TEXT NOT NULL,
    "planType" TEXT NOT NULL,
    "treatmentGoals" TEXT NOT NULL,
    "expectedOutcome" TEXT,
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endDate" TIMESTAMP(3),
    "estimatedDuration" TEXT,
    "durationDays" INTEGER,
    "medications" TEXT,
    "procedures" TEXT,
    "therapies" TEXT,
    "investigations" TEXT,
    "dietPlan" TEXT,
    "lifestyle" TEXT,
    "monitoringParameters" TEXT,
    "followUpSchedule" TEXT,
    "nextReviewDate" TIMESTAMP(3),
    "planNameLocal" TEXT,
    "planDescriptionLocal" TEXT,
    "language" TEXT,
    "createdBy" TEXT NOT NULL,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'active',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "completedAt" TIMESTAMP(3),
    "discontinuedAt" TIMESTAMP(3),
    "discontinuedReason" TEXT,
    "progressPercentage" INTEGER NOT NULL DEFAULT 0,
    "lastReviewedAt" TIMESTAMP(3),
    "lastReviewedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "treatment_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "progress_notes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "medicalRecordId" TEXT,
    "noteType" TEXT NOT NULL,
    "noteDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "noteTime" TEXT,
    "subjective" TEXT,
    "objective" TEXT,
    "assessment" TEXT,
    "plan" TEXT,
    "noteContent" TEXT NOT NULL,
    "noteContentLocal" TEXT,
    "noteLanguage" TEXT,
    "patientCondition" TEXT,
    "consciousness" TEXT,
    "painLevel" INTEGER,
    "appetite" TEXT,
    "sleep" TEXT,
    "mobility" TEXT,
    "interventionsPerformed" TEXT,
    "medicationsGiven" TEXT,
    "investigationsOrdered" TEXT,
    "providerId" TEXT NOT NULL,
    "providerName" TEXT NOT NULL,
    "providerRole" TEXT,
    "isSigned" BOOLEAN NOT NULL DEFAULT false,
    "signedAt" TIMESTAMP(3),
    "signatureUrl" TEXT,
    "attachments" JSONB,
    "isConfidential" BOOLEAN NOT NULL DEFAULT false,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "progress_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT,
    "userId" TEXT,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "messageType" TEXT NOT NULL DEFAULT 'whatsapp',
    "subject" TEXT,
    "body" TEXT NOT NULL,
    "whatsappMessageId" TEXT,
    "whatsappStatus" TEXT,
    "templateName" TEXT,
    "templateLanguage" TEXT,
    "templateParams" JSONB,
    "mediaUrl" TEXT,
    "mediaType" TEXT,
    "smsMessageId" TEXT,
    "smsStatus" TEXT,
    "smsProvider" TEXT,
    "emailMessageId" TEXT,
    "emailStatus" TEXT,
    "emailProvider" TEXT,
    "status" "MessageStatus" NOT NULL DEFAULT 'SENT',
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "maxRetries" INTEGER NOT NULL DEFAULT 3,
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "category" TEXT,
    "purpose" TEXT,
    "appointmentId" TEXT,
    "invoiceId" TEXT,
    "labOrderId" TEXT,
    "prescriptionId" TEXT,
    "scheduledFor" TIMESTAMP(3),
    "isScheduled" BOOLEAN NOT NULL DEFAULT false,
    "batchId" TEXT,
    "batchName" TEXT,
    "isBulkSend" BOOLEAN NOT NULL DEFAULT false,
    "cost" DOUBLE PRECISION DEFAULT 0,
    "currency" TEXT DEFAULT 'INR',
    "hasConsent" BOOLEAN NOT NULL DEFAULT true,
    "consentType" TEXT,
    "optOutAvailable" BOOLEAN NOT NULL DEFAULT true,
    "optedOutAt" TIMESTAMP(3),
    "metadata" JSONB,
    "tags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "whatsapp_templates" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "category" "TemplateCategory" NOT NULL DEFAULT 'APPOINTMENT',
    "header" TEXT,
    "body" TEXT NOT NULL,
    "footer" TEXT,
    "headerType" TEXT,
    "headerMedia" TEXT,
    "buttons" JSONB,
    "parameterCount" INTEGER NOT NULL DEFAULT 0,
    "parameters" TEXT[],
    "exampleValues" JSONB,
    "status" "TemplateStatus" NOT NULL DEFAULT 'DRAFT',
    "approvedAt" TIMESTAMP(3),
    "approvedBy" TEXT,
    "rejectedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "whatsappTemplateId" TEXT,
    "namespace" TEXT,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "lastUsedAt" TIMESTAMP(3),
    "successRate" DOUBLE PRECISION DEFAULT 0,
    "qualityRating" TEXT,
    "qualityScore" DOUBLE PRECISION,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "canSchedule" BOOLEAN NOT NULL DEFAULT true,
    "dailyLimit" INTEGER DEFAULT 1000,
    "dailyUsageCount" INTEGER NOT NULL DEFAULT 0,
    "dailyUsageResetAt" TIMESTAMP(3),
    "requiresConsent" BOOLEAN NOT NULL DEFAULT false,
    "isTransactional" BOOLEAN NOT NULL DEFAULT true,
    "translations" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,
    "previousVersion" TEXT,
    "isLatestVersion" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "notes" TEXT,
    "tags" TEXT[],
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "whatsapp_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sms_templates" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "category" "TemplateCategory" NOT NULL DEFAULT 'APPOINTMENT',
    "body" TEXT NOT NULL,
    "parameterCount" INTEGER NOT NULL DEFAULT 0,
    "parameters" TEXT[],
    "dltTemplateId" TEXT,
    "dltEntityId" TEXT,
    "principalEntityId" TEXT,
    "isRegistered" BOOLEAN NOT NULL DEFAULT false,
    "provider" TEXT,
    "senderId" TEXT,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "lastUsedAt" TIMESTAMP(3),
    "successRate" DOUBLE PRECISION DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "status" "TemplateStatus" NOT NULL DEFAULT 'APPROVED',
    "requiresConsent" BOOLEAN NOT NULL DEFAULT false,
    "isTransactional" BOOLEAN NOT NULL DEFAULT true,
    "isPromotional" BOOLEAN NOT NULL DEFAULT false,
    "characterCount" INTEGER NOT NULL DEFAULT 0,
    "smsCount" INTEGER NOT NULL DEFAULT 1,
    "translations" JSONB,
    "description" TEXT,
    "notes" TEXT,
    "tags" TEXT[],
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "sms_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_templates" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "category" "TemplateCategory" NOT NULL DEFAULT 'APPOINTMENT',
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "bodyType" TEXT NOT NULL DEFAULT 'html',
    "preheader" TEXT,
    "parameterCount" INTEGER NOT NULL DEFAULT 0,
    "parameters" TEXT[],
    "provider" TEXT,
    "fromEmail" TEXT,
    "fromName" TEXT,
    "replyTo" TEXT,
    "hasAttachments" BOOLEAN NOT NULL DEFAULT false,
    "defaultAttachments" JSONB,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "lastUsedAt" TIMESTAMP(3),
    "openRate" DOUBLE PRECISION DEFAULT 0,
    "clickRate" DOUBLE PRECISION DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "status" "TemplateStatus" NOT NULL DEFAULT 'APPROVED',
    "requiresConsent" BOOLEAN NOT NULL DEFAULT false,
    "isTransactional" BOOLEAN NOT NULL DEFAULT true,
    "includeUnsubscribe" BOOLEAN NOT NULL DEFAULT true,
    "translations" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,
    "previousVersion" TEXT,
    "isLatestVersion" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "notes" TEXT,
    "tags" TEXT[],
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "email_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "patientId" TEXT,
    "notificationType" TEXT NOT NULL DEFAULT 'in_app',
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "icon" TEXT,
    "image" TEXT,
    "actionType" TEXT,
    "actionUrl" TEXT,
    "actionData" JSONB,
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "category" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "isDismissed" BOOLEAN NOT NULL DEFAULT false,
    "dismissedAt" TIMESTAMP(3),
    "isSent" BOOLEAN NOT NULL DEFAULT false,
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "appointmentId" TEXT,
    "labOrderId" TEXT,
    "invoiceId" TEXT,
    "prescriptionId" TEXT,
    "messageId" TEXT,
    "scheduledFor" TIMESTAMP(3),
    "isScheduled" BOOLEAN NOT NULL DEFAULT false,
    "expiresAt" TIMESTAMP(3),
    "groupKey" TEXT,
    "groupName" TEXT,
    "sound" TEXT,
    "vibrate" BOOLEAN NOT NULL DEFAULT true,
    "badge" INTEGER,
    "metadata" JSONB,
    "tags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_preferences" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "patientId" TEXT,
    "enableInApp" BOOLEAN NOT NULL DEFAULT true,
    "enablePush" BOOLEAN NOT NULL DEFAULT true,
    "enableEmail" BOOLEAN NOT NULL DEFAULT true,
    "enableSMS" BOOLEAN NOT NULL DEFAULT false,
    "enableWhatsApp" BOOLEAN NOT NULL DEFAULT true,
    "appointmentReminders" BOOLEAN NOT NULL DEFAULT true,
    "labResults" BOOLEAN NOT NULL DEFAULT true,
    "paymentReminders" BOOLEAN NOT NULL DEFAULT true,
    "followUpReminders" BOOLEAN NOT NULL DEFAULT true,
    "marketingMessages" BOOLEAN NOT NULL DEFAULT false,
    "emergencyAlerts" BOOLEAN NOT NULL DEFAULT true,
    "systemNotifications" BOOLEAN NOT NULL DEFAULT true,
    "enableQuietHours" BOOLEAN NOT NULL DEFAULT false,
    "quietHoursStart" TEXT,
    "quietHoursEnd" TEXT,
    "maxDailyNotifications" INTEGER DEFAULT 50,
    "dailyNotificationCount" INTEGER NOT NULL DEFAULT 0,
    "dailyCountResetAt" TIMESTAMP(3),
    "preferredLanguage" TEXT NOT NULL DEFAULT 'en',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "digital_consents" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "consentType" "ConsentType" NOT NULL,
    "purpose" TEXT NOT NULL,
    "dataTypes" TEXT[],
    "grantedTo" TEXT,
    "grantedBy" TEXT NOT NULL,
    "grantedByType" TEXT NOT NULL DEFAULT 'patient',
    "status" "ConsentStatus" NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "revokedBy" TEXT,
    "revokedReason" TEXT,
    "abdmConsentId" TEXT,
    "abdmConsentArtifact" JSONB,
    "abdmHiuId" TEXT,
    "abdmHipId" TEXT,
    "abdmConsentManagerId" TEXT,
    "abdmRequestId" TEXT,
    "abdmLinked" BOOLEAN NOT NULL DEFAULT false,
    "scopeStartDate" TIMESTAMP(3),
    "scopeEndDate" TIMESTAMP(3),
    "frequency" TEXT,
    "frequencyUnit" TEXT,
    "frequencyValue" INTEGER,
    "patientSignature" TEXT,
    "patientSignedAt" TIMESTAMP(3),
    "guardianSignature" TEXT,
    "guardianName" TEXT,
    "guardianRelation" TEXT,
    "guardianSignedAt" TIMESTAMP(3),
    "witnessSignature" TEXT,
    "witnessName" TEXT,
    "witnessDesignation" TEXT,
    "witnessSignedAt" TIMESTAMP(3),
    "doctorSignature" TEXT,
    "doctorName" TEXT,
    "doctorSignedAt" TIMESTAMP(3),
    "consentFormUrl" TEXT,
    "consentFormVersion" TEXT,
    "consentLanguage" TEXT NOT NULL DEFAULT 'en',
    "consentFormSigned" BOOLEAN NOT NULL DEFAULT false,
    "signedFormUrl" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "deviceInfo" JSONB,
    "isValid" BOOLEAN NOT NULL DEFAULT true,
    "validityCheckedAt" TIMESTAMP(3),
    "validityNotes" TEXT,
    "accessRestrictions" JSONB,
    "dataMinimization" BOOLEAN NOT NULL DEFAULT true,
    "isDISHACompliant" BOOLEAN NOT NULL DEFAULT true,
    "isABDMCompliant" BOOLEAN NOT NULL DEFAULT false,
    "isGDPRCompliant" BOOLEAN NOT NULL DEFAULT false,
    "isHIPAACompliant" BOOLEAN NOT NULL DEFAULT false,
    "notifyOnAccess" BOOLEAN NOT NULL DEFAULT true,
    "notifyOnExpiry" BOOLEAN NOT NULL DEFAULT true,
    "notifyOnRevoke" BOOLEAN NOT NULL DEFAULT true,
    "linkedAdmissionId" TEXT,
    "linkedAppointmentId" TEXT,
    "linkedProcedureId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "digital_consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consent_audit_logs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "digitalConsentId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "actionBy" TEXT NOT NULL,
    "actionByType" TEXT NOT NULL DEFAULT 'user',
    "actionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actionReason" TEXT,
    "actionDetails" JSONB,
    "accessedBy" TEXT,
    "accessedByType" TEXT,
    "accessPurpose" TEXT,
    "dataTypesAccessed" TEXT[],
    "accessDuration" INTEGER,
    "accessLocation" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "deviceInfo" JSONB,
    "complianceChecked" BOOLEAN NOT NULL DEFAULT false,
    "complianceStatus" TEXT,
    "complianceNotes" TEXT,
    "abdmTransactionId" TEXT,
    "abdmRequestId" TEXT,
    "isSuccessful" BOOLEAN NOT NULL DEFAULT true,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consent_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "procedure_consents" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "admissionId" TEXT,
    "procedureId" TEXT,
    "consentType" "ConsentType" NOT NULL,
    "procedureName" TEXT NOT NULL,
    "procedureCode" TEXT,
    "procedureDescription" TEXT NOT NULL,
    "procedureRisks" TEXT NOT NULL,
    "procedureBenefits" TEXT NOT NULL,
    "procedureAlternatives" TEXT NOT NULL,
    "expectedOutcome" TEXT,
    "recoveryTime" TEXT,
    "anesthesiaType" TEXT,
    "anesthesiaRisks" TEXT,
    "anesthesiologist" TEXT,
    "anesthesiologistId" TEXT,
    "bloodType" TEXT,
    "bloodComponents" TEXT[],
    "transfusionReason" TEXT,
    "transfusionRisks" TEXT,
    "bloodSourceType" TEXT,
    "surgeonName" TEXT,
    "surgeonId" TEXT,
    "assistantSurgeons" TEXT[],
    "consultingDoctors" TEXT[],
    "scheduledDate" TIMESTAMP(3),
    "scheduledTime" TEXT,
    "estimatedDuration" INTEGER,
    "status" "ConsentStatus" NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "revokedBy" TEXT,
    "revokedReason" TEXT,
    "patientSignature" TEXT,
    "patientSignedAt" TIMESTAMP(3),
    "patientUnderstands" BOOLEAN NOT NULL DEFAULT false,
    "guardianSignature" TEXT,
    "guardianName" TEXT,
    "guardianRelation" TEXT,
    "guardianSignedAt" TIMESTAMP(3),
    "witnessSignature" TEXT,
    "witnessName" TEXT,
    "witnessDesignation" TEXT,
    "witnessSignedAt" TIMESTAMP(3),
    "doctorSignature" TEXT,
    "doctorName" TEXT,
    "doctorSignedAt" TIMESTAMP(3),
    "consentFormUrl" TEXT,
    "consentFormVersion" TEXT,
    "consentLanguage" TEXT NOT NULL DEFAULT 'en',
    "signedFormUrl" TEXT,
    "risksExplained" BOOLEAN NOT NULL DEFAULT false,
    "benefitsExplained" BOOLEAN NOT NULL DEFAULT false,
    "alternativesExplained" BOOLEAN NOT NULL DEFAULT false,
    "questionsAnswered" BOOLEAN NOT NULL DEFAULT false,
    "patientQuestions" TEXT,
    "hasAllergies" BOOLEAN NOT NULL DEFAULT false,
    "allergyDetails" TEXT,
    "hasChronicConditions" BOOLEAN NOT NULL DEFAULT false,
    "chronicConditionDetails" TEXT,
    "currentMedications" TEXT,
    "previousSurgeries" TEXT,
    "emergencyContactName" TEXT,
    "emergencyContactPhone" TEXT,
    "emergencyContactRelation" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "deviceInfo" JSONB,
    "isDISHACompliant" BOOLEAN NOT NULL DEFAULT true,
    "isNABLCompliant" BOOLEAN NOT NULL DEFAULT false,
    "isJCICompliant" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "procedure_consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consent_templates" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "templateName" TEXT NOT NULL,
    "templateCode" TEXT NOT NULL,
    "consentType" "ConsentType" NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "contentLanguage" TEXT NOT NULL DEFAULT 'en',
    "translations" JSONB,
    "sections" JSONB,
    "requiredSignatures" TEXT[],
    "requiredFields" TEXT[],
    "version" TEXT NOT NULL,
    "versionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "previousVersionId" TEXT,
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isDISHACompliant" BOOLEAN NOT NULL DEFAULT true,
    "isABDMCompliant" BOOLEAN NOT NULL DEFAULT false,
    "complianceNotes" TEXT,
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvalNotes" TEXT,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "lastUsedAt" TIMESTAMP(3),
    "templateFileUrl" TEXT,
    "templateFormat" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "consent_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consumables" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "code" TEXT,
    "category" TEXT NOT NULL,
    "subCategory" TEXT,
    "unitOfMeasure" TEXT NOT NULL DEFAULT 'unit',
    "currentStock" INTEGER NOT NULL DEFAULT 0,
    "minStock" INTEGER NOT NULL DEFAULT 10,
    "maxStock" INTEGER NOT NULL DEFAULT 100,
    "reorderLevel" INTEGER NOT NULL DEFAULT 20,
    "unitPrice" DOUBLE PRECISION,
    "lastPurchasePrice" DOUBLE PRECISION,
    "gstRate" DOUBLE PRECISION,
    "hsnCode" TEXT,
    "preferredSupplierId" TEXT,
    "preferredSupplierName" TEXT,
    "storageLocation" TEXT,
    "rackNumber" TEXT,
    "shelfNumber" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "consumables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consumable_movement" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "consumableId" TEXT NOT NULL,
    "movementType" TEXT NOT NULL,
    "movementDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "movementNumber" TEXT,
    "quantity" INTEGER NOT NULL,
    "quantityBefore" INTEGER,
    "quantityAfter" INTEGER,
    "fromDepartmentId" TEXT,
    "fromDepartmentName" TEXT,
    "toDepartmentId" TEXT,
    "toDepartmentName" TEXT,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "referenceNumber" TEXT,
    "patientId" TEXT,
    "patientName" TEXT,
    "admissionId" TEXT,
    "isAddedToBilling" BOOLEAN NOT NULL DEFAULT false,
    "billingDate" TIMESTAMP(3),
    "invoiceId" TEXT,
    "unitPrice" DOUBLE PRECISION,
    "totalAmount" DOUBLE PRECISION,
    "reason" TEXT,
    "performedBy" TEXT,
    "performedById" TEXT,
    "approvedBy" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "consumable_movement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "department_consumable_stock" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "consumableId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "departmentName" TEXT NOT NULL,
    "currentStock" INTEGER NOT NULL DEFAULT 0,
    "minStock" INTEGER NOT NULL DEFAULT 5,
    "maxStock" INTEGER NOT NULL DEFAULT 50,
    "storageLocation" TEXT,
    "rackNumber" TEXT,
    "shelfNumber" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastRestockedAt" TIMESTAMP(3),
    "lastRestockedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "department_consumable_stock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "surgery_consumable" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "surgeryId" TEXT NOT NULL,
    "consumableId" TEXT NOT NULL,
    "consumableName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "quantityUsed" INTEGER NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "isAddedToBilling" BOOLEAN NOT NULL DEFAULT false,
    "billingDate" TIMESTAMP(3),
    "invoiceId" TEXT,
    "recordedBy" TEXT NOT NULL,
    "recordedById" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verifiedBy" TEXT,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "surgery_consumable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asset" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "assetCode" TEXT NOT NULL,
    "serialNumber" TEXT,
    "category" TEXT NOT NULL,
    "subCategory" TEXT,
    "assetType" TEXT,
    "manufacturer" TEXT,
    "model" TEXT,
    "yearOfManufacture" INTEGER,
    "purchaseDate" TIMESTAMP(3),
    "purchasePrice" DOUBLE PRECISION,
    "supplier" TEXT,
    "invoiceNumber" TEXT,
    "warrantyExpiry" TIMESTAMP(3),
    "depreciationRate" DOUBLE PRECISION,
    "currentValue" DOUBLE PRECISION,
    "lastDepreciationDate" TIMESTAMP(3),
    "departmentId" TEXT,
    "departmentName" TEXT,
    "location" TEXT,
    "requiresCalibration" BOOLEAN NOT NULL DEFAULT false,
    "lastCalibrationDate" TIMESTAMP(3),
    "nextCalibrationDate" TIMESTAMP(3),
    "calibrationFrequency" INTEGER,
    "isInsured" BOOLEAN NOT NULL DEFAULT false,
    "insuranceProvider" TEXT,
    "insurancePolicyNumber" TEXT,
    "insuranceExpiry" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "disposalDate" TIMESTAMP(3),
    "disposalReason" TEXT,
    "disposalValue" DOUBLE PRECISION,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asset_maintenance" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "maintenanceNumber" TEXT NOT NULL,
    "maintenanceDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "maintenanceType" TEXT NOT NULL,
    "scheduledDate" TIMESTAMP(3),
    "completedDate" TIMESTAMP(3),
    "issueReported" TEXT,
    "issueReportedBy" TEXT,
    "issueReportedAt" TIMESTAMP(3),
    "workPerformed" TEXT,
    "partsReplaced" TEXT,
    "recommendations" TEXT,
    "serviceProvider" TEXT,
    "technicianName" TEXT,
    "technicianPhone" TEXT,
    "laborCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "partsCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "invoiceNumber" TEXT,
    "invoiceDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "downtimeStart" TIMESTAMP(3),
    "downtimeEnd" TIMESTAMP(3),
    "downtimeHours" DOUBLE PRECISION,
    "nextMaintenanceDate" TIMESTAMP(3),
    "performedBy" TEXT,
    "performedById" TEXT,
    "approvedBy" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "asset_maintenance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_config" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "tenantName" TEXT NOT NULL,
    "deploymentModel" TEXT NOT NULL DEFAULT 'shared',
    "databaseConnectionString" TEXT,
    "superAdminApiUrl" TEXT NOT NULL,
    "superAdminApiKey" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "workingHoursStart" TEXT NOT NULL DEFAULT '09:00',
    "workingHoursEnd" TEXT NOT NULL DEFAULT '17:00',
    "appointmentDuration" INTEGER NOT NULL DEFAULT 30,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "dateFormat" TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
    "systemOfMeasurement" TEXT NOT NULL DEFAULT 'metric',
    "primaryLanguage" TEXT NOT NULL DEFAULT 'en',
    "cachedLicenses" JSONB,
    "cachedIntegrations" JSONB,
    "lastLicenseSync" TIMESTAMP(3),
    "lastIntegrationSync" TIMESTAMP(3),
    "legalName" TEXT,
    "addressLine1" TEXT,
    "addressLine2" TEXT,
    "city" TEXT,
    "state" TEXT,
    "postalCode" TEXT,
    "gstin" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "logoUrl" TEXT,
    "hospitalType" TEXT,
    "bedCapacity" INTEGER,
    "hasEmergency" BOOLEAN NOT NULL DEFAULT true,
    "hasICU" BOOLEAN NOT NULL DEFAULT false,
    "hasNICU" BOOLEAN NOT NULL DEFAULT false,
    "hasPICU" BOOLEAN NOT NULL DEFAULT false,
    "hasOperationTheater" BOOLEAN NOT NULL DEFAULT false,
    "hasLaboratory" BOOLEAN NOT NULL DEFAULT false,
    "hasPharmacy" BOOLEAN NOT NULL DEFAULT false,
    "hasRadiology" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "avatar" TEXT,
    "abhaId" TEXT,
    "abhaAddress" TEXT,
    "abhaLinked" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastLoginAt" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "deviceFingerprint" TEXT,
    "portal" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isRevoked" BOOLEAN NOT NULL DEFAULT false,
    "revokedAt" TIMESTAMP(3),
    "revokedBy" TEXT,
    "revokedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "description" TEXT,
    "isSystemRole" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "assignedBy" TEXT,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,
    "constraints" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "resourceId" TEXT,
    "oldValues" JSONB,
    "newValues" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "endpoint" TEXT,
    "method" TEXT,
    "statusCode" INTEGER,
    "reason" TEXT,
    "description" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "corporate_accounts" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "legalName" TEXT,
    "registeredAs" TEXT,
    "contactPerson" TEXT,
    "designation" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "alternatePhone" TEXT,
    "alternateEmail" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "country" TEXT NOT NULL DEFAULT 'India',
    "billingAddress" TEXT,
    "billingCity" TEXT,
    "billingState" TEXT,
    "billingPincode" TEXT,
    "gstin" TEXT,
    "panNumber" TEXT,
    "tanNumber" TEXT,
    "cinNumber" TEXT,
    "gstCategory" TEXT,
    "creditLimit" DOUBLE PRECISION NOT NULL,
    "creditUsed" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "creditAvailable" DOUBLE PRECISION NOT NULL,
    "creditDays" INTEGER NOT NULL DEFAULT 30,
    "paymentTerms" TEXT,
    "interestRate" DOUBLE PRECISION DEFAULT 0,
    "penaltyPercentage" DOUBLE PRECISION DEFAULT 0,
    "gracePeriodDays" INTEGER DEFAULT 0,
    "requiresPreApproval" BOOLEAN NOT NULL DEFAULT false,
    "billingCycle" "BillingCycle" NOT NULL DEFAULT 'MONTHLY',
    "billingDay" INTEGER NOT NULL DEFAULT 1,
    "consolidatedBilling" BOOLEAN NOT NULL DEFAULT true,
    "autoGenerateInvoice" BOOLEAN NOT NULL DEFAULT true,
    "discountPercentage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discountType" TEXT,
    "volumeDiscountTiers" JSONB,
    "agreementNumber" TEXT,
    "agreementDate" TIMESTAMP(3),
    "agreementExpiry" TIMESTAMP(3),
    "agreementDocument" TEXT,
    "autoRenew" BOOLEAN NOT NULL DEFAULT false,
    "renewalNoticeDays" INTEGER DEFAULT 30,
    "totalEmployees" INTEGER NOT NULL DEFAULT 0,
    "coveredEmployees" INTEGER NOT NULL DEFAULT 0,
    "dependentsCovered" BOOLEAN NOT NULL DEFAULT true,
    "maxDependentsPerEmployee" INTEGER DEFAULT 4,
    "annualLimit" DOUBLE PRECISION,
    "perVisitLimit" DOUBLE PRECISION,
    "roomRentLimit" DOUBLE PRECISION,
    "icuRentLimit" DOUBLE PRECISION,
    "preHospitalizationDays" INTEGER DEFAULT 30,
    "postHospitalizationDays" INTEGER DEFAULT 60,
    "allowedServices" TEXT[],
    "excludedServices" TEXT[],
    "requiresApproval" TEXT[],
    "emergencyServices" BOOLEAN NOT NULL DEFAULT true,
    "hrContactName" TEXT,
    "hrContactPhone" TEXT,
    "hrContactEmail" TEXT,
    "hrDepartment" TEXT,
    "financeContactName" TEXT,
    "financeContactPhone" TEXT,
    "financeContactEmail" TEXT,
    "financeDepartment" TEXT,
    "totalBilled" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalPaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalOutstanding" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "averagePaymentDays" DOUBLE PRECISION,
    "lastPaymentDate" TIMESTAMP(3),
    "lastInvoiceDate" TIMESTAMP(3),
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "blockedReason" TEXT,
    "blockedDate" TIMESTAMP(3),
    "sendInvoiceEmail" BOOLEAN NOT NULL DEFAULT true,
    "sendPaymentReminders" BOOLEAN NOT NULL DEFAULT true,
    "sendMonthlyStatement" BOOLEAN NOT NULL DEFAULT true,
    "notificationEmails" TEXT[],
    "notes" TEXT,
    "internalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "corporate_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "corporate_employees" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "corporateId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "employeeName" TEXT NOT NULL,
    "designation" TEXT,
    "department" TEXT,
    "grade" TEXT,
    "location" TEXT,
    "costCenter" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "alternatePhone" TEXT,
    "dateOfJoining" TIMESTAMP(3),
    "dateOfLeaving" TIMESTAMP(3),
    "employmentType" "EmploymentType" NOT NULL DEFAULT 'FULL_TIME',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "coverageStartDate" TIMESTAMP(3) NOT NULL,
    "coverageEndDate" TIMESTAMP(3),
    "isCovered" BOOLEAN NOT NULL DEFAULT true,
    "hasDependents" BOOLEAN NOT NULL DEFAULT false,
    "numberOfDependents" INTEGER NOT NULL DEFAULT 0,
    "dependentPatientIds" TEXT[],
    "annualLimit" DOUBLE PRECISION,
    "annualUsed" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "annualAvailable" DOUBLE PRECISION,
    "perVisitLimit" DOUBLE PRECISION,
    "roomRentLimit" DOUBLE PRECISION,
    "requiresPreApproval" BOOLEAN NOT NULL DEFAULT false,
    "approvalLimit" DOUBLE PRECISION,
    "approverName" TEXT,
    "approverEmail" TEXT,
    "approverPhone" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verificationNotes" TEXT,
    "hrVerified" BOOLEAN NOT NULL DEFAULT false,
    "hrVerifiedBy" TEXT,
    "hrVerifiedAt" TIMESTAMP(3),
    "employeeCardUrl" TEXT,
    "documents" JSONB,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "corporate_employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "corporate_invoices" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "corporateId" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "invoiceDate" TIMESTAMP(3) NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "billingPeriod" TEXT NOT NULL,
    "periodStartDate" TIMESTAMP(3) NOT NULL,
    "periodEndDate" TIMESTAMP(3) NOT NULL,
    "billingCycle" "BillingCycle" NOT NULL,
    "invoiceType" TEXT NOT NULL DEFAULT 'consolidated',
    "subtotal" DOUBLE PRECISION NOT NULL,
    "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "taxableAmount" DOUBLE PRECISION NOT NULL,
    "cgst" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sgst" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "igst" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalGST" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "paidAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "balanceAmount" DOUBLE PRECISION NOT NULL,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "paymentMethod" "PaymentMethod",
    "paymentDate" TIMESTAMP(3),
    "paymentDueDate" TIMESTAMP(3),
    "creditDays" INTEGER NOT NULL DEFAULT 30,
    "interestRate" DOUBLE PRECISION DEFAULT 0,
    "penaltyPercentage" DOUBLE PRECISION DEFAULT 0,
    "gracePeriodDays" INTEGER DEFAULT 0,
    "isOverdue" BOOLEAN NOT NULL DEFAULT false,
    "daysOverdue" INTEGER DEFAULT 0,
    "overdueAmount" DOUBLE PRECISION DEFAULT 0,
    "penaltyAmount" DOUBLE PRECISION DEFAULT 0,
    "interestAmount" DOUBLE PRECISION DEFAULT 0,
    "lastReminderDate" TIMESTAMP(3),
    "remindersSent" INTEGER NOT NULL DEFAULT 0,
    "totalLineItems" INTEGER NOT NULL DEFAULT 0,
    "totalEmployees" INTEGER NOT NULL DEFAULT 0,
    "totalVisits" INTEGER NOT NULL DEFAULT 0,
    "totalServices" INTEGER NOT NULL DEFAULT 0,
    "consultationAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "diagnosticsAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pharmacyAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "proceduresAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "roomChargesAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "otherAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "creditUsedBefore" DOUBLE PRECISION NOT NULL,
    "creditUsedAfter" DOUBLE PRECISION NOT NULL,
    "creditAvailable" DOUBLE PRECISION NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "requiresApproval" BOOLEAN NOT NULL DEFAULT false,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvalNotes" TEXT,
    "submittedToCorporate" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3),
    "submittedBy" TEXT,
    "submissionMethod" TEXT,
    "acknowledgedByCorporate" BOOLEAN NOT NULL DEFAULT false,
    "acknowledgedAt" TIMESTAMP(3),
    "acknowledgmentReference" TEXT,
    "invoiceDocumentUrl" TEXT,
    "attachments" JSONB,
    "isReconciled" BOOLEAN NOT NULL DEFAULT false,
    "reconciledAt" TIMESTAMP(3),
    "reconciledBy" TEXT,
    "reconciliationNotes" TEXT,
    "notes" TEXT,
    "internalNotes" TEXT,
    "corporateNotes" TEXT,
    "isCancelled" BOOLEAN NOT NULL DEFAULT false,
    "cancelledAt" TIMESTAMP(3),
    "cancelledBy" TEXT,
    "cancellationReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "corporate_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "corporate_invoice_line_items" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "itemNumber" INTEGER NOT NULL,
    "employeeId" TEXT NOT NULL,
    "employeeName" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "patientName" TEXT NOT NULL,
    "relationToEmployee" TEXT,
    "visitDate" TIMESTAMP(3) NOT NULL,
    "visitType" TEXT NOT NULL,
    "referenceId" TEXT,
    "referenceNumber" TEXT,
    "serviceName" TEXT NOT NULL,
    "serviceCode" TEXT,
    "categoryId" TEXT,
    "description" TEXT,
    "departmentName" TEXT,
    "doctorName" TEXT,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'per_service',
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "baseAmount" DOUBLE PRECISION NOT NULL,
    "discountPercentage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discountAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "netAmount" DOUBLE PRECISION NOT NULL,
    "isTaxable" BOOLEAN NOT NULL DEFAULT true,
    "hsnCode" TEXT,
    "gstRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "cgst" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sgst" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "igst" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalGST" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "roomCategory" "RoomCategory",
    "requiresApproval" BOOLEAN NOT NULL DEFAULT false,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvalReference" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "corporate_invoice_line_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "corporate_invoice_payments" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "paymentNumber" TEXT NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "transactionId" TEXT,
    "referenceNumber" TEXT,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "ifscCode" TEXT,
    "branchName" TEXT,
    "chequeNumber" TEXT,
    "chequeDate" TIMESTAMP(3),
    "chequeBank" TEXT,
    "neftRtgsReference" TEXT,
    "neftRtgsDate" TIMESTAMP(3),
    "upiId" TEXT,
    "upiTransactionId" TEXT,
    "gatewayProvider" TEXT,
    "gatewayOrderId" TEXT,
    "gatewayPaymentId" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'COMPLETED',
    "isReconciled" BOOLEAN NOT NULL DEFAULT false,
    "reconciledAt" TIMESTAMP(3),
    "reconciledBy" TEXT,
    "reconciliationNotes" TEXT,
    "tdsDeducted" BOOLEAN NOT NULL DEFAULT false,
    "tdsAmount" DOUBLE PRECISION DEFAULT 0,
    "tdsPercentage" DOUBLE PRECISION DEFAULT 0,
    "tdsCertificate" TEXT,
    "isAdjustment" BOOLEAN NOT NULL DEFAULT false,
    "adjustmentReason" TEXT,
    "adjustmentAgainst" TEXT,
    "notes" TEXT,
    "internalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "corporate_invoice_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credit_transactions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "corporateId" TEXT NOT NULL,
    "transactionNumber" TEXT NOT NULL,
    "transactionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "transactionType" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "description" TEXT NOT NULL,
    "creditLimitBefore" DOUBLE PRECISION NOT NULL,
    "creditUsedBefore" DOUBLE PRECISION NOT NULL,
    "creditAvailableBefore" DOUBLE PRECISION NOT NULL,
    "creditLimitAfter" DOUBLE PRECISION NOT NULL,
    "creditUsedAfter" DOUBLE PRECISION NOT NULL,
    "creditAvailableAfter" DOUBLE PRECISION NOT NULL,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "referenceNumber" TEXT,
    "requiresApproval" BOOLEAN NOT NULL DEFAULT false,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvalNotes" TEXT,
    "notes" TEXT,
    "internalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "credit_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "government_schemes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "beneficiaryId" TEXT NOT NULL,
    "beneficiaryName" TEXT NOT NULL,
    "schemeType" "GovernmentSchemeType" NOT NULL,
    "cghsDesignation" TEXT,
    "cghsStation" TEXT,
    "cghsCardNumber" TEXT,
    "echsStation" TEXT,
    "echsCardNumber" TEXT,
    "echsServiceNumber" TEXT,
    "echsRank" TEXT,
    "echsDependentType" TEXT,
    "echsDependentName" TEXT,
    "echsRelationship" TEXT,
    "esicIpNumber" TEXT,
    "esicEmployerCode" TEXT,
    "esicDispensary" TEXT,
    "esicFamilyUnit" TEXT,
    "esicMemberType" TEXT,
    "pmjayFamilyId" TEXT,
    "pmjayRationCard" TEXT,
    "pmjayAadhaarNumber" TEXT,
    "pmjayState" TEXT,
    "pmjayDistrict" TEXT,
    "pmjayVillage" TEXT,
    "pmjayBplCategory" TEXT,
    "stateSchemeName" TEXT,
    "stateSchemeNumber" TEXT,
    "stateSchemeState" TEXT,
    "cardNumber" TEXT,
    "cardIssueDate" TIMESTAMP(3),
    "cardExpiryDate" TIMESTAMP(3),
    "cardPhotoUrl" TEXT,
    "coverageAmount" DOUBLE PRECISION,
    "usedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "availableAmount" DOUBLE PRECISION,
    "coverageStartDate" TIMESTAMP(3),
    "coverageEndDate" TIMESTAMP(3),
    "isLifetimeCoverage" BOOLEAN NOT NULL DEFAULT false,
    "isEligible" BOOLEAN NOT NULL DEFAULT true,
    "eligibilityChecked" BOOLEAN NOT NULL DEFAULT false,
    "eligibilityDate" TIMESTAMP(3),
    "eligibilityNotes" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verificationNotes" TEXT,
    "documents" JSONB,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "government_schemes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "government_claims" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "governmentSchemeId" TEXT NOT NULL,
    "schemeType" "GovernmentSchemeType" NOT NULL,
    "patientId" TEXT NOT NULL,
    "admissionId" TEXT,
    "invoiceId" TEXT,
    "claimNumber" TEXT NOT NULL,
    "claimType" TEXT NOT NULL,
    "claimAmount" DOUBLE PRECISION NOT NULL,
    "approvedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "settledAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rejectedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "patientPayable" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "hospitalReceivable" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" "ClaimStatus" NOT NULL DEFAULT 'INITIATED',
    "requiresPreAuth" BOOLEAN NOT NULL DEFAULT false,
    "preAuthNumber" TEXT,
    "preAuthAmount" DOUBLE PRECISION,
    "preAuthDate" TIMESTAMP(3),
    "preAuthExpiry" TIMESTAMP(3),
    "preAuthStatus" TEXT,
    "preAuthRemarks" TEXT,
    "claimInitiatedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "claimSubmittedDate" TIMESTAMP(3),
    "claimApprovedDate" TIMESTAMP(3),
    "claimRejectedDate" TIMESTAMP(3),
    "claimSettledDate" TIMESTAMP(3),
    "expectedSettlement" TIMESTAMP(3),
    "submittedBy" TEXT,
    "submissionMethod" TEXT,
    "submissionRefNo" TEXT,
    "acknowledgementNo" TEXT,
    "approvedBy" TEXT,
    "approvalRemarks" TEXT,
    "rejectedBy" TEXT,
    "rejectionReason" TEXT,
    "rejectionCode" TEXT,
    "settlementRefNo" TEXT,
    "settlementMode" TEXT,
    "settlementDate" TIMESTAMP(3),
    "settlementRemarks" TEXT,
    "bankTransactionId" TEXT,
    "chequeNumber" TEXT,
    "chequeDate" TIMESTAMP(3),
    "documents" JSONB,
    "procedures" JSONB,
    "diagnosis" TEXT,
    "icdCodes" TEXT[],
    "hospitalName" TEXT,
    "hospitalCode" TEXT,
    "treatmentDate" TIMESTAMP(3),
    "dischargeDate" TIMESTAMP(3),
    "lengthOfStay" INTEGER,
    "requiresFollowUp" BOOLEAN NOT NULL DEFAULT false,
    "followUpDate" TIMESTAMP(3),
    "followUpRemarks" TEXT,
    "statusHistory" JSONB,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "government_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scheme_documents" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "governmentSchemeId" TEXT,
    "governmentClaimId" TEXT,
    "documentType" TEXT NOT NULL,
    "documentName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER,
    "mimeType" TEXT,
    "thumbnailUrl" TEXT,
    "documentNumber" TEXT,
    "issueDate" TIMESTAMP(3),
    "expiryDate" TIMESTAMP(3),
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verificationNotes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uploadedBy" TEXT,

    CONSTRAINT "scheme_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wards" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "wardName" TEXT NOT NULL,
    "wardCode" TEXT NOT NULL,
    "wardNumber" TEXT,
    "wardType" TEXT NOT NULL DEFAULT 'general',
    "roomCategory" "RoomCategory" NOT NULL DEFAULT 'GENERAL',
    "floor" TEXT,
    "building" TEXT,
    "wing" TEXT,
    "totalBeds" INTEGER NOT NULL DEFAULT 0,
    "occupiedBeds" INTEGER NOT NULL DEFAULT 0,
    "availableBeds" INTEGER NOT NULL DEFAULT 0,
    "hasOxygen" BOOLEAN NOT NULL DEFAULT false,
    "hasVentilator" BOOLEAN NOT NULL DEFAULT false,
    "hasMonitoring" BOOLEAN NOT NULL DEFAULT false,
    "hasAC" BOOLEAN NOT NULL DEFAULT false,
    "hasTV" BOOLEAN NOT NULL DEFAULT false,
    "hasWifi" BOOLEAN NOT NULL DEFAULT false,
    "hasAttachedBath" BOOLEAN NOT NULL DEFAULT false,
    "nurseStationId" TEXT,
    "headNurseId" TEXT,
    "basePricePerDay" DOUBLE PRECISION,
    "isGovernmentSchemeWard" BOOLEAN NOT NULL DEFAULT false,
    "allowedSchemes" TEXT,
    "schemeSpecificRules" JSONB,
    "allowedPatientTypes" TEXT,
    "isVIPWard" BOOLEAN NOT NULL DEFAULT false,
    "isCorporateWard" BOOLEAN NOT NULL DEFAULT false,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "beds" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "wardId" TEXT NOT NULL,
    "bedNumber" TEXT NOT NULL,
    "bedCode" TEXT NOT NULL,
    "bedName" TEXT,
    "bedType" TEXT NOT NULL DEFAULT 'standard',
    "roomCategory" "RoomCategory" NOT NULL DEFAULT 'GENERAL',
    "hasOxygen" BOOLEAN NOT NULL DEFAULT false,
    "hasVentilator" BOOLEAN NOT NULL DEFAULT false,
    "hasMonitoring" BOOLEAN NOT NULL DEFAULT false,
    "hasAC" BOOLEAN NOT NULL DEFAULT false,
    "hasTV" BOOLEAN NOT NULL DEFAULT false,
    "hasAttachedBath" BOOLEAN NOT NULL DEFAULT false,
    "hasAttendantBed" BOOLEAN NOT NULL DEFAULT false,
    "roomNumber" TEXT,
    "floor" TEXT,
    "building" TEXT,
    "wing" TEXT,
    "isOccupied" BOOLEAN NOT NULL DEFAULT false,
    "currentPatientId" TEXT,
    "occupiedSince" TIMESTAMP(3),
    "occupiedBy" TEXT,
    "basePricePerDay" DOUBLE PRECISION,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "blockReason" TEXT,
    "blockedFrom" TIMESTAMP(3),
    "blockedUntil" TIMESTAMP(3),
    "isUnderCleaning" BOOLEAN NOT NULL DEFAULT false,
    "isUnderRepair" BOOLEAN NOT NULL DEFAULT false,
    "lastCleanedAt" TIMESTAMP(3),
    "lastMaintenanceAt" TIMESTAMP(3),
    "nextMaintenanceAt" TIMESTAMP(3),
    "description" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "beds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admissions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "bedId" TEXT,
    "wardId" TEXT,
    "admissionNumber" TEXT NOT NULL,
    "admissionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "admissionTime" TEXT,
    "admissionType" TEXT NOT NULL DEFAULT 'planned',
    "admissionMode" TEXT NOT NULL DEFAULT 'walk_in',
    "careLocation" TEXT NOT NULL DEFAULT 'in_hospital',
    "isHomeHospital" BOOLEAN NOT NULL DEFAULT false,
    "chiefComplaint" TEXT NOT NULL,
    "provisionalDiagnosis" TEXT,
    "admittingDoctorId" TEXT NOT NULL,
    "consultingDoctorId" TEXT,
    "departmentId" TEXT,
    "departmentName" TEXT,
    "roomCategory" "RoomCategory",
    "basePricePerDay" DOUBLE PRECISION,
    "status" "AdmissionStatus" NOT NULL DEFAULT 'ADMITTED',
    "dischargeDate" TIMESTAMP(3),
    "dischargeTime" TEXT,
    "dischargeType" TEXT,
    "dischargeDoctorId" TEXT,
    "finalDiagnosis" TEXT,
    "dischargeNotes" TEXT,
    "lengthOfStay" INTEGER,
    "transferredFrom" TEXT,
    "transferredTo" TEXT,
    "transferReason" TEXT,
    "transferDate" TIMESTAMP(3),
    "transferCount" INTEGER NOT NULL DEFAULT 0,
    "paymentMode" TEXT NOT NULL DEFAULT 'self',
    "insurancePolicyId" TEXT,
    "tpaProviderId" TEXT,
    "corporateId" TEXT,
    "governmentSchemeId" TEXT,
    "preAuthRequired" BOOLEAN NOT NULL DEFAULT false,
    "preAuthNumber" TEXT,
    "preAuthAmount" DOUBLE PRECISION,
    "preAuthDate" TIMESTAMP(3),
    "preAuthExpiry" TIMESTAMP(3),
    "estimatedCost" DOUBLE PRECISION,
    "advanceAmount" DOUBLE PRECISION,
    "totalBilled" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalPaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "balanceAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "allergies" TEXT,
    "chronicConditions" TEXT,
    "currentMedications" TEXT,
    "allowAttendant" BOOLEAN NOT NULL DEFAULT true,
    "maxAttendants" INTEGER NOT NULL DEFAULT 1,
    "currentAttendants" INTEGER NOT NULL DEFAULT 0,
    "attendantPassIssued" BOOLEAN NOT NULL DEFAULT false,
    "requiresIsolation" BOOLEAN NOT NULL DEFAULT false,
    "isolationReason" TEXT,
    "requiresOxygen" BOOLEAN NOT NULL DEFAULT false,
    "requiresVentilator" BOOLEAN NOT NULL DEFAULT false,
    "requiresMonitoring" BOOLEAN NOT NULL DEFAULT false,
    "isDNR" BOOLEAN NOT NULL DEFAULT false,
    "isHighRisk" BOOLEAN NOT NULL DEFAULT false,
    "consentObtained" BOOLEAN NOT NULL DEFAULT false,
    "consentDate" TIMESTAMP(3),
    "consentBy" TEXT,
    "admissionNotes" TEXT,
    "specialInstructions" TEXT,
    "dietInstructions" TEXT,
    "nursingInstructions" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "admissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendant_passes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "passNumber" TEXT NOT NULL,
    "issueDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" TIMESTAMP(3) NOT NULL,
    "attendantName" TEXT NOT NULL,
    "attendantRelationship" TEXT NOT NULL,
    "attendantAge" INTEGER,
    "attendantGender" "Gender",
    "attendantPhone" TEXT NOT NULL,
    "attendantAlternatePhone" TEXT,
    "attendantEmail" TEXT,
    "attendantWhatsapp" TEXT,
    "attendantIdType" TEXT,
    "attendantIdNumber" TEXT,
    "attendantAddress" TEXT,
    "attendantCity" TEXT,
    "attendantState" TEXT,
    "attendantPincode" TEXT,
    "attendantPhotoUrl" TEXT,
    "passType" TEXT NOT NULL DEFAULT 'general',
    "accessLevel" TEXT NOT NULL DEFAULT 'ward',
    "allowedAreas" TEXT,
    "restrictions" TEXT,
    "allowedFrom" TEXT,
    "allowedTo" TEXT,
    "is24x7" BOOLEAN NOT NULL DEFAULT false,
    "status" "AttendantPassStatus" NOT NULL DEFAULT 'ACTIVE',
    "revokedAt" TIMESTAMP(3),
    "revokedBy" TEXT,
    "revokedReason" TEXT,
    "suspendedAt" TIMESTAMP(3),
    "suspendedBy" TEXT,
    "suspendedReason" TEXT,
    "suspendedUntil" TIMESTAMP(3),
    "qrCode" TEXT,
    "barcode" TEXT,
    "securityNote" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verificationNotes" TEXT,
    "lastCheckIn" TIMESTAMP(3),
    "lastCheckOut" TIMESTAMP(3),
    "checkInCount" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "issuedBy" TEXT,

    CONSTRAINT "attendant_passes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discharge_summaries" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "summaryNumber" TEXT NOT NULL,
    "summaryDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "preparedBy" TEXT NOT NULL,
    "admissionDate" TIMESTAMP(3) NOT NULL,
    "dischargeDate" TIMESTAMP(3) NOT NULL,
    "lengthOfStay" INTEGER NOT NULL,
    "admissionReason" TEXT NOT NULL,
    "roomCategory" "RoomCategory" NOT NULL,
    "provisionalDiagnosis" TEXT NOT NULL,
    "finalDiagnosis" TEXT NOT NULL,
    "icdCodes" TEXT,
    "comorbidities" TEXT,
    "historyOfPresentIllness" TEXT NOT NULL,
    "pastMedicalHistory" TEXT,
    "familyHistory" TEXT,
    "personalHistory" TEXT,
    "physicalExamination" TEXT,
    "systemicExamination" TEXT,
    "laboratoryInvestigations" TEXT,
    "radiologyInvestigations" TEXT,
    "otherInvestigations" TEXT,
    "treatmentGiven" TEXT NOT NULL,
    "proceduresPerformed" TEXT,
    "medicationsGiven" TEXT,
    "dischargeType" TEXT NOT NULL DEFAULT 'normal',
    "conditionAtDischarge" TEXT NOT NULL,
    "dischargeAdvice" TEXT NOT NULL,
    "dietAdvice" TEXT,
    "activityRestrictions" TEXT,
    "dischargeMedications" TEXT,
    "followUpRequired" BOOLEAN NOT NULL DEFAULT true,
    "followUpDate" TIMESTAMP(3),
    "followUpWith" TEXT,
    "followUpNotes" TEXT,
    "referralRequired" BOOLEAN NOT NULL DEFAULT false,
    "referredTo" TEXT,
    "referralReason" TEXT,
    "primaryLanguage" TEXT NOT NULL DEFAULT 'en',
    "translatedSummary" TEXT,
    "translationDate" TIMESTAMP(3),
    "translatedBy" TEXT,
    "translations" JSONB,
    "attachments" JSONB,
    "totalBilled" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalPaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "balanceAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "doctorSignature" TEXT,
    "patientSignature" TEXT,
    "witnessSignature" TEXT,
    "witnessName" TEXT,
    "witnessRelation" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verificationNotes" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "isDraft" BOOLEAN NOT NULL DEFAULT true,
    "isShared" BOOLEAN NOT NULL DEFAULT false,
    "sharedAt" TIMESTAMP(3),
    "sharedVia" TEXT,
    "additionalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "discharge_summaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ward_transfers" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "transferNumber" TEXT NOT NULL,
    "transferDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "transferTime" TEXT,
    "fromWardId" TEXT NOT NULL,
    "fromBedId" TEXT,
    "fromWardName" TEXT,
    "fromBedNumber" TEXT,
    "fromRoomCategory" "RoomCategory" NOT NULL,
    "toWardId" TEXT NOT NULL,
    "toBedId" TEXT,
    "toWardName" TEXT,
    "toBedNumber" TEXT,
    "toRoomCategory" "RoomCategory" NOT NULL,
    "transferType" TEXT NOT NULL DEFAULT 'internal',
    "transferReason" TEXT NOT NULL,
    "urgency" TEXT NOT NULL DEFAULT 'routine',
    "medicalReason" TEXT,
    "clinicalIndication" TEXT,
    "requiresSpecialCare" BOOLEAN NOT NULL DEFAULT false,
    "requestedBy" TEXT NOT NULL,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "rejectedBy" TEXT,
    "rejectedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "executedBy" TEXT,
    "executedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "patientConditionBefore" TEXT,
    "patientConditionAfter" TEXT,
    "vitalsBeforeTransfer" JSONB,
    "vitalsAfterTransfer" JSONB,
    "equipmentMoved" TEXT,
    "oxygenRequired" BOOLEAN NOT NULL DEFAULT false,
    "ventilatorRequired" BOOLEAN NOT NULL DEFAULT false,
    "monitoringRequired" BOOLEAN NOT NULL DEFAULT false,
    "ambulanceUsed" BOOLEAN NOT NULL DEFAULT false,
    "attendantTransferred" BOOLEAN NOT NULL DEFAULT true,
    "attendantPassUpdated" BOOLEAN NOT NULL DEFAULT false,
    "oldPricePerDay" DOUBLE PRECISION,
    "newPricePerDay" DOUBLE PRECISION,
    "priceDifference" DOUBLE PRECISION,
    "handoverNotes" TEXT,
    "receivingNotes" TEXT,
    "handoverBy" TEXT,
    "receivedBy" TEXT,
    "handoverChecklist" JSONB,
    "transferDocuments" JSONB,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ward_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "home_hospital_care" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "careNumber" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endDate" TIMESTAMP(3),
    "homeAddress" TEXT NOT NULL,
    "homeCity" TEXT NOT NULL,
    "homeState" TEXT NOT NULL,
    "homePincode" TEXT NOT NULL,
    "homeCountry" TEXT NOT NULL DEFAULT 'India',
    "homeLatitude" DOUBLE PRECISION,
    "homeLongitude" DOUBLE PRECISION,
    "homeAccessNotes" TEXT,
    "homeEnvironmentSuitable" BOOLEAN NOT NULL DEFAULT false,
    "assessmentDate" TIMESTAMP(3),
    "assessedBy" TEXT,
    "assessmentNotes" TEXT,
    "assessmentChecklist" JSONB,
    "requiresOxygen" BOOLEAN NOT NULL DEFAULT false,
    "oxygenConcentrator" BOOLEAN NOT NULL DEFAULT false,
    "requiresVentilator" BOOLEAN NOT NULL DEFAULT false,
    "requiresMonitoring" BOOLEAN NOT NULL DEFAULT false,
    "requiresIVStand" BOOLEAN NOT NULL DEFAULT false,
    "requiresHospitalBed" BOOLEAN NOT NULL DEFAULT false,
    "requiresWheelchair" BOOLEAN NOT NULL DEFAULT false,
    "requiresWalker" BOOLEAN NOT NULL DEFAULT false,
    "requiresCommode" BOOLEAN NOT NULL DEFAULT false,
    "otherEquipment" TEXT,
    "equipmentProvided" JSONB,
    "equipmentDeliveryDate" TIMESTAMP(3),
    "equipmentDeliveredBy" TEXT,
    "equipmentReturnDate" TIMESTAMP(3),
    "equipmentCondition" TEXT,
    "carePackageType" TEXT NOT NULL DEFAULT 'basic',
    "carePackageName" TEXT,
    "packagePricePerDay" DOUBLE PRECISION,
    "packageIncludes" TEXT,
    "primaryDoctorId" TEXT NOT NULL,
    "primaryNurseId" TEXT,
    "backupDoctorId" TEXT,
    "backupNurseId" TEXT,
    "physiotherapistId" TEXT,
    "careCoordinatorId" TEXT,
    "emergencyContactId" TEXT,
    "doctorVisitFrequency" TEXT NOT NULL DEFAULT 'daily',
    "nurseVisitFrequency" TEXT NOT NULL DEFAULT 'daily',
    "nextDoctorVisit" TIMESTAMP(3),
    "nextNurseVisit" TIMESTAMP(3),
    "totalVisitsPlanned" INTEGER NOT NULL DEFAULT 0,
    "totalVisitsCompleted" INTEGER NOT NULL DEFAULT 0,
    "ivTherapy" BOOLEAN NOT NULL DEFAULT false,
    "woundCare" BOOLEAN NOT NULL DEFAULT false,
    "catheterCare" BOOLEAN NOT NULL DEFAULT false,
    "physiotherapy" BOOLEAN NOT NULL DEFAULT false,
    "respiratoryCare" BOOLEAN NOT NULL DEFAULT false,
    "palliativeCare" BOOLEAN NOT NULL DEFAULT false,
    "postSurgicalCare" BOOLEAN NOT NULL DEFAULT false,
    "chronicDiseaseMgmt" BOOLEAN NOT NULL DEFAULT false,
    "elderCare" BOOLEAN NOT NULL DEFAULT false,
    "maternityPostnatalCare" BOOLEAN NOT NULL DEFAULT false,
    "labTestsAtHome" BOOLEAN NOT NULL DEFAULT false,
    "xrayAtHome" BOOLEAN NOT NULL DEFAULT false,
    "ecgAtHome" BOOLEAN NOT NULL DEFAULT false,
    "ultrasoundAtHome" BOOLEAN NOT NULL DEFAULT false,
    "diagnosticServices" TEXT,
    "medicationDelivery" BOOLEAN NOT NULL DEFAULT false,
    "medicationSchedule" JSONB,
    "medicationAdministered" BOOLEAN NOT NULL DEFAULT false,
    "hasHomeCaregiver" BOOLEAN NOT NULL DEFAULT false,
    "caregiverName" TEXT,
    "caregiverRelationship" TEXT,
    "caregiverPhone" TEXT,
    "caregiverTrained" BOOLEAN NOT NULL DEFAULT false,
    "caregiverTrainingDate" TIMESTAMP(3),
    "caregiverInstructions" TEXT,
    "emergencyProtocol" TEXT NOT NULL,
    "nearestHospital" TEXT,
    "nearestHospitalDistance" DOUBLE PRECISION,
    "ambulanceOnStandby" BOOLEAN NOT NULL DEFAULT false,
    "ambulanceProvider" TEXT,
    "videoConsultEnabled" BOOLEAN NOT NULL DEFAULT false,
    "remoteMonitoringEnabled" BOOLEAN NOT NULL DEFAULT false,
    "dailyCheckInRequired" BOOLEAN NOT NULL DEFAULT true,
    "checkInTime" TEXT,
    "vitalMonitoringFrequency" TEXT NOT NULL DEFAULT 'daily',
    "remoteVitalDevices" JSONB,
    "alertThresholds" JSONB,
    "infectionControlProtocol" TEXT,
    "ppeRequired" BOOLEAN NOT NULL DEFAULT true,
    "isolationRequired" BOOLEAN NOT NULL DEFAULT false,
    "isolationReason" TEXT,
    "familyEducationProvided" BOOLEAN NOT NULL DEFAULT false,
    "educationDate" TIMESTAMP(3),
    "educationBy" TEXT,
    "educationTopics" TEXT,
    "familyCompetencyChecked" BOOLEAN NOT NULL DEFAULT false,
    "transitionToHospital" BOOLEAN NOT NULL DEFAULT false,
    "transitionDate" TIMESTAMP(3),
    "transitionReason" TEXT,
    "transitionPlan" TEXT,
    "safetyIncidents" INTEGER NOT NULL DEFAULT 0,
    "qualityScore" DOUBLE PRECISION,
    "patientSatisfaction" DOUBLE PRECISION,
    "familySatisfaction" DOUBLE PRECISION,
    "insuranceApproved" BOOLEAN NOT NULL DEFAULT false,
    "insuranceApprovalNumber" TEXT,
    "dailyBillingAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalBilled" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalPaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "balanceAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'active',
    "pausedAt" TIMESTAMP(3),
    "pauseReason" TEXT,
    "resumedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "completionNotes" TEXT,
    "outcomeStatus" TEXT,
    "careNotes" TEXT,
    "specialNotes" TEXT,
    "coordinatorNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "home_hospital_care_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "home_visits" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "homeHospitalCareId" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "visitNumber" TEXT NOT NULL,
    "visitDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "visitTime" TEXT,
    "visitType" TEXT NOT NULL DEFAULT 'routine',
    "visitPurpose" TEXT NOT NULL,
    "isEmergency" BOOLEAN NOT NULL DEFAULT false,
    "urgency" TEXT NOT NULL DEFAULT 'routine',
    "scheduledDate" TIMESTAMP(3),
    "scheduledTime" TEXT,
    "scheduledBy" TEXT,
    "primaryVisitorId" TEXT NOT NULL,
    "primaryVisitorType" TEXT NOT NULL,
    "accompaniedBy" TEXT,
    "teamSize" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'scheduled',
    "departureTime" TEXT,
    "arrivalTime" TEXT,
    "departureFromHome" TEXT,
    "returnTime" TEXT,
    "travelDistance" DOUBLE PRECISION,
    "travelMode" TEXT,
    "vehicleNumber" TEXT,
    "driverName" TEXT,
    "driverPhone" TEXT,
    "parkingNotes" TEXT,
    "plannedDuration" INTEGER,
    "actualDuration" INTEGER,
    "chiefComplaint" TEXT,
    "patientCondition" TEXT,
    "vitalSigns" JSONB,
    "physicalExamination" TEXT,
    "systemicExamination" TEXT,
    "painScore" INTEGER,
    "mobilityStatus" TEXT,
    "mentalStatus" TEXT,
    "nutritionStatus" TEXT,
    "hydrationStatus" TEXT,
    "proceduresPerformed" TEXT,
    "woundCareProvided" BOOLEAN NOT NULL DEFAULT false,
    "ivTherapyGiven" BOOLEAN NOT NULL DEFAULT false,
    "catheterCare" BOOLEAN NOT NULL DEFAULT false,
    "physiotherapyGiven" BOOLEAN NOT NULL DEFAULT false,
    "medicationsGiven" BOOLEAN NOT NULL DEFAULT false,
    "medicationList" TEXT,
    "samplesCollected" BOOLEAN NOT NULL DEFAULT false,
    "sampleTypes" TEXT,
    "labTestsOrdered" TEXT,
    "diagnosticsDone" TEXT,
    "equipmentChecked" BOOLEAN NOT NULL DEFAULT false,
    "equipmentStatus" TEXT,
    "equipmentIssues" TEXT,
    "equipmentDelivered" TEXT,
    "equipmentPickedUp" TEXT,
    "medicationReview" BOOLEAN NOT NULL DEFAULT false,
    "medicationCompliance" TEXT,
    "medicationChanges" TEXT,
    "prescriptionUpdated" BOOLEAN NOT NULL DEFAULT false,
    "medicationsDelivered" BOOLEAN NOT NULL DEFAULT false,
    "medicationListDelivered" TEXT,
    "caregiverPresent" BOOLEAN NOT NULL DEFAULT false,
    "caregiverName" TEXT,
    "caregiverCompetency" TEXT,
    "caregiverConcerns" TEXT,
    "caregiverEducation" BOOLEAN NOT NULL DEFAULT false,
    "caregiverEducationTopics" TEXT,
    "homeEnvironmentSafe" BOOLEAN NOT NULL DEFAULT true,
    "homeEnvironmentIssues" TEXT,
    "homeEnvironmentChanges" TEXT,
    "treatmentPlanUpdated" BOOLEAN NOT NULL DEFAULT false,
    "treatmentPlanChanges" TEXT,
    "referralRequired" BOOLEAN NOT NULL DEFAULT false,
    "referralTo" TEXT,
    "referralReason" TEXT,
    "hospitalizationNeeded" BOOLEAN NOT NULL DEFAULT false,
    "hospitalizationReason" TEXT,
    "nextVisitRequired" BOOLEAN NOT NULL DEFAULT true,
    "nextVisitDate" TIMESTAMP(3),
    "nextVisitPurpose" TEXT,
    "patientSatisfaction" DOUBLE PRECISION,
    "familySatisfaction" DOUBLE PRECISION,
    "feedbackComments" TEXT,
    "complaintsRaised" BOOLEAN NOT NULL DEFAULT false,
    "complaintDetails" TEXT,
    "safetyIncident" BOOLEAN NOT NULL DEFAULT false,
    "incidentType" TEXT,
    "incidentDescription" TEXT,
    "incidentReported" BOOLEAN NOT NULL DEFAULT false,
    "visitPhotos" JSONB,
    "visitDocuments" JSONB,
    "consentObtained" BOOLEAN NOT NULL DEFAULT false,
    "consentType" TEXT,
    "visitCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "additionalCharges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paymentCollected" BOOLEAN NOT NULL DEFAULT false,
    "paymentAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paymentMode" TEXT,
    "visitNotes" TEXT,
    "clinicalNotes" TEXT,
    "coordinatorNotes" TEXT,
    "internalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "home_visits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tpa_providers" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "contactPerson" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "supportPhone" TEXT,
    "supportEmail" TEXT,
    "emergencyPhone" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "country" TEXT NOT NULL DEFAULT 'India',
    "hasApiIntegration" BOOLEAN NOT NULL DEFAULT false,
    "apiEndpoint" TEXT,
    "apiVersion" TEXT,
    "apiKey" TEXT,
    "apiSecret" TEXT,
    "apiUsername" TEXT,
    "apiPassword" TEXT,
    "authType" TEXT,
    "webhookUrl" TEXT,
    "preAuthRequired" BOOLEAN NOT NULL DEFAULT true,
    "preAuthAutoApproval" BOOLEAN NOT NULL DEFAULT false,
    "autoApprovalLimit" DOUBLE PRECISION,
    "claimSubmissionMode" TEXT NOT NULL DEFAULT 'manual',
    "documentFormat" TEXT,
    "requiresDigitalSign" BOOLEAN NOT NULL DEFAULT false,
    "supportsCashless" BOOLEAN NOT NULL DEFAULT true,
    "supportsReimbursement" BOOLEAN NOT NULL DEFAULT true,
    "settlementCycle" INTEGER DEFAULT 30,
    "penaltyPercentage" DOUBLE PRECISION DEFAULT 0,
    "discountPercentage" DOUBLE PRECISION DEFAULT 0,
    "isNetworkProvider" BOOLEAN NOT NULL DEFAULT true,
    "networkType" TEXT,
    "agreementNumber" TEXT,
    "agreementDate" TIMESTAMP(3),
    "agreementExpiry" TIMESTAMP(3),
    "agreementDocument" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "averageSettlementDays" DOUBLE PRECISION,
    "approvalRate" DOUBLE PRECISION,
    "rejectionRate" DOUBLE PRECISION,
    "lastClaimDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tpa_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurance_policies" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "policyNumber" TEXT NOT NULL,
    "policyType" "PolicyType" NOT NULL,
    "policyName" TEXT NOT NULL,
    "insuranceCompany" TEXT NOT NULL,
    "tpaProviderId" TEXT,
    "policyHolderName" TEXT NOT NULL,
    "policyHolderRelation" TEXT NOT NULL,
    "policyHolderDateOfBirth" TIMESTAMP(3),
    "policyHolderGender" "Gender",
    "policyHolderPhone" TEXT,
    "policyHolderEmail" TEXT,
    "policyHolderAadhaar" TEXT,
    "policyHolderEmployeeId" TEXT,
    "sumInsured" DOUBLE PRECISION NOT NULL,
    "sumAvailable" DOUBLE PRECISION NOT NULL,
    "usedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "copayPercentage" DOUBLE PRECISION DEFAULT 0,
    "deductible" DOUBLE PRECISION DEFAULT 0,
    "policyStartDate" TIMESTAMP(3) NOT NULL,
    "policyEndDate" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "renewalDate" TIMESTAMP(3),
    "lastRenewalDate" TIMESTAMP(3),
    "gracePeriodDays" INTEGER DEFAULT 30,
    "roomRentLimit" DOUBLE PRECISION,
    "icuRentLimit" DOUBLE PRECISION,
    "ambulanceLimit" DOUBLE PRECISION,
    "preHospitalizationDays" INTEGER DEFAULT 30,
    "postHospitalizationDays" INTEGER DEFAULT 60,
    "preExistingWaitingPeriod" INTEGER DEFAULT 0,
    "specificDiseaseWaiting" INTEGER DEFAULT 0,
    "maternityWaitingPeriod" INTEGER DEFAULT 0,
    "hasPreExistingConditions" BOOLEAN NOT NULL DEFAULT false,
    "preExistingConditions" TEXT,
    "exclusions" TEXT,
    "isCorporatePolicy" BOOLEAN NOT NULL DEFAULT false,
    "corporateId" TEXT,
    "corporateName" TEXT,
    "hrContactName" TEXT,
    "hrContactPhone" TEXT,
    "hrContactEmail" TEXT,
    "isGovernmentScheme" BOOLEAN NOT NULL DEFAULT false,
    "governmentSchemeType" "GovernmentSchemeType",
    "schemeId" TEXT,
    "policyDocumentUrl" TEXT,
    "cardFrontUrl" TEXT,
    "cardBackUrl" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verificationNotes" TEXT,
    "tpaMemberId" TEXT,
    "tpaCardNumber" TEXT,
    "tpaContactPhone" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurance_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurance_claims" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "policyId" TEXT NOT NULL,
    "tpaProviderId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "admissionId" TEXT,
    "appointmentId" TEXT,
    "invoiceId" TEXT,
    "claimNumber" TEXT NOT NULL,
    "claimType" TEXT NOT NULL,
    "claimAmount" DOUBLE PRECISION NOT NULL,
    "approvedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "settledAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "deductedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" "ClaimStatus" NOT NULL,
    "requiresPreAuth" BOOLEAN NOT NULL DEFAULT false,
    "preAuthNumber" TEXT,
    "preAuthAmount" DOUBLE PRECISION,
    "preAuthDate" TIMESTAMP(3),
    "preAuthExpiry" TIMESTAMP(3),
    "preAuthStatus" TEXT,
    "preAuthRequestedBy" TEXT,
    "preAuthApprovedBy" TEXT,
    "claimInitiatedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "claimSubmittedDate" TIMESTAMP(3),
    "claimApprovedDate" TIMESTAMP(3),
    "claimRejectedDate" TIMESTAMP(3),
    "claimSettledDate" TIMESTAMP(3),
    "expectedSettlementDate" TIMESTAMP(3),
    "isRejected" BOOLEAN NOT NULL DEFAULT false,
    "rejectionReason" TEXT,
    "rejectionCode" TEXT,
    "rejectionDate" TIMESTAMP(3),
    "canAppeal" BOOLEAN NOT NULL DEFAULT false,
    "appealDeadline" TIMESTAMP(3),
    "isAppealed" BOOLEAN NOT NULL DEFAULT false,
    "appealDate" TIMESTAMP(3),
    "appealReason" TEXT,
    "appealStatus" TEXT,
    "appealOutcome" TEXT,
    "appealSettledDate" TIMESTAMP(3),
    "documents" JSONB,
    "hasDischargeCard" BOOLEAN NOT NULL DEFAULT false,
    "hasMedicalRecords" BOOLEAN NOT NULL DEFAULT false,
    "hasInvestigationReports" BOOLEAN NOT NULL DEFAULT false,
    "hasPharmacyBills" BOOLEAN NOT NULL DEFAULT false,
    "hasConsultationNotes" BOOLEAN NOT NULL DEFAULT false,
    "hasConsentForms" BOOLEAN NOT NULL DEFAULT false,
    "hasIdentityProof" BOOLEAN NOT NULL DEFAULT false,
    "hasPolicyDocument" BOOLEAN NOT NULL DEFAULT false,
    "tpaReferenceNumber" TEXT,
    "tpaContactPerson" TEXT,
    "tpaContactPhone" TEXT,
    "tpaContactEmail" TEXT,
    "tpaRemarks" TEXT,
    "hospitalClaimNumber" TEXT,
    "claimProcessedBy" TEXT,
    "claimSubmittedBy" TEXT,
    "hospitalBillAmount" DOUBLE PRECISION NOT NULL,
    "eligibleAmount" DOUBLE PRECISION,
    "copayAmount" DOUBLE PRECISION DEFAULT 0,
    "deductibleAmount" DOUBLE PRECISION DEFAULT 0,
    "nonCoveredAmount" DOUBLE PRECISION DEFAULT 0,
    "patientPayable" DOUBLE PRECISION DEFAULT 0,
    "settlementMode" TEXT,
    "settlementReference" TEXT,
    "settlementDate" TIMESTAMP(3),
    "settlementRemarks" TEXT,
    "submissionAttempts" INTEGER NOT NULL DEFAULT 0,
    "lastSubmissionDate" TIMESTAMP(3),
    "lastStatusUpdate" TIMESTAMP(3),
    "statusHistory" JSONB,
    "notificationsSent" JSONB,
    "lastNotificationDate" TIMESTAMP(3),
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "slaBreached" BOOLEAN NOT NULL DEFAULT false,
    "slaDueDate" TIMESTAMP(3),
    "daysInProcess" INTEGER,
    "isOverdue" BOOLEAN NOT NULL DEFAULT false,
    "internalNotes" TEXT,
    "tpaNotes" TEXT,
    "patientNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurance_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pre_authorizations" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "policyId" TEXT NOT NULL,
    "tpaProviderId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "claimId" TEXT,
    "preAuthNumber" TEXT NOT NULL,
    "preAuthType" TEXT NOT NULL,
    "requestedAmount" DOUBLE PRECISION NOT NULL,
    "approvedAmount" DOUBLE PRECISION DEFAULT 0,
    "status" TEXT NOT NULL,
    "diagnosis" TEXT NOT NULL,
    "secondaryDiagnosis" TEXT,
    "icdCodes" TEXT,
    "proposedTreatment" TEXT NOT NULL,
    "proposedProcedures" TEXT NOT NULL,
    "procedureCodes" TEXT,
    "admissionType" TEXT NOT NULL,
    "proposedAdmissionDate" TIMESTAMP(3) NOT NULL,
    "estimatedLengthOfStay" INTEGER,
    "roomCategory" "RoomCategory",
    "estimatedRoomRent" DOUBLE PRECISION,
    "requiresIcu" BOOLEAN NOT NULL DEFAULT false,
    "requiresSurgery" BOOLEAN NOT NULL DEFAULT false,
    "estimatedHospitalCharges" DOUBLE PRECISION NOT NULL,
    "estimatedDoctorFees" DOUBLE PRECISION,
    "estimatedInvestigations" DOUBLE PRECISION,
    "estimatedMedicines" DOUBLE PRECISION,
    "estimatedConsumables" DOUBLE PRECISION,
    "estimatedOtCharges" DOUBLE PRECISION,
    "estimatedTotal" DOUBLE PRECISION NOT NULL,
    "requestedBy" TEXT NOT NULL,
    "requestedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "urgency" TEXT NOT NULL DEFAULT 'routine',
    "approvedBy" TEXT,
    "approvedDate" TIMESTAMP(3),
    "approvalRemarks" TEXT,
    "approvalConditions" TEXT,
    "rejectedBy" TEXT,
    "rejectedDate" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "rejectionCode" TEXT,
    "validFrom" TIMESTAMP(3),
    "validUntil" TIMESTAMP(3),
    "isExpired" BOOLEAN NOT NULL DEFAULT false,
    "isExtended" BOOLEAN NOT NULL DEFAULT false,
    "extensionRequestedDate" TIMESTAMP(3),
    "extensionApprovedDate" TIMESTAMP(3),
    "extendedValidUntil" TIMESTAMP(3),
    "extensionReason" TEXT,
    "documents" JSONB,
    "hasDoctorPrescription" BOOLEAN NOT NULL DEFAULT false,
    "hasInvestigationReports" BOOLEAN NOT NULL DEFAULT false,
    "hasPreviousMedicalRecords" BOOLEAN NOT NULL DEFAULT false,
    "hasConsentForm" BOOLEAN NOT NULL DEFAULT false,
    "tpaReferenceNumber" TEXT,
    "tpaContactPerson" TEXT,
    "tpaContactPhone" TEXT,
    "tpaContactEmail" TEXT,
    "tpaRemarks" TEXT,
    "hospitalReferenceNumber" TEXT,
    "treatingDoctorId" TEXT,
    "treatingDoctorName" TEXT,
    "departmentId" TEXT,
    "departmentName" TEXT,
    "isUtilized" BOOLEAN NOT NULL DEFAULT false,
    "utilizationDate" TIMESTAMP(3),
    "actualAdmissionDate" TIMESTAMP(3),
    "actualDischargeDate" TIMESTAMP(3),
    "actualAmount" DOUBLE PRECISION,
    "amountUtilized" DOUBLE PRECISION DEFAULT 0,
    "amountRemaining" DOUBLE PRECISION,
    "isCancelled" BOOLEAN NOT NULL DEFAULT false,
    "cancellationDate" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "cancelledBy" TEXT,
    "statusHistory" JSONB,
    "lastStatusUpdate" TIMESTAMP(3),
    "notificationsSent" JSONB,
    "lastNotificationDate" TIMESTAMP(3),
    "internalNotes" TEXT,
    "tpaNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pre_authorizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurance_claim_documents" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "claimId" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "documentName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER,
    "mimeType" TEXT,
    "thumbnailUrl" TEXT,
    "documentDate" TIMESTAMP(3),
    "issuedBy" TEXT,
    "documentNumber" TEXT,
    "uploadedBy" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verificationNotes" TEXT,
    "submittedToTpa" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3),
    "tpaAcknowledged" BOOLEAN NOT NULL DEFAULT false,
    "tpaAcknowledgedAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurance_claim_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integrations" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'inactive',
    "isEnabled" BOOLEAN NOT NULL DEFAULT false,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "config" JSONB NOT NULL,
    "assignmentId" TEXT,
    "isOverride" BOOLEAN NOT NULL DEFAULT false,
    "overridesIntegrationId" TEXT,
    "healthStatus" TEXT,
    "lastHealthCheck" TIMESTAMP(3),
    "lastSuccessAt" TIMESTAMP(3),
    "lastErrorAt" TIMESTAMP(3),
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "usageStats" JSONB,
    "requestsPerDay" INTEGER,
    "requestsPerMonth" INTEGER,
    "rateLimit" INTEGER,
    "metadata" JSONB,
    "notifyOnError" BOOLEAN NOT NULL DEFAULT true,
    "notifyOnSuccess" BOOLEAN NOT NULL DEFAULT false,
    "notificationEmails" TEXT[],
    "webhookUrl" TEXT,
    "webhookSecret" TEXT,
    "testMode" BOOLEAN NOT NULL DEFAULT false,
    "testConfig" JSONB,
    "lastTestedAt" TIMESTAMP(3),
    "isDeprecated" BOOLEAN NOT NULL DEFAULT false,
    "deprecatedAt" TIMESTAMP(3),
    "deprecationReason" TEXT,
    "replacementId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "integrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_logs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "integrationId" TEXT,
    "provider" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "method" TEXT,
    "endpoint" TEXT,
    "status" TEXT NOT NULL,
    "requestData" JSONB,
    "responseData" JSONB,
    "statusCode" INTEGER,
    "errorMessage" TEXT,
    "errorCode" TEXT,
    "errorDetails" JSONB,
    "duration" INTEGER,
    "retries" INTEGER NOT NULL DEFAULT 0,
    "userId" TEXT,
    "patientId" TEXT,
    "orderId" TEXT,
    "invoiceId" TEXT,
    "metadata" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "integration_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "families" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "familyName" TEXT NOT NULL,
    "familyCode" TEXT,
    "familyHeadId" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "country" TEXT NOT NULL DEFAULT 'India',
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "families_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patients" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "middleName" TEXT,
    "lastName" TEXT NOT NULL,
    "firstNameLocal" TEXT,
    "middleNameLocal" TEXT,
    "lastNameLocal" TEXT,
    "preferredName" TEXT,
    "dateOfBirth" TIMESTAMP(3) NOT NULL,
    "gender" "Gender" NOT NULL,
    "bloodGroup" TEXT,
    "maritalStatus" TEXT,
    "aadhaarNumber" TEXT,
    "abhaId" TEXT,
    "abhaAddress" TEXT,
    "abhaLinked" BOOLEAN NOT NULL DEFAULT false,
    "phone" TEXT NOT NULL,
    "alternatePhone" TEXT,
    "email" TEXT,
    "whatsappNumber" TEXT,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'India',
    "familyId" TEXT,
    "relationToHead" TEXT,
    "primaryLanguage" TEXT NOT NULL DEFAULT 'en',
    "secondaryLanguage" TEXT,
    "preferredContactMethod" TEXT NOT NULL DEFAULT 'phone',
    "allowWhatsApp" BOOLEAN NOT NULL DEFAULT true,
    "allowSMS" BOOLEAN NOT NULL DEFAULT true,
    "allowEmail" BOOLEAN NOT NULL DEFAULT true,
    "allowAppNotifications" BOOLEAN NOT NULL DEFAULT true,
    "allowMarketingComms" BOOLEAN NOT NULL DEFAULT false,
    "doNotDisturb" BOOLEAN NOT NULL DEFAULT false,
    "dndStartTime" TEXT,
    "dndEndTime" TEXT,
    "isWalkIn" BOOLEAN NOT NULL DEFAULT false,
    "patientType" TEXT NOT NULL DEFAULT 'general',
    "allergies" TEXT,
    "chronicConditions" TEXT,
    "currentMedications" TEXT,
    "hasInsurance" BOOLEAN NOT NULL DEFAULT false,
    "insurancePolicyNumber" TEXT,
    "insuranceProvider" TEXT,
    "gstin" TEXT,
    "hasGovernmentScheme" BOOLEAN NOT NULL DEFAULT false,
    "governmentSchemeType" "GovernmentSchemeType",
    "governmentSchemeId" TEXT,
    "isCorporatePatient" BOOLEAN NOT NULL DEFAULT false,
    "corporateId" TEXT,
    "employeeId" TEXT,
    "photoUrl" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "isDeceased" BOOLEAN NOT NULL DEFAULT false,
    "deceasedDate" TIMESTAMP(3),
    "registrationNumber" TEXT,
    "registrationDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_contacts" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "contactType" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "alternatePhone" TEXT,
    "email" TEXT,
    "whatsappNumber" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "country" TEXT NOT NULL DEFAULT 'India',
    "isGuardian" BOOLEAN NOT NULL DEFAULT false,
    "guardianIdType" TEXT,
    "guardianIdNumber" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emergency_contacts" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "alternatePhone" TEXT,
    "email" TEXT,
    "whatsappNumber" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "country" TEXT NOT NULL DEFAULT 'India',
    "priority" INTEGER NOT NULL DEFAULT 1,
    "availableAlways" BOOLEAN NOT NULL DEFAULT true,
    "availableFrom" TEXT,
    "availableTo" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "emergency_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_documents" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "documentName" TEXT NOT NULL,
    "documentNumber" TEXT,
    "issueDate" TIMESTAMP(3),
    "expiryDate" TIMESTAMP(3),
    "issuingAuthority" TEXT,
    "fileUrl" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER,
    "mimeType" TEXT,
    "thumbnailUrl" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verificationNotes" TEXT,
    "extractedData" JSONB,
    "ocrConfidence" DOUBLE PRECISION,
    "category" TEXT NOT NULL DEFAULT 'identity',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "isSensitive" BOOLEAN NOT NULL DEFAULT true,
    "accessLog" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uploadedBy" TEXT,

    CONSTRAINT "patient_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gst_configurations" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "tenantGSTIN" TEXT NOT NULL,
    "tenantLegalName" TEXT NOT NULL,
    "tenantTradeName" TEXT,
    "tenantPAN" TEXT,
    "tenantState" TEXT NOT NULL,
    "tenantStateCode" TEXT NOT NULL,
    "tenantAddress" TEXT NOT NULL,
    "tenantCity" TEXT NOT NULL,
    "tenantPincode" TEXT NOT NULL,
    "tenantGSTCategory" TEXT NOT NULL,
    "gstRegistrationDate" TIMESTAMP(3),
    "gstRegistrationType" TEXT,
    "isCompositionScheme" BOOLEAN NOT NULL DEFAULT false,
    "compositionTurnoverCap" DOUBLE PRECISION,
    "compositionTaxRate" DOUBLE PRECISION,
    "compositionEffectiveFrom" TIMESTAMP(3),
    "defaultGSTRate" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "healthcareServicesRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "medicinesRate" DOUBLE PRECISION NOT NULL DEFAULT 12,
    "medicalEquipmentRate" DOUBLE PRECISION NOT NULL DEFAULT 12,
    "diagnosticsRate" DOUBLE PRECISION NOT NULL DEFAULT 5,
    "roomChargesRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "surgeryRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "consultationRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "defaultHSNCode" TEXT,
    "defaultSACCode" TEXT,
    "defaultToIGST" BOOLEAN NOT NULL DEFAULT false,
    "reverseChargeApplicable" BOOLEAN NOT NULL DEFAULT false,
    "reverseChargeCategories" TEXT[],
    "invoicePrefix" TEXT NOT NULL DEFAULT 'INV',
    "invoiceSeriesStart" INTEGER NOT NULL DEFAULT 1,
    "invoiceSeriesEnd" INTEGER,
    "financialYearInInvoice" BOOLEAN NOT NULL DEFAULT true,
    "resetSeriesAnnually" BOOLEAN NOT NULL DEFAULT true,
    "invoiceFooterText" TEXT,
    "invoiceTermsConditions" TEXT,
    "eInvoiceEnabled" BOOLEAN NOT NULL DEFAULT false,
    "eInvoiceIRN" TEXT,
    "eInvoiceQRCode" BOOLEAN NOT NULL DEFAULT false,
    "eInvoiceProvider" TEXT,
    "eInvoiceAPIEndpoint" TEXT,
    "eInvoiceAPIKey" TEXT,
    "eWayBillEnabled" BOOLEAN NOT NULL DEFAULT false,
    "eWayBillThreshold" DOUBLE PRECISION,
    "eWayBillProvider" TEXT,
    "eWayBillAPIEndpoint" TEXT,
    "eWayBillAPIKey" TEXT,
    "gstReturnFilingFrequency" TEXT NOT NULL DEFAULT 'monthly',
    "gstReturnDueDay" INTEGER NOT NULL DEFAULT 20,
    "gstReturnAutoGenerate" BOOLEAN NOT NULL DEFAULT false,
    "gstReturnNotifyBefore" INTEGER NOT NULL DEFAULT 5,
    "gstr1FilingFrequency" TEXT NOT NULL DEFAULT 'monthly',
    "gstr1DueDay" INTEGER NOT NULL DEFAULT 11,
    "gstr1AutoGenerate" BOOLEAN NOT NULL DEFAULT false,
    "gstr3bFilingFrequency" TEXT NOT NULL DEFAULT 'monthly',
    "gstr3bDueDay" INTEGER NOT NULL DEFAULT 20,
    "gstr3bAutoGenerate" BOOLEAN NOT NULL DEFAULT false,
    "itcClaimable" BOOLEAN NOT NULL DEFAULT true,
    "itcClaimPercentage" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "itcBlockedCategories" TEXT[],
    "exemptCategories" TEXT[],
    "nilRatedCategories" TEXT[],
    "zeroRatedCategories" TEXT[],
    "roundingMethod" TEXT NOT NULL DEFAULT 'nearest',
    "roundingPrecision" INTEGER NOT NULL DEFAULT 2,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "gst_configurations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gst_reports" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "reportNumber" TEXT NOT NULL,
    "reportType" TEXT NOT NULL,
    "reportName" TEXT NOT NULL,
    "financialYear" TEXT NOT NULL,
    "month" TEXT,
    "quarter" TEXT,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "gstConfigurationId" TEXT,
    "totalInvoices" INTEGER NOT NULL DEFAULT 0,
    "totalTaxableAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalCGST" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalSGST" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalIGST" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalGST" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalInvoiceAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "b2bInvoices" INTEGER NOT NULL DEFAULT 0,
    "b2bTaxableAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "b2bGSTAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "b2cInvoices" INTEGER NOT NULL DEFAULT 0,
    "b2cTaxableAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "b2cGSTAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "exportInvoices" INTEGER NOT NULL DEFAULT 0,
    "exportTaxableAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "exportGSTAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "creditNotes" INTEGER NOT NULL DEFAULT 0,
    "creditNoteAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "creditNoteGST" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "debitNotes" INTEGER NOT NULL DEFAULT 0,
    "debitNoteAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "debitNoteGST" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "advancesReceived" INTEGER NOT NULL DEFAULT 0,
    "advancesAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "advancesGST" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "advancesAdjusted" INTEGER NOT NULL DEFAULT 0,
    "advancesAdjustedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "nilRatedInvoices" INTEGER NOT NULL DEFAULT 0,
    "nilRatedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "exemptedInvoices" INTEGER NOT NULL DEFAULT 0,
    "exemptedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "nonGSTInvoices" INTEGER NOT NULL DEFAULT 0,
    "nonGSTAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "hsnSummary" JSONB,
    "itcAvailable" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "itcClaimed" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "itcReversed" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "outputTaxLiability" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "inputTaxCredit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "netTaxLiability" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "interestPayable" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "penaltyPayable" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lateFeesPayable" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "taxPaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "interestPaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "penaltyPaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lateFeesPaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paymentDate" TIMESTAMP(3),
    "paymentReference" TEXT,
    "filingStatus" TEXT NOT NULL DEFAULT 'draft',
    "filedDate" TIMESTAMP(3),
    "filedBy" TEXT,
    "acknowledgmentNumber" TEXT,
    "acknowledgmentDate" TIMESTAMP(3),
    "isReconciled" BOOLEAN NOT NULL DEFAULT false,
    "reconciledAt" TIMESTAMP(3),
    "reconciledBy" TEXT,
    "reconciliationNotes" TEXT,
    "hasDiscrepancies" BOOLEAN NOT NULL DEFAULT false,
    "discrepancyCount" INTEGER NOT NULL DEFAULT 0,
    "discrepancyDetails" JSONB,
    "discrepancyResolved" BOOLEAN NOT NULL DEFAULT false,
    "reportGeneratedAt" TIMESTAMP(3),
    "reportGeneratedBy" TEXT,
    "reportFileUrl" TEXT,
    "reportFormat" TEXT,
    "uploadedToGSTN" BOOLEAN NOT NULL DEFAULT false,
    "uploadedAt" TIMESTAMP(3),
    "gstinPortalStatus" TEXT,
    "gstinPortalMessage" TEXT,
    "isAmended" BOOLEAN NOT NULL DEFAULT false,
    "amendedAt" TIMESTAMP(3),
    "amendedBy" TEXT,
    "amendmentReason" TEXT,
    "originalReportId" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "internalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "gst_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "paymentNumber" TEXT NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "patientId" TEXT,
    "customerId" TEXT,
    "customerName" TEXT NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "paymentType" TEXT NOT NULL DEFAULT 'invoice',
    "referenceType" TEXT,
    "referenceId" TEXT,
    "referenceNumber" TEXT,
    "transactionId" TEXT,
    "upiId" TEXT,
    "upiTransactionId" TEXT,
    "upiProvider" TEXT,
    "qrCodeId" TEXT,
    "qrCodeProvider" TEXT,
    "cardLast4" TEXT,
    "cardType" TEXT,
    "cardBrand" TEXT,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "ifscCode" TEXT,
    "branchName" TEXT,
    "chequeNumber" TEXT,
    "chequeDate" TIMESTAMP(3),
    "chequeBank" TEXT,
    "chequeStatus" TEXT,
    "neftRtgsReference" TEXT,
    "neftRtgsDate" TIMESTAMP(3),
    "transferMode" TEXT,
    "gatewayProvider" TEXT,
    "gatewayOrderId" TEXT,
    "gatewayPaymentId" TEXT,
    "gatewaySignature" TEXT,
    "gatewayStatus" TEXT,
    "walletProvider" TEXT,
    "walletId" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'COMPLETED',
    "isReconciled" BOOLEAN NOT NULL DEFAULT false,
    "reconciledAt" TIMESTAMP(3),
    "reconciledBy" TEXT,
    "reconciliationNotes" TEXT,
    "receiptNumber" TEXT,
    "receiptUrl" TEXT,
    "receiptSent" BOOLEAN NOT NULL DEFAULT false,
    "receiptSentAt" TIMESTAMP(3),
    "isRefunded" BOOLEAN NOT NULL DEFAULT false,
    "refundedAmount" DOUBLE PRECISION DEFAULT 0,
    "refundedAt" TIMESTAMP(3),
    "refundReason" TEXT,
    "isSplitPayment" BOOLEAN NOT NULL DEFAULT false,
    "splitPaymentGroup" TEXT,
    "splitPaymentNumber" INTEGER DEFAULT 1,
    "notes" TEXT,
    "internalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "advance_deposits" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "depositNumber" TEXT NOT NULL,
    "depositDate" TIMESTAMP(3) NOT NULL,
    "depositAmount" DOUBLE PRECISION NOT NULL,
    "patientId" TEXT NOT NULL,
    "patientName" TEXT NOT NULL,
    "purpose" TEXT,
    "referenceId" TEXT,
    "usedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "balanceAmount" DOUBLE PRECISION NOT NULL,
    "availableAmount" DOUBLE PRECISION NOT NULL,
    "status" "AdvanceDepositStatus" NOT NULL DEFAULT 'ACTIVE',
    "paymentMethod" "PaymentMethod" NOT NULL,
    "paymentId" TEXT,
    "transactionId" TEXT,
    "upiTransactionId" TEXT,
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" TIMESTAMP(3),
    "isRefundable" BOOLEAN NOT NULL DEFAULT true,
    "refundRequested" BOOLEAN NOT NULL DEFAULT false,
    "refundRequestedAt" TIMESTAMP(3),
    "refundApproved" BOOLEAN NOT NULL DEFAULT false,
    "refundApprovedAt" TIMESTAMP(3),
    "refundApprovedBy" TEXT,
    "refundAmount" DOUBLE PRECISION DEFAULT 0,
    "refundedAt" TIMESTAMP(3),
    "refundPaymentId" TEXT,
    "refundReason" TEXT,
    "receiptNumber" TEXT,
    "receiptUrl" TEXT,
    "receiptSent" BOOLEAN NOT NULL DEFAULT false,
    "receiptSentAt" TIMESTAMP(3),
    "utilizationHistory" JSONB,
    "notes" TEXT,
    "internalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "advance_deposits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_gateways" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "description" TEXT,
    "apiKey" TEXT,
    "apiSecret" TEXT,
    "merchantId" TEXT,
    "merchantKey" TEXT,
    "webhookUrl" TEXT,
    "webhookSecret" TEXT,
    "apiEndpoint" TEXT,
    "sandboxEndpoint" TEXT,
    "supportedMethods" TEXT[],
    "transactionFeePercentage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "transactionFeeFixed" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "settlementPeriodDays" INTEGER NOT NULL DEFAULT 1,
    "minTransactionAmount" DOUBLE PRECISION,
    "maxTransactionAmount" DOUBLE PRECISION,
    "dailyLimit" DOUBLE PRECISION,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isTestMode" BOOLEAN NOT NULL DEFAULT false,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "payment_gateways_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refunds" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "refundNumber" TEXT NOT NULL,
    "refundDate" TIMESTAMP(3) NOT NULL,
    "refundAmount" DOUBLE PRECISION NOT NULL,
    "patientId" TEXT,
    "customerId" TEXT,
    "customerName" TEXT NOT NULL,
    "originalPaymentId" TEXT,
    "originalPaymentNumber" TEXT,
    "originalPaymentAmount" DOUBLE PRECISION,
    "originalPaymentMethod" "PaymentMethod",
    "refundReason" TEXT NOT NULL,
    "refundType" TEXT NOT NULL,
    "refundMethod" "PaymentMethod" NOT NULL,
    "transactionId" TEXT,
    "referenceNumber" TEXT,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "accountHolderName" TEXT,
    "ifscCode" TEXT,
    "branchName" TEXT,
    "upiId" TEXT,
    "upiTransactionId" TEXT,
    "gatewayProvider" TEXT,
    "gatewayRefundId" TEXT,
    "gatewayStatus" TEXT,
    "requiresApproval" BOOLEAN NOT NULL DEFAULT true,
    "requestedBy" TEXT,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvalNotes" TEXT,
    "rejectedBy" TEXT,
    "rejectedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "processedBy" TEXT,
    "processedAt" TIMESTAMP(3),
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "receiptNumber" TEXT,
    "receiptUrl" TEXT,
    "receiptSent" BOOLEAN NOT NULL DEFAULT false,
    "receiptSentAt" TIMESTAMP(3),
    "notes" TEXT,
    "internalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "refunds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medication" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "genericName" TEXT,
    "brandName" TEXT,
    "drugSchedule" "DrugSchedule" NOT NULL DEFAULT 'GENERAL',
    "category" TEXT,
    "therapeuticClass" TEXT,
    "genericEquivalentId" TEXT,
    "composition" TEXT,
    "strength" TEXT,
    "dosageForm" TEXT,
    "manufacturer" TEXT,
    "mrp" DOUBLE PRECISION,
    "purchasePrice" DOUBLE PRECISION,
    "gstRate" DOUBLE PRECISION,
    "hsnCode" TEXT,
    "unitOfMeasure" TEXT NOT NULL DEFAULT 'unit',
    "reorderLevel" INTEGER NOT NULL DEFAULT 10,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isPrescriptionRequired" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "medication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medication_batch" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "medicationId" TEXT NOT NULL,
    "batchNumber" TEXT NOT NULL,
    "manufacturingDate" TIMESTAMP(3) NOT NULL,
    "expiryDate" TIMESTAMP(3) NOT NULL,
    "mrp" DOUBLE PRECISION NOT NULL,
    "purchasePrice" DOUBLE PRECISION NOT NULL,
    "sellingPrice" DOUBLE PRECISION,
    "gstRate" DOUBLE PRECISION NOT NULL,
    "hsnCode" TEXT NOT NULL,
    "quantityReceived" INTEGER NOT NULL,
    "quantityAvailable" INTEGER NOT NULL,
    "quantityReserved" INTEGER NOT NULL DEFAULT 0,
    "quantitySold" INTEGER NOT NULL DEFAULT 0,
    "quantityWasted" INTEGER NOT NULL DEFAULT 0,
    "supplierId" TEXT,
    "supplierName" TEXT,
    "invoiceNumber" TEXT,
    "invoiceDate" TIMESTAMP(3),
    "rackNumber" TEXT,
    "shelfNumber" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "medication_batch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drug_interaction" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "drugAId" TEXT NOT NULL,
    "drugBId" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "effect" TEXT,
    "management" TEXT,
    "evidenceLevel" TEXT,
    "references" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "drug_interaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pharmacy_order" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "orderDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "patientId" TEXT,
    "patientName" TEXT,
    "prescriptionId" TEXT,
    "prescriptionNumber" TEXT,
    "prescribedBy" TEXT,
    "prescribedById" TEXT,
    "orderType" TEXT NOT NULL DEFAULT 'OUTPATIENT',
    "admissionId" TEXT,
    "departmentId" TEXT,
    "departmentName" TEXT,
    "wardId" TEXT,
    "bedNumber" TEXT,
    "isAddedToBilling" BOOLEAN NOT NULL DEFAULT false,
    "billingDate" TIMESTAMP(3),
    "invoiceId" TEXT,
    "invoiceNumber" TEXT,
    "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discountAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discountPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "taxAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "paymentMethod" "PaymentMethod",
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "dispensedBy" TEXT,
    "dispensedAt" TIMESTAMP(3),
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "hasReturns" BOOLEAN NOT NULL DEFAULT false,
    "returnAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "returnProcessed" BOOLEAN NOT NULL DEFAULT false,
    "returnDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pharmacy_order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pharmacy_order_item" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "pharmacyOrderId" TEXT NOT NULL,
    "medicationId" TEXT NOT NULL,
    "medicationBatchId" TEXT,
    "medicationName" TEXT NOT NULL,
    "batchNumber" TEXT,
    "expiryDate" TIMESTAMP(3),
    "quantityOrdered" INTEGER NOT NULL,
    "quantityDispensed" INTEGER NOT NULL DEFAULT 0,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "mrp" DOUBLE PRECISION NOT NULL,
    "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gstRate" DOUBLE PRECISION NOT NULL,
    "gstAmount" DOUBLE PRECISION NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "dosage" TEXT,
    "frequency" TEXT,
    "duration" TEXT,
    "instructions" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pharmacy_order_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_movement" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "medicationId" TEXT NOT NULL,
    "medicationBatchId" TEXT,
    "movementType" "StockMovementType" NOT NULL,
    "movementDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "movementNumber" TEXT,
    "quantity" INTEGER NOT NULL,
    "quantityBefore" INTEGER,
    "quantityAfter" INTEGER,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "referenceNumber" TEXT,
    "fromLocation" TEXT,
    "toLocation" TEXT,
    "reason" TEXT,
    "performedBy" TEXT,
    "performedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_movement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescription_item" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "prescriptionId" TEXT NOT NULL,
    "medicationId" TEXT,
    "medicationName" TEXT NOT NULL,
    "dosage" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "instructions" TEXT,
    "quantity" INTEGER NOT NULL,
    "isDispensed" BOOLEAN NOT NULL DEFAULT false,
    "dispensedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prescription_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pharmacy_return" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "pharmacyOrderId" TEXT NOT NULL,
    "returnNumber" TEXT NOT NULL,
    "returnDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "patientId" TEXT,
    "patientName" TEXT,
    "admissionId" TEXT,
    "reason" TEXT NOT NULL,
    "returnType" TEXT NOT NULL DEFAULT 'UNUSED',
    "returnAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "adjustedToBilling" BOOLEAN NOT NULL DEFAULT false,
    "billingAdjustmentId" TEXT,
    "adjustmentDate" TIMESTAMP(3),
    "approvedBy" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pharmacy_return_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pharmacy_return_item" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "pharmacyReturnId" TEXT NOT NULL,
    "pharmacyOrderItemId" TEXT,
    "medicationId" TEXT NOT NULL,
    "medicationBatchId" TEXT,
    "medicationName" TEXT NOT NULL,
    "batchNumber" TEXT,
    "quantityReturned" INTEGER NOT NULL,
    "quantityAccepted" INTEGER NOT NULL DEFAULT 0,
    "quantityRejected" INTEGER NOT NULL DEFAULT 0,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "returnValue" DOUBLE PRECISION NOT NULL,
    "condition" TEXT,
    "reason" TEXT,
    "returnedToStock" BOOLEAN NOT NULL DEFAULT false,
    "stockAdjustedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pharmacy_return_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ward_stock" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "wardId" TEXT NOT NULL,
    "wardName" TEXT NOT NULL,
    "medicationId" TEXT NOT NULL,
    "medicationBatchId" TEXT,
    "currentStock" INTEGER NOT NULL DEFAULT 0,
    "minStock" INTEGER NOT NULL DEFAULT 5,
    "maxStock" INTEGER NOT NULL DEFAULT 50,
    "storageLocation" TEXT,
    "rackNumber" TEXT,
    "shelfNumber" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastRestockedAt" TIMESTAMP(3),
    "lastRestockedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ward_stock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ward_stock_issue" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "wardStockId" TEXT NOT NULL,
    "issueNumber" TEXT NOT NULL,
    "issueDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "patientId" TEXT NOT NULL,
    "patientName" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "prescriptionId" TEXT,
    "prescriptionNumber" TEXT,
    "prescribedBy" TEXT,
    "prescribedById" TEXT,
    "medicationId" TEXT NOT NULL,
    "medicationBatchId" TEXT,
    "medicationName" TEXT NOT NULL,
    "batchNumber" TEXT,
    "quantityIssued" INTEGER NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "isAddedToBilling" BOOLEAN NOT NULL DEFAULT false,
    "billingDate" TIMESTAMP(3),
    "invoiceId" TEXT,
    "issuedBy" TEXT NOT NULL,
    "issuedById" TEXT NOT NULL,
    "verifiedBy" TEXT,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "dosage" TEXT,
    "frequency" TEXT,
    "duration" TEXT,
    "instructions" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ISSUED',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ward_stock_issue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ward_stock_replenishment" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "wardStockId" TEXT NOT NULL,
    "replenishmentNumber" TEXT NOT NULL,
    "replenishmentDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "medicationId" TEXT NOT NULL,
    "medicationBatchId" TEXT,
    "medicationName" TEXT NOT NULL,
    "batchNumber" TEXT,
    "quantityRequested" INTEGER NOT NULL,
    "quantityIssued" INTEGER NOT NULL,
    "requestedBy" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "issuedBy" TEXT,
    "issuedById" TEXT,
    "issuedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ward_stock_replenishment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_categories" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "parentCategoryId" TEXT,
    "level" INTEGER NOT NULL DEFAULT 1,
    "hsnCode" TEXT,
    "gstRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isTaxable" BOOLEAN NOT NULL DEFAULT true,
    "taxCategory" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_lists" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "applicableFor" TEXT[],
    "roomCategory" "RoomCategory",
    "priority" INTEGER NOT NULL DEFAULT 1,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "rate_lists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_list_items" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "rateListId" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "serviceCode" TEXT NOT NULL,
    "categoryId" TEXT,
    "description" TEXT,
    "basePrice" DOUBLE PRECISION NOT NULL,
    "generalPrice" DOUBLE PRECISION,
    "semiPrivatePrice" DOUBLE PRECISION,
    "privatePrice" DOUBLE PRECISION,
    "deluxePrice" DOUBLE PRECISION,
    "superDeluxePrice" DOUBLE PRECISION,
    "icuPrice" DOUBLE PRECISION,
    "unit" TEXT NOT NULL DEFAULT 'per_service',
    "quantity" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "isTaxable" BOOLEAN NOT NULL DEFAULT true,
    "gstRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "hsnCode" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rate_list_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pricing_rules" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "ruleType" TEXT NOT NULL,
    "applicableFor" TEXT[],
    "categoryId" TEXT,
    "discountType" TEXT,
    "discountPercentage" DOUBLE PRECISION DEFAULT 0,
    "discountAmount" DOUBLE PRECISION DEFAULT 0,
    "generalDiscount" DOUBLE PRECISION DEFAULT 0,
    "semiPrivateDiscount" DOUBLE PRECISION DEFAULT 0,
    "privateDiscount" DOUBLE PRECISION DEFAULT 0,
    "deluxeDiscount" DOUBLE PRECISION DEFAULT 0,
    "superDeluxeDiscount" DOUBLE PRECISION DEFAULT 0,
    "insuranceDiscount" DOUBLE PRECISION DEFAULT 0,
    "corporateDiscount" DOUBLE PRECISION DEFAULT 0,
    "seniorCitizenDiscount" DOUBLE PRECISION DEFAULT 0,
    "seniorCitizenAgeMin" INTEGER DEFAULT 60,
    "staffDiscount" DOUBLE PRECISION DEFAULT 0,
    "minAmount" DOUBLE PRECISION,
    "maxAmount" DOUBLE PRECISION,
    "priority" INTEGER NOT NULL DEFAULT 1,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "pricing_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoices" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "invoiceDate" TIMESTAMP(3) NOT NULL,
    "dueDate" TIMESTAMP(3),
    "patientId" TEXT,
    "customerId" TEXT,
    "customerName" TEXT NOT NULL,
    "customerPhone" TEXT,
    "customerEmail" TEXT,
    "customerAddress" TEXT,
    "customerGSTIN" TEXT,
    "invoiceType" TEXT NOT NULL,
    "referenceId" TEXT,
    "subtotal" DOUBLE PRECISION NOT NULL,
    "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "taxableAmount" DOUBLE PRECISION NOT NULL,
    "cgst" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sgst" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "igst" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalGST" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "paidAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "balanceAmount" DOUBLE PRECISION NOT NULL,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "paymentMethod" "PaymentMethod",
    "paymentDate" TIMESTAMP(3),
    "roomCategory" "RoomCategory",
    "patientType" TEXT,
    "insurancePolicyId" TEXT,
    "tpaProviderId" TEXT,
    "claimNumber" TEXT,
    "insuranceCoverage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "patientLiability" DOUBLE PRECISION,
    "corporateId" TEXT,
    "corporateInvoiceId" TEXT,
    "governmentSchemeId" TEXT,
    "schemeCoverage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "advanceDepositUsed" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "notes" TEXT,
    "internalNotes" TEXT,
    "isCancelled" BOOLEAN NOT NULL DEFAULT false,
    "cancelledAt" TIMESTAMP(3),
    "cancelledBy" TEXT,
    "cancellationReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoice_line_items" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "itemNumber" INTEGER NOT NULL,
    "serviceName" TEXT NOT NULL,
    "serviceCode" TEXT,
    "categoryId" TEXT,
    "description" TEXT,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'per_service',
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "baseAmount" DOUBLE PRECISION NOT NULL,
    "discountPercentage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discountAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "netAmount" DOUBLE PRECISION NOT NULL,
    "isTaxable" BOOLEAN NOT NULL DEFAULT true,
    "hsnCode" TEXT,
    "gstRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "cgst" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sgst" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "igst" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalGST" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "roomCategory" "RoomCategory",
    "pricingRuleId" TEXT,
    "pricingRuleName" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoice_line_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoice_payments" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "paymentNumber" TEXT NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "transactionId" TEXT,
    "referenceNumber" TEXT,
    "upiId" TEXT,
    "upiTransactionId" TEXT,
    "cardLast4" TEXT,
    "cardType" TEXT,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "gatewayProvider" TEXT,
    "gatewayOrderId" TEXT,
    "gatewayPaymentId" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'COMPLETED',
    "isReconciled" BOOLEAN NOT NULL DEFAULT false,
    "reconciledAt" TIMESTAMP(3),
    "reconciledBy" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "invoice_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "referring_providers" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "title" TEXT,
    "qualification" TEXT,
    "specialization" TEXT,
    "phone" TEXT NOT NULL,
    "alternatePhone" TEXT,
    "email" TEXT,
    "whatsappNumber" TEXT,
    "clinicName" TEXT,
    "clinicAddress" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "landmark" TEXT,
    "registrationNumber" TEXT,
    "registrationCouncil" TEXT,
    "yearsOfExperience" INTEGER,
    "practiceType" TEXT,
    "commissionType" TEXT,
    "commissionValue" DOUBLE PRECISION,
    "commissionNotes" TEXT,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "ifscCode" TEXT,
    "accountHolder" TEXT,
    "panNumber" TEXT,
    "gstNumber" TEXT,
    "totalReferrals" INTEGER NOT NULL DEFAULT 0,
    "activeReferrals" INTEGER NOT NULL DEFAULT 0,
    "totalCommission" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pendingCommission" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lastReferralDate" TIMESTAMP(3),
    "relationshipManager" TEXT,
    "accountStatus" TEXT NOT NULL DEFAULT 'active',
    "preferredContact" TEXT NOT NULL DEFAULT 'phone',
    "notes" TEXT,
    "tags" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "referring_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "referring_hospitals" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "hospitalName" TEXT NOT NULL,
    "hospitalType" TEXT,
    "phone" TEXT NOT NULL,
    "alternatePhone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "landmark" TEXT,
    "specialties" TEXT[],
    "hasCathLab" BOOLEAN NOT NULL DEFAULT false,
    "hasICU" BOOLEAN NOT NULL DEFAULT false,
    "hasNICU" BOOLEAN NOT NULL DEFAULT false,
    "hasBurnUnit" BOOLEAN NOT NULL DEFAULT false,
    "hasTraumaCenter" BOOLEAN NOT NULL DEFAULT false,
    "hasDialysis" BOOLEAN NOT NULL DEFAULT false,
    "bedCapacity" INTEGER,
    "icuBeds" INTEGER,
    "isNABHAccredited" BOOLEAN NOT NULL DEFAULT false,
    "isNABLAccredited" BOOLEAN NOT NULL DEFAULT false,
    "isJCIAccredited" BOOLEAN NOT NULL DEFAULT false,
    "accreditationDetails" TEXT,
    "contactPersonName" TEXT,
    "contactPersonRole" TEXT,
    "contactPersonPhone" TEXT,
    "contactPersonEmail" TEXT,
    "hasReferralAgreement" BOOLEAN NOT NULL DEFAULT false,
    "agreementStartDate" TIMESTAMP(3),
    "agreementEndDate" TIMESTAMP(3),
    "agreementDocument" TEXT,
    "totalReferralsTo" INTEGER NOT NULL DEFAULT 0,
    "totalReferralsFrom" INTEGER NOT NULL DEFAULT 0,
    "lastReferralDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "referring_hospitals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "referrals" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "referralDirection" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "patientName" TEXT NOT NULL,
    "referringProviderId" TEXT,
    "referringHospitalId" TEXT,
    "referringDoctorName" TEXT,
    "referringFacility" TEXT,
    "referredToHospitalId" TEXT,
    "referredToFacility" TEXT,
    "referredToDoctor" TEXT,
    "referredToSpecialty" TEXT,
    "referredByDoctorId" TEXT,
    "referralNumber" TEXT NOT NULL,
    "referralDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "referralReason" TEXT NOT NULL,
    "clinicalSummary" TEXT,
    "specialtyRequired" TEXT NOT NULL,
    "urgency" TEXT NOT NULL DEFAULT 'routine',
    "isEmergency" BOOLEAN NOT NULL DEFAULT false,
    "provisionalDiagnosis" TEXT,
    "icd10Codes" TEXT[],
    "investigationsDone" TEXT,
    "investigationResults" TEXT,
    "treatmentGiven" TEXT,
    "referralLetter" TEXT,
    "medicalRecords" TEXT[],
    "labReports" TEXT[],
    "imagingReports" TEXT[],
    "prescriptions" TEXT[],
    "appointmentDate" TIMESTAMP(3),
    "appointmentTime" TEXT,
    "appointmentConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "appointmentNotes" TEXT,
    "followUpRequired" BOOLEAN NOT NULL DEFAULT false,
    "followUpDate" TIMESTAMP(3),
    "followUpNotes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "acceptedBy" TEXT,
    "acceptedAt" TIMESTAMP(3),
    "rejectedBy" TEXT,
    "rejectedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "completedAt" TIMESTAMP(3),
    "completedBy" TEXT,
    "outcome" TEXT,
    "feedbackToReferrer" TEXT,
    "commissionApplicable" BOOLEAN NOT NULL DEFAULT false,
    "commissionAmount" DOUBLE PRECISION DEFAULT 0,
    "commissionPaid" BOOLEAN NOT NULL DEFAULT false,
    "commissionPaidDate" TIMESTAMP(3),
    "referrerNotified" BOOLEAN NOT NULL DEFAULT false,
    "notificationSentAt" TIMESTAMP(3),
    "notificationMethod" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "tags" TEXT[],
    "internalNotes" TEXT,
    "publicNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "referrals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commission_rules" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "referringProviderId" TEXT,
    "ruleType" TEXT NOT NULL,
    "specialtyCode" TEXT,
    "serviceCode" TEXT,
    "serviceName" TEXT,
    "departmentCode" TEXT,
    "commissionType" TEXT NOT NULL,
    "commissionValue" DOUBLE PRECISION NOT NULL,
    "tier1Threshold" INTEGER,
    "tier1Value" DOUBLE PRECISION,
    "tier2Threshold" INTEGER,
    "tier2Value" DOUBLE PRECISION,
    "tier3Threshold" INTEGER,
    "tier3Value" DOUBLE PRECISION,
    "minimumBillAmount" DOUBLE PRECISION,
    "maximumCommission" DOUBLE PRECISION,
    "excludedServices" TEXT[],
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "commission_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commission_ledger" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "referringProviderId" TEXT NOT NULL,
    "providerName" TEXT NOT NULL,
    "transactionType" TEXT NOT NULL,
    "transactionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "referralId" TEXT,
    "invoiceId" TEXT,
    "patientId" TEXT,
    "billAmount" DOUBLE PRECISION NOT NULL,
    "commissionRate" DOUBLE PRECISION NOT NULL,
    "commissionAmount" DOUBLE PRECISION NOT NULL,
    "tdsAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "netAmount" DOUBLE PRECISION NOT NULL,
    "paymentStatus" TEXT NOT NULL DEFAULT 'pending',
    "paymentDate" TIMESTAMP(3),
    "paymentMethod" TEXT,
    "paymentReference" TEXT,
    "paidBy" TEXT,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "ifscCode" TEXT,
    "periodMonth" INTEGER NOT NULL,
    "periodYear" INTEGER NOT NULL,
    "isReconciled" BOOLEAN NOT NULL DEFAULT false,
    "reconciledBy" TEXT,
    "reconciledAt" TIMESTAMP(3),
    "reconciledWith" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "commission_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "triages" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "patientName" TEXT NOT NULL,
    "age" INTEGER,
    "gender" TEXT,
    "triageNumber" TEXT NOT NULL,
    "triageDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "triageTime" TEXT NOT NULL,
    "arrivalMode" TEXT NOT NULL,
    "arrivalTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "accompaniedBy" TEXT,
    "accompaniedByRelation" TEXT,
    "chiefComplaint" TEXT NOT NULL,
    "complaintDuration" TEXT,
    "triageLevel" "TriageLevel" NOT NULL,
    "triageColor" TEXT NOT NULL,
    "temperature" DOUBLE PRECISION,
    "bloodPressureSystolic" INTEGER,
    "bloodPressureDiastolic" INTEGER,
    "heartRate" INTEGER,
    "respiratoryRate" INTEGER,
    "oxygenSaturation" DOUBLE PRECISION,
    "painScore" INTEGER,
    "consciousness" TEXT,
    "glasgowComaScale" INTEGER,
    "airwayStatus" TEXT,
    "breathingStatus" TEXT,
    "circulationStatus" TEXT,
    "disability" TEXT,
    "exposure" TEXT,
    "knownAllergies" TEXT,
    "currentMedications" TEXT,
    "chronicConditions" TEXT,
    "recentSurgery" BOOLEAN NOT NULL DEFAULT false,
    "recentSurgeryDetails" TEXT,
    "isPregnant" BOOLEAN,
    "lastMenstrualPeriod" TIMESTAMP(3),
    "isHighRisk" BOOLEAN NOT NULL DEFAULT false,
    "riskFactors" TEXT[],
    "infectiousRisk" BOOLEAN NOT NULL DEFAULT false,
    "isolationRequired" BOOLEAN NOT NULL DEFAULT false,
    "triageNurseId" TEXT NOT NULL,
    "triageNurseName" TEXT NOT NULL,
    "triageAssessmentNotes" TEXT,
    "oxygenGiven" BOOLEAN NOT NULL DEFAULT false,
    "oxygenFlowRate" DOUBLE PRECISION,
    "ivLineStarted" BOOLEAN NOT NULL DEFAULT false,
    "medicationsGiven" TEXT,
    "interventionsNotes" TEXT,
    "disposition" TEXT NOT NULL DEFAULT 'waiting',
    "status" TEXT NOT NULL DEFAULT 'triaged',
    "assignedDoctorId" TEXT,
    "assignedDoctorName" TEXT,
    "assignedAt" TIMESTAMP(3),
    "assignedArea" TEXT,
    "treatmentStartedAt" TIMESTAMP(3),
    "treatmentStartedBy" TEXT,
    "retriageRequired" BOOLEAN NOT NULL DEFAULT false,
    "retriagedAt" TIMESTAMP(3),
    "retriagedBy" TEXT,
    "retriageLevel" "TriageLevel",
    "retriageReason" TEXT,
    "waitingTimeMinutes" INTEGER,
    "totalTimeMinutes" INTEGER,
    "finalDisposition" TEXT,
    "dischargeTime" TIMESTAMP(3),
    "dischargedBy" TEXT,
    "admissionId" TEXT,
    "referralId" TEXT,
    "doorToTriageMinutes" INTEGER,
    "triageToDoctorMinutes" INTEGER,
    "doorToDoctorMinutes" INTEGER,
    "triageCompletedWithin15Min" BOOLEAN NOT NULL DEFAULT false,
    "criticalSeenImmediately" BOOLEAN NOT NULL DEFAULT false,
    "followUpRequired" BOOLEAN NOT NULL DEFAULT false,
    "followUpDate" TIMESTAMP(3),
    "followUpNotes" TEXT,
    "triageFormUrl" TEXT,
    "consentFormUrl" TEXT,
    "documents" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "triages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "triage_vitals" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "triageId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "temperature" DOUBLE PRECISION,
    "bloodPressureSystolic" INTEGER,
    "bloodPressureDiastolic" INTEGER,
    "heartRate" INTEGER,
    "respiratoryRate" INTEGER,
    "oxygenSaturation" DOUBLE PRECISION,
    "painScore" INTEGER,
    "consciousness" TEXT,
    "glasgowComaScale" INTEGER,
    "bloodGlucose" DOUBLE PRECISION,
    "measuredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "measuredBy" TEXT NOT NULL,
    "location" TEXT,
    "notes" TEXT,
    "isAbnormal" BOOLEAN NOT NULL DEFAULT false,
    "alertFlags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "triage_vitals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "triage_notes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "triageId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "noteType" TEXT NOT NULL,
    "noteTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "noteText" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "authorRole" TEXT NOT NULL,
    "patientCondition" TEXT,
    "interventions" TEXT,
    "response" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "triage_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "departments" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "headOfDepartmentId" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "location" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "departments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_members" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT,
    "employeeId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "middleName" TEXT,
    "lastName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "gender" TEXT,
    "bloodGroup" TEXT,
    "aadhaarNumber" TEXT,
    "panNumber" TEXT,
    "category" TEXT NOT NULL,
    "employmentType" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "departmentId" TEXT,
    "qualification" TEXT,
    "specialization" TEXT,
    "registrationNo" TEXT,
    "experience" INTEGER,
    "joiningDate" TIMESTAMP(3) NOT NULL,
    "leavingDate" TIMESTAMP(3),
    "salary" DOUBLE PRECISION,
    "emergencyContactName" TEXT,
    "emergencyContactPhone" TEXT,
    "emergencyContactRelation" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "staff_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shifts" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "departmentId" TEXT,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "shiftType" TEXT NOT NULL DEFAULT 'regular',
    "daysOfWeek" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_shifts" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "staffMemberId" TEXT NOT NULL,
    "shiftId" TEXT NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "staff_shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendances" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "staffMemberId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "checkInTime" TIMESTAMP(3),
    "checkOutTime" TIMESTAMP(3),
    "workingHours" DOUBLE PRECISION,
    "overtimeHours" DOUBLE PRECISION DEFAULT 0,
    "status" TEXT NOT NULL,
    "isLate" BOOLEAN NOT NULL DEFAULT false,
    "lateByMinutes" INTEGER,
    "isEarlyDeparture" BOOLEAN NOT NULL DEFAULT false,
    "earlyByMinutes" INTEGER,
    "checkInLocation" TEXT,
    "checkOutLocation" TEXT,
    "remarks" TEXT,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attendances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leaves" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "staffMemberId" TEXT NOT NULL,
    "leaveType" TEXT NOT NULL,
    "fromDate" DATE NOT NULL,
    "toDate" DATE NOT NULL,
    "totalDays" DOUBLE PRECISION NOT NULL,
    "reason" TEXT NOT NULL,
    "medicalCertificateUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "rejectedBy" TEXT,
    "rejectedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "contactNumber" TEXT,
    "emergencyContact" TEXT,
    "handoverTo" TEXT,
    "handoverNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "leaves_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payrolls" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "staffMemberId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "payPeriodStart" DATE NOT NULL,
    "payPeriodEnd" DATE NOT NULL,
    "basicSalary" DOUBLE PRECISION NOT NULL,
    "hra" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "da" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "medicalAllowance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "transportAllowance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "otherAllowances" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pf" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "esi" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "professionalTax" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "tds" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "otherDeductions" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "overtimePay" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "bonus" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "incentives" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "presentDays" INTEGER NOT NULL,
    "absentDays" INTEGER NOT NULL DEFAULT 0,
    "leaveDays" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "workingDays" INTEGER NOT NULL,
    "lossOfPay" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "grossSalary" DOUBLE PRECISION NOT NULL,
    "totalDeductions" DOUBLE PRECISION NOT NULL,
    "netSalary" DOUBLE PRECISION NOT NULL,
    "paymentDate" TIMESTAMP(3),
    "paymentMethod" TEXT,
    "paymentReference" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "remarks" TEXT,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payrolls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operation_theaters" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "otName" TEXT NOT NULL,
    "otCode" TEXT NOT NULL,
    "otNumber" TEXT,
    "otType" TEXT NOT NULL DEFAULT 'general',
    "floor" TEXT,
    "building" TEXT,
    "wing" TEXT,
    "hasLaminarFlow" BOOLEAN NOT NULL DEFAULT false,
    "hasAnesthesia" BOOLEAN NOT NULL DEFAULT true,
    "hasMonitoring" BOOLEAN NOT NULL DEFAULT true,
    "hasXRay" BOOLEAN NOT NULL DEFAULT false,
    "hasCArm" BOOLEAN NOT NULL DEFAULT false,
    "hasEndoscopy" BOOLEAN NOT NULL DEFAULT false,
    "hasLaparoscopy" BOOLEAN NOT NULL DEFAULT false,
    "hasMicroscope" BOOLEAN NOT NULL DEFAULT false,
    "hasAC" BOOLEAN NOT NULL DEFAULT true,
    "hasEmergencyPower" BOOLEAN NOT NULL DEFAULT true,
    "equipmentList" JSONB,
    "maxSimultaneousSurgeries" INTEGER NOT NULL DEFAULT 1,
    "headNurseId" TEXT,
    "anesthetistId" TEXT,
    "otTechnicianId" TEXT,
    "requiredStaffCount" INTEGER NOT NULL DEFAULT 4,
    "operatingHoursStart" TEXT,
    "operatingHoursEnd" TEXT,
    "isAvailable24x7" BOOLEAN NOT NULL DEFAULT false,
    "emergencyOT" BOOLEAN NOT NULL DEFAULT false,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "blockReason" TEXT,
    "blockedFrom" TIMESTAMP(3),
    "blockedUntil" TIMESTAMP(3),
    "isUnderCleaning" BOOLEAN NOT NULL DEFAULT false,
    "isUnderRepair" BOOLEAN NOT NULL DEFAULT false,
    "isOccupied" BOOLEAN NOT NULL DEFAULT false,
    "currentSurgeryId" TEXT,
    "occupiedSince" TIMESTAMP(3),
    "lastCleanedAt" TIMESTAMP(3),
    "lastMaintenanceAt" TIMESTAMP(3),
    "nextMaintenanceAt" TIMESTAMP(3),
    "sterilizationDate" TIMESTAMP(3),
    "basePricePerHour" DOUBLE PRECISION,
    "description" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "operation_theaters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "surgeries" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "otId" TEXT,
    "surgeryNumber" TEXT NOT NULL,
    "surgeryDate" TIMESTAMP(3) NOT NULL,
    "surgeryTime" TEXT,
    "surgeryType" TEXT NOT NULL DEFAULT 'elective',
    "surgeryCategory" TEXT,
    "specialty" TEXT,
    "surgeryName" TEXT NOT NULL,
    "surgeryDescription" TEXT,
    "procedureCode" TEXT,
    "icdProcedureCode" TEXT,
    "preOpDiagnosis" TEXT NOT NULL,
    "postOpDiagnosis" TEXT,
    "indication" TEXT,
    "admissionId" TEXT,
    "isInpatient" BOOLEAN NOT NULL DEFAULT true,
    "isDayCare" BOOLEAN NOT NULL DEFAULT false,
    "requiresAdmission" BOOLEAN NOT NULL DEFAULT true,
    "scheduledStartTime" TIMESTAMP(3) NOT NULL,
    "scheduledEndTime" TIMESTAMP(3) NOT NULL,
    "estimatedDuration" INTEGER,
    "actualStartTime" TIMESTAMP(3),
    "actualEndTime" TIMESTAMP(3),
    "actualDuration" INTEGER,
    "delayReason" TEXT,
    "anesthesiaType" TEXT,
    "anesthetistId" TEXT,
    "anesthesiaStart" TIMESTAMP(3),
    "anesthesiaEnd" TIMESTAMP(3),
    "anesthesiaNotes" TEXT,
    "asaClassification" TEXT,
    "preOpAssessment" TEXT,
    "preOpVitals" JSONB,
    "preOpInvestigations" TEXT,
    "preOpMedications" TEXT,
    "preOpFasting" BOOLEAN NOT NULL DEFAULT false,
    "fastingHours" INTEGER,
    "preOpConsent" BOOLEAN NOT NULL DEFAULT false,
    "consentDate" TIMESTAMP(3),
    "consentBy" TEXT,
    "surgicalApproach" TEXT,
    "surgicalFindings" TEXT,
    "procedurePerformed" TEXT NOT NULL,
    "complications" TEXT,
    "bloodLoss" DOUBLE PRECISION,
    "bloodTransfusion" BOOLEAN NOT NULL DEFAULT false,
    "unitsTransfused" INTEGER,
    "fluidGiven" DOUBLE PRECISION,
    "urineOutput" DOUBLE PRECISION,
    "specimens" TEXT,
    "implants" TEXT,
    "drains" TEXT,
    "postOpInstructions" TEXT,
    "postOpMedications" TEXT,
    "postOpDiet" TEXT,
    "postOpActivity" TEXT,
    "postOpCare" TEXT,
    "postOpVitals" JSONB,
    "postOpCondition" TEXT,
    "recoveryNotes" TEXT,
    "expectedDischargeDate" TIMESTAMP(3),
    "dischargeInstructions" TEXT,
    "followUpDate" TIMESTAMP(3),
    "followUpInstructions" TEXT,
    "stitchRemovalDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'scheduled',
    "cancelledAt" TIMESTAMP(3),
    "cancelledBy" TEXT,
    "cancellationReason" TEXT,
    "postponedAt" TIMESTAMP(3),
    "postponedBy" TEXT,
    "postponedReason" TEXT,
    "newScheduledDate" TIMESTAMP(3),
    "surgeryCharges" DOUBLE PRECISION,
    "anesthesiaCharges" DOUBLE PRECISION,
    "otCharges" DOUBLE PRECISION,
    "consumablesCharges" DOUBLE PRECISION,
    "equipmentCharges" DOUBLE PRECISION,
    "totalCharges" DOUBLE PRECISION,
    "estimatedCost" DOUBLE PRECISION,
    "actualCost" DOUBLE PRECISION,
    "paymentMode" TEXT NOT NULL DEFAULT 'self',
    "insurancePolicyId" TEXT,
    "tpaProviderId" TEXT,
    "preAuthRequired" BOOLEAN NOT NULL DEFAULT false,
    "preAuthNumber" TEXT,
    "preAuthAmount" DOUBLE PRECISION,
    "preAuthApproved" BOOLEAN NOT NULL DEFAULT false,
    "timeOut" BOOLEAN NOT NULL DEFAULT false,
    "timeOutTime" TIMESTAMP(3),
    "siteMarking" BOOLEAN NOT NULL DEFAULT false,
    "siteMarkingBy" TEXT,
    "wrongSiteProtocol" BOOLEAN NOT NULL DEFAULT false,
    "infectionControl" BOOLEAN NOT NULL DEFAULT false,
    "antibioticProphylaxis" BOOLEAN NOT NULL DEFAULT false,
    "dvtProphylaxis" BOOLEAN NOT NULL DEFAULT false,
    "operativeReport" TEXT,
    "operativeReportDate" TIMESTAMP(3),
    "reportPreparedBy" TEXT,
    "reportVerifiedBy" TEXT,
    "reportVerifiedAt" TIMESTAMP(3),
    "attachments" JSONB,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "surgeries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "surgery_schedules" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "otId" TEXT NOT NULL,
    "surgeryId" TEXT,
    "scheduleNumber" TEXT NOT NULL,
    "scheduleDate" TIMESTAMP(3) NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3) NOT NULL,
    "duration" INTEGER NOT NULL,
    "patientId" TEXT NOT NULL,
    "patientName" TEXT NOT NULL,
    "surgeryName" TEXT NOT NULL,
    "surgeryType" TEXT NOT NULL DEFAULT 'elective',
    "surgeryCategory" TEXT,
    "surgeonId" TEXT NOT NULL,
    "surgeonName" TEXT,
    "anesthetistId" TEXT,
    "assistantIds" TEXT,
    "nurseIds" TEXT,
    "status" TEXT NOT NULL DEFAULT 'scheduled',
    "isConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "confirmedAt" TIMESTAMP(3),
    "confirmedBy" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "cancelledBy" TEXT,
    "cancellationReason" TEXT,
    "postponedAt" TIMESTAMP(3),
    "postponedBy" TEXT,
    "postponedReason" TEXT,
    "newScheduleDate" TIMESTAMP(3),
    "preOpChecklistComplete" BOOLEAN NOT NULL DEFAULT false,
    "preOpChecklistDate" TIMESTAMP(3),
    "preOpChecklistBy" TEXT,
    "preOpChecklist" JSONB,
    "requiredEquipment" TEXT,
    "requiredConsumables" TEXT,
    "specialRequirements" TEXT,
    "anesthesiaType" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'routine',
    "isEmergency" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "surgery_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "surgery_team" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "surgeryId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "staffName" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "isAssistant" BOOLEAN NOT NULL DEFAULT false,
    "roleSequence" INTEGER,
    "participationStart" TIMESTAMP(3),
    "participationEnd" TIMESTAMP(3),
    "participationHours" DOUBLE PRECISION,
    "responsibilities" TEXT,
    "status" TEXT NOT NULL DEFAULT 'assigned',
    "replacedBy" TEXT,
    "replacedAt" TIMESTAMP(3),
    "replacementReason" TEXT,
    "isConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "confirmedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "assignedBy" TEXT,

    CONSTRAINT "surgery_team_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "surgery_consumables" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "surgeryId" TEXT NOT NULL,
    "consumableId" TEXT,
    "consumableName" TEXT NOT NULL,
    "consumableCode" TEXT,
    "category" TEXT NOT NULL,
    "quantityUsed" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "batchNumber" TEXT,
    "expiryDate" TIMESTAMP(3),
    "serialNumber" TEXT,
    "lotNumber" TEXT,
    "unitPrice" DOUBLE PRECISION,
    "totalPrice" DOUBLE PRECISION,
    "isImplant" BOOLEAN NOT NULL DEFAULT false,
    "implantType" TEXT,
    "manufacturer" TEXT,
    "modelNumber" TEXT,
    "size" TEXT,
    "material" TEXT,
    "warrantyPeriod" INTEGER,
    "warrantyExpiry" TIMESTAMP(3),
    "isTracked" BOOLEAN NOT NULL DEFAULT false,
    "trackingNumber" TEXT,
    "isReturnable" BOOLEAN NOT NULL DEFAULT false,
    "returnedQuantity" DOUBLE PRECISION,
    "returnedAt" TIMESTAMP(3),
    "isSterile" BOOLEAN NOT NULL DEFAULT true,
    "sterilizationMethod" TEXT,
    "sterilizationDate" TIMESTAMP(3),
    "sterilizationBatch" TEXT,
    "usedBy" TEXT,
    "usedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usageNotes" TEXT,
    "isBillable" BOOLEAN NOT NULL DEFAULT true,
    "billedTo" TEXT,
    "invoiceId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'used',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "recordedBy" TEXT,

    CONSTRAINT "surgery_consumables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "surveys" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "surveyType" TEXT NOT NULL,
    "targetAudience" TEXT,
    "departmentId" TEXT,
    "doctorId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isAnonymous" BOOLEAN NOT NULL DEFAULT false,
    "allowMultipleResponses" BOOLEAN NOT NULL DEFAULT false,
    "requiresAuthentication" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "showProgress" BOOLEAN NOT NULL DEFAULT true,
    "showQuestionNumbers" BOOLEAN NOT NULL DEFAULT true,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "autoTrigger" BOOLEAN NOT NULL DEFAULT false,
    "triggerEvent" TEXT,
    "triggerDelayHours" INTEGER DEFAULT 24,
    "estimatedMinutes" INTEGER DEFAULT 5,
    "completionMessage" TEXT,
    "redirectUrl" TEXT,
    "totalResponses" INTEGER NOT NULL DEFAULT 0,
    "completedResponses" INTEGER NOT NULL DEFAULT 0,
    "averageRating" DOUBLE PRECISION,
    "completionRate" DOUBLE PRECISION DEFAULT 0,
    "hasIncentive" BOOLEAN NOT NULL DEFAULT false,
    "incentiveType" TEXT,
    "incentiveValue" DOUBLE PRECISION,
    "incentiveDescription" TEXT,
    "language" TEXT NOT NULL DEFAULT 'en',
    "translations" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,
    "previousVersion" TEXT,
    "isLatestVersion" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "metadata" JSONB,
    "tags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "surveys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "survey_questions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "surveyId" TEXT NOT NULL,
    "questionText" TEXT NOT NULL,
    "questionType" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "options" JSONB,
    "ratingMin" INTEGER DEFAULT 1,
    "ratingMax" INTEGER DEFAULT 5,
    "ratingStep" INTEGER DEFAULT 1,
    "ratingLabels" JSONB,
    "scaleMin" INTEGER DEFAULT 0,
    "scaleMax" INTEGER DEFAULT 10,
    "scaleStep" INTEGER DEFAULT 1,
    "scaleLabels" JSONB,
    "validationRules" JSONB,
    "errorMessage" TEXT,
    "dependsOn" TEXT,
    "showIfCondition" JSONB,
    "helpText" TEXT,
    "placeholder" TEXT,
    "translations" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "survey_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "survey_responses" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "surveyId" TEXT NOT NULL,
    "patientId" TEXT,
    "userId" TEXT,
    "isAnonymous" BOOLEAN NOT NULL DEFAULT false,
    "responseToken" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "isStarted" BOOLEAN NOT NULL DEFAULT true,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "timeSpentSeconds" INTEGER,
    "overallRating" DOUBLE PRECISION,
    "appointmentId" TEXT,
    "admissionId" TEXT,
    "invoiceId" TEXT,
    "source" TEXT,
    "deviceType" TEXT,
    "platform" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "survey_responses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "survey_answers" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "responseId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "answerText" TEXT,
    "answerNumber" DOUBLE PRECISION,
    "answerDate" TIMESTAMP(3),
    "answerJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "survey_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nps_scores" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT,
    "score" INTEGER NOT NULL,
    "category" "NPSCategory" NOT NULL,
    "surveyType" TEXT NOT NULL,
    "surveyId" TEXT,
    "appointmentId" TEXT,
    "admissionId" TEXT,
    "doctorId" TEXT,
    "departmentId" TEXT,
    "feedback" TEXT,
    "isAnonymous" BOOLEAN NOT NULL DEFAULT false,
    "responseToken" TEXT,
    "ipAddress" TEXT,
    "source" TEXT,
    "willingToProvideMoreFeedback" BOOLEAN NOT NULL DEFAULT false,
    "contactedForFollowUp" BOOLEAN NOT NULL DEFAULT false,
    "followUpDate" TIMESTAMP(3),
    "followUpNotes" TEXT,
    "isResolved" BOOLEAN NOT NULL DEFAULT false,
    "resolvedAt" TIMESTAMP(3),
    "resolvedBy" TEXT,
    "resolutionNotes" TEXT,
    "metadata" JSONB,
    "tags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nps_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doctor_ratings" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "patientId" TEXT,
    "overallRating" DOUBLE PRECISION NOT NULL,
    "bedsideMannerRating" DOUBLE PRECISION,
    "timeSpentRating" DOUBLE PRECISION,
    "explanationRating" DOUBLE PRECISION,
    "listeningRating" DOUBLE PRECISION,
    "professionalismRating" DOUBLE PRECISION,
    "positiveComments" TEXT,
    "negativeComments" TEXT,
    "generalFeedback" TEXT,
    "appointmentId" TEXT,
    "admissionId" TEXT,
    "visitType" TEXT,
    "isAnonymous" BOOLEAN NOT NULL DEFAULT false,
    "responseToken" TEXT,
    "surveyId" TEXT,
    "source" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedAt" TIMESTAMP(3),
    "verifiedBy" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "approvedAt" TIMESTAMP(3),
    "approvedBy" TEXT,
    "doctorResponse" TEXT,
    "doctorRespondedAt" TIMESTAMP(3),
    "requiresFollowUp" BOOLEAN NOT NULL DEFAULT false,
    "followedUpAt" TIMESTAMP(3),
    "followUpNotes" TEXT,
    "isFlagged" BOOLEAN NOT NULL DEFAULT false,
    "flaggedAt" TIMESTAMP(3),
    "flaggedBy" TEXT,
    "flagReason" TEXT,
    "metadata" JSONB,
    "tags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "doctor_ratings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complaints" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "complaintNumber" TEXT NOT NULL,
    "patientId" TEXT,
    "userId" TEXT,
    "isAnonymous" BOOLEAN NOT NULL DEFAULT false,
    "contactName" TEXT,
    "contactPhone" TEXT,
    "contactEmail" TEXT,
    "category" "ComplaintCategory" NOT NULL,
    "severity" "ComplaintSeverity" NOT NULL DEFAULT 'MEDIUM',
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "appointmentId" TEXT,
    "admissionId" TEXT,
    "invoiceId" TEXT,
    "departmentId" TEXT,
    "doctorId" TEXT,
    "staffId" TEXT,
    "location" TEXT,
    "incidentDate" TIMESTAMP(3),
    "status" "ComplaintStatus" NOT NULL DEFAULT 'OPEN',
    "assignedTo" TEXT,
    "assignedAt" TIMESTAMP(3),
    "assignedBy" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "slaHours" INTEGER NOT NULL DEFAULT 48,
    "slaDueDate" TIMESTAMP(3),
    "isSLABreached" BOOLEAN NOT NULL DEFAULT false,
    "slaBreachedAt" TIMESTAMP(3),
    "responseTime" INTEGER,
    "resolutionTime" INTEGER,
    "investigationNotes" TEXT,
    "investigatedBy" TEXT,
    "investigatedAt" TIMESTAMP(3),
    "rootCause" TEXT,
    "resolution" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolvedBy" TEXT,
    "resolutionSatisfactory" BOOLEAN,
    "closedAt" TIMESTAMP(3),
    "closedBy" TEXT,
    "closureNotes" TEXT,
    "reopenedAt" TIMESTAMP(3),
    "reopenedBy" TEXT,
    "reopenReason" TEXT,
    "reopenCount" INTEGER NOT NULL DEFAULT 0,
    "correctiveActions" TEXT,
    "preventiveMeasures" TEXT,
    "requiresFollowUp" BOOLEAN NOT NULL DEFAULT false,
    "followUpDate" TIMESTAMP(3),
    "followUpNotes" TEXT,
    "followedUpAt" TIMESTAMP(3),
    "followedUpBy" TEXT,
    "isEscalated" BOOLEAN NOT NULL DEFAULT false,
    "escalatedAt" TIMESTAMP(3),
    "escalatedTo" TEXT,
    "escalationReason" TEXT,
    "escalationLevel" INTEGER NOT NULL DEFAULT 0,
    "attachments" JSONB,
    "lastContactedAt" TIMESTAMP(3),
    "contactCount" INTEGER NOT NULL DEFAULT 0,
    "satisfactionRating" DOUBLE PRECISION,
    "satisfactionFeedback" TEXT,
    "compensationOffered" BOOLEAN NOT NULL DEFAULT false,
    "compensationType" TEXT,
    "compensationAmount" DOUBLE PRECISION,
    "compensationNotes" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,
    "tags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,

    CONSTRAINT "complaints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "complaint_activities" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "activityType" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "oldStatus" TEXT,
    "newStatus" TEXT,
    "oldAssignee" TEXT,
    "newAssignee" TEXT,
    "performedBy" TEXT NOT NULL,
    "isInternal" BOOLEAN NOT NULL DEFAULT false,
    "attachments" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "complaint_activities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ambulances_tenantId_idx" ON "ambulances"("tenantId");

-- CreateIndex
CREATE INDEX "ambulances_tenantId_status_idx" ON "ambulances"("tenantId", "status");

-- CreateIndex
CREATE INDEX "ambulances_tenantId_ambulanceType_idx" ON "ambulances"("tenantId", "ambulanceType");

-- CreateIndex
CREATE INDEX "ambulances_status_idx" ON "ambulances"("status");

-- CreateIndex
CREATE INDEX "ambulances_ambulanceType_idx" ON "ambulances"("ambulanceType");

-- CreateIndex
CREATE INDEX "ambulances_vehicleNumber_idx" ON "ambulances"("vehicleNumber");

-- CreateIndex
CREATE INDEX "ambulances_primaryDriverId_idx" ON "ambulances"("primaryDriverId");

-- CreateIndex
CREATE INDEX "ambulances_isOperational_idx" ON "ambulances"("isOperational");

-- CreateIndex
CREATE INDEX "ambulances_isEmergencyOnly_idx" ON "ambulances"("isEmergencyOnly");

-- CreateIndex
CREATE UNIQUE INDEX "ambulances_tenantId_vehicleNumber_key" ON "ambulances"("tenantId", "vehicleNumber");

-- CreateIndex
CREATE INDEX "ambulance_trips_tenantId_idx" ON "ambulance_trips"("tenantId");

-- CreateIndex
CREATE INDEX "ambulance_trips_tenantId_status_idx" ON "ambulance_trips"("tenantId", "status");

-- CreateIndex
CREATE INDEX "ambulance_trips_tenantId_tripType_idx" ON "ambulance_trips"("tenantId", "tripType");

-- CreateIndex
CREATE INDEX "ambulance_trips_tenantId_requestedAt_idx" ON "ambulance_trips"("tenantId", "requestedAt");

-- CreateIndex
CREATE INDEX "ambulance_trips_ambulanceId_idx" ON "ambulance_trips"("ambulanceId");

-- CreateIndex
CREATE INDEX "ambulance_trips_ambulanceId_status_idx" ON "ambulance_trips"("ambulanceId", "status");

-- CreateIndex
CREATE INDEX "ambulance_trips_patientId_idx" ON "ambulance_trips"("patientId");

-- CreateIndex
CREATE INDEX "ambulance_trips_driverId_idx" ON "ambulance_trips"("driverId");

-- CreateIndex
CREATE INDEX "ambulance_trips_status_idx" ON "ambulance_trips"("status");

-- CreateIndex
CREATE INDEX "ambulance_trips_tripType_idx" ON "ambulance_trips"("tripType");

-- CreateIndex
CREATE INDEX "ambulance_trips_isEmergency_idx" ON "ambulance_trips"("isEmergency");

-- CreateIndex
CREATE INDEX "ambulance_trips_requestedAt_idx" ON "ambulance_trips"("requestedAt");

-- CreateIndex
CREATE INDEX "ambulance_trips_scheduledPickupTime_idx" ON "ambulance_trips"("scheduledPickupTime");

-- CreateIndex
CREATE INDEX "ambulance_trips_tripNumber_idx" ON "ambulance_trips"("tripNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ambulance_trips_tenantId_tripNumber_key" ON "ambulance_trips"("tenantId", "tripNumber");

-- CreateIndex
CREATE INDEX "appointment_types_tenantId_idx" ON "appointment_types"("tenantId");

-- CreateIndex
CREATE INDEX "appointment_types_tenantId_status_idx" ON "appointment_types"("tenantId", "status");

-- CreateIndex
CREATE INDEX "appointment_types_consultationType_idx" ON "appointment_types"("consultationType");

-- CreateIndex
CREATE INDEX "appointment_types_departmentId_idx" ON "appointment_types"("departmentId");

-- CreateIndex
CREATE INDEX "appointment_types_specialtyId_idx" ON "appointment_types"("specialtyId");

-- CreateIndex
CREATE UNIQUE INDEX "appointment_types_tenantId_code_key" ON "appointment_types"("tenantId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "appointments_queueTokenId_key" ON "appointments"("queueTokenId");

-- CreateIndex
CREATE INDEX "appointments_tenantId_idx" ON "appointments"("tenantId");

-- CreateIndex
CREATE INDEX "appointments_tenantId_status_idx" ON "appointments"("tenantId", "status");

-- CreateIndex
CREATE INDEX "appointments_tenantId_appointmentDate_idx" ON "appointments"("tenantId", "appointmentDate");

-- CreateIndex
CREATE INDEX "appointments_tenantId_patientId_idx" ON "appointments"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "appointments_tenantId_providerId_idx" ON "appointments"("tenantId", "providerId");

-- CreateIndex
CREATE INDEX "appointments_tenantId_providerId_appointmentDate_idx" ON "appointments"("tenantId", "providerId", "appointmentDate");

-- CreateIndex
CREATE INDEX "appointments_patientId_idx" ON "appointments"("patientId");

-- CreateIndex
CREATE INDEX "appointments_providerId_idx" ON "appointments"("providerId");

-- CreateIndex
CREATE INDEX "appointments_appointmentDate_idx" ON "appointments"("appointmentDate");

-- CreateIndex
CREATE INDEX "appointments_startTime_idx" ON "appointments"("startTime");

-- CreateIndex
CREATE INDEX "appointments_status_idx" ON "appointments"("status");

-- CreateIndex
CREATE INDEX "appointments_consultationType_idx" ON "appointments"("consultationType");

-- CreateIndex
CREATE INDEX "appointments_departmentId_idx" ON "appointments"("departmentId");

-- CreateIndex
CREATE INDEX "appointments_specialtyId_idx" ON "appointments"("specialtyId");

-- CreateIndex
CREATE INDEX "appointments_queueTokenId_idx" ON "appointments"("queueTokenId");

-- CreateIndex
CREATE INDEX "appointments_tokenNumber_idx" ON "appointments"("tokenNumber");

-- CreateIndex
CREATE INDEX "appointments_appointmentTypeId_idx" ON "appointments"("appointmentTypeId");

-- CreateIndex
CREATE INDEX "appointments_isEmergency_idx" ON "appointments"("isEmergency");

-- CreateIndex
CREATE INDEX "appointments_isTeleconsult_idx" ON "appointments"("isTeleconsult");

-- CreateIndex
CREATE UNIQUE INDEX "queue_tokens_appointmentId_key" ON "queue_tokens"("appointmentId");

-- CreateIndex
CREATE INDEX "queue_tokens_tenantId_idx" ON "queue_tokens"("tenantId");

-- CreateIndex
CREATE INDEX "queue_tokens_tenantId_queueDate_idx" ON "queue_tokens"("tenantId", "queueDate");

-- CreateIndex
CREATE INDEX "queue_tokens_tenantId_queueDate_status_idx" ON "queue_tokens"("tenantId", "queueDate", "status");

-- CreateIndex
CREATE INDEX "queue_tokens_tenantId_queueDate_queueType_idx" ON "queue_tokens"("tenantId", "queueDate", "queueType");

-- CreateIndex
CREATE INDEX "queue_tokens_tenantId_providerId_queueDate_idx" ON "queue_tokens"("tenantId", "providerId", "queueDate");

-- CreateIndex
CREATE INDEX "queue_tokens_patientId_idx" ON "queue_tokens"("patientId");

-- CreateIndex
CREATE INDEX "queue_tokens_providerId_idx" ON "queue_tokens"("providerId");

-- CreateIndex
CREATE INDEX "queue_tokens_departmentId_idx" ON "queue_tokens"("departmentId");

-- CreateIndex
CREATE INDEX "queue_tokens_status_idx" ON "queue_tokens"("status");

-- CreateIndex
CREATE INDEX "queue_tokens_queueDate_idx" ON "queue_tokens"("queueDate");

-- CreateIndex
CREATE INDEX "queue_tokens_tokenNumber_idx" ON "queue_tokens"("tokenNumber");

-- CreateIndex
CREATE INDEX "queue_tokens_displayToken_idx" ON "queue_tokens"("displayToken");

-- CreateIndex
CREATE INDEX "queue_tokens_isEmergency_idx" ON "queue_tokens"("isEmergency");

-- CreateIndex
CREATE INDEX "queue_tokens_isPriority_idx" ON "queue_tokens"("isPriority");

-- CreateIndex
CREATE INDEX "queue_tokens_appointmentId_idx" ON "queue_tokens"("appointmentId");

-- CreateIndex
CREATE UNIQUE INDEX "queue_tokens_tenantId_queueDate_tokenNumber_key" ON "queue_tokens"("tenantId", "queueDate", "tokenNumber");

-- CreateIndex
CREATE UNIQUE INDEX "queue_tokens_tenantId_queueDate_tokenSequence_queueType_key" ON "queue_tokens"("tenantId", "queueDate", "tokenSequence", "queueType");

-- CreateIndex
CREATE INDEX "consultation_notes_tenantId_idx" ON "consultation_notes"("tenantId");

-- CreateIndex
CREATE INDEX "consultation_notes_tenantId_appointmentId_idx" ON "consultation_notes"("tenantId", "appointmentId");

-- CreateIndex
CREATE INDEX "consultation_notes_appointmentId_idx" ON "consultation_notes"("appointmentId");

-- CreateIndex
CREATE INDEX "consultation_notes_patientId_idx" ON "consultation_notes"("patientId");

-- CreateIndex
CREATE INDEX "consultation_notes_providerId_idx" ON "consultation_notes"("providerId");

-- CreateIndex
CREATE INDEX "consultation_notes_noteType_idx" ON "consultation_notes"("noteType");

-- CreateIndex
CREATE INDEX "consultation_notes_isDraft_idx" ON "consultation_notes"("isDraft");

-- CreateIndex
CREATE INDEX "consultation_notes_isFinalized_idx" ON "consultation_notes"("isFinalized");

-- CreateIndex
CREATE INDEX "consultation_notes_isSigned_idx" ON "consultation_notes"("isSigned");

-- CreateIndex
CREATE INDEX "consultation_notes_createdAt_idx" ON "consultation_notes"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "telehealth_sessions_appointmentId_key" ON "telehealth_sessions"("appointmentId");

-- CreateIndex
CREATE INDEX "telehealth_sessions_tenantId_idx" ON "telehealth_sessions"("tenantId");

-- CreateIndex
CREATE INDEX "telehealth_sessions_tenantId_status_idx" ON "telehealth_sessions"("tenantId", "status");

-- CreateIndex
CREATE INDEX "telehealth_sessions_tenantId_scheduledStartTime_idx" ON "telehealth_sessions"("tenantId", "scheduledStartTime");

-- CreateIndex
CREATE INDEX "telehealth_sessions_appointmentId_idx" ON "telehealth_sessions"("appointmentId");

-- CreateIndex
CREATE INDEX "telehealth_sessions_patientId_idx" ON "telehealth_sessions"("patientId");

-- CreateIndex
CREATE INDEX "telehealth_sessions_providerId_idx" ON "telehealth_sessions"("providerId");

-- CreateIndex
CREATE INDEX "telehealth_sessions_status_idx" ON "telehealth_sessions"("status");

-- CreateIndex
CREATE INDEX "telehealth_sessions_sessionType_idx" ON "telehealth_sessions"("sessionType");

-- CreateIndex
CREATE INDEX "telehealth_sessions_platform_idx" ON "telehealth_sessions"("platform");

-- CreateIndex
CREATE INDEX "telehealth_sessions_scheduledStartTime_idx" ON "telehealth_sessions"("scheduledStartTime");

-- CreateIndex
CREATE INDEX "telehealth_sessions_actualStartTime_idx" ON "telehealth_sessions"("actualStartTime");

-- CreateIndex
CREATE UNIQUE INDEX "medical_records_recordNumber_key" ON "medical_records"("recordNumber");

-- CreateIndex
CREATE INDEX "medical_records_tenantId_idx" ON "medical_records"("tenantId");

-- CreateIndex
CREATE INDEX "medical_records_patientId_idx" ON "medical_records"("patientId");

-- CreateIndex
CREATE INDEX "medical_records_tenantId_patientId_idx" ON "medical_records"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "medical_records_recordNumber_idx" ON "medical_records"("recordNumber");

-- CreateIndex
CREATE INDEX "medical_records_recordDate_idx" ON "medical_records"("recordDate");

-- CreateIndex
CREATE INDEX "medical_records_visitId_idx" ON "medical_records"("visitId");

-- CreateIndex
CREATE INDEX "medical_records_providerId_idx" ON "medical_records"("providerId");

-- CreateIndex
CREATE INDEX "medical_records_departmentId_idx" ON "medical_records"("departmentId");

-- CreateIndex
CREATE INDEX "medical_records_status_idx" ON "medical_records"("status");

-- CreateIndex
CREATE INDEX "medical_records_recordType_idx" ON "medical_records"("recordType");

-- CreateIndex
CREATE INDEX "vitals_tenantId_idx" ON "vitals"("tenantId");

-- CreateIndex
CREATE INDEX "vitals_patientId_idx" ON "vitals"("patientId");

-- CreateIndex
CREATE INDEX "vitals_medicalRecordId_idx" ON "vitals"("medicalRecordId");

-- CreateIndex
CREATE INDEX "vitals_tenantId_patientId_idx" ON "vitals"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "vitals_measuredAt_idx" ON "vitals"("measuredAt");

-- CreateIndex
CREATE INDEX "vitals_isAbnormal_idx" ON "vitals"("isAbnormal");

-- CreateIndex
CREATE INDEX "diagnoses_tenantId_idx" ON "diagnoses"("tenantId");

-- CreateIndex
CREATE INDEX "diagnoses_patientId_idx" ON "diagnoses"("patientId");

-- CreateIndex
CREATE INDEX "diagnoses_medicalRecordId_idx" ON "diagnoses"("medicalRecordId");

-- CreateIndex
CREATE INDEX "diagnoses_tenantId_patientId_idx" ON "diagnoses"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "diagnoses_icd10Code_idx" ON "diagnoses"("icd10Code");

-- CreateIndex
CREATE INDEX "diagnoses_diagnosisType_idx" ON "diagnoses"("diagnosisType");

-- CreateIndex
CREATE INDEX "diagnoses_status_idx" ON "diagnoses"("status");

-- CreateIndex
CREATE INDEX "diagnoses_diagnosedAt_idx" ON "diagnoses"("diagnosedAt");

-- CreateIndex
CREATE UNIQUE INDEX "prescriptions_prescriptionNumber_key" ON "prescriptions"("prescriptionNumber");

-- CreateIndex
CREATE INDEX "prescriptions_tenantId_idx" ON "prescriptions"("tenantId");

-- CreateIndex
CREATE INDEX "prescriptions_patientId_idx" ON "prescriptions"("patientId");

-- CreateIndex
CREATE INDEX "prescriptions_medicalRecordId_idx" ON "prescriptions"("medicalRecordId");

-- CreateIndex
CREATE INDEX "prescriptions_tenantId_patientId_idx" ON "prescriptions"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "prescriptions_prescriptionNumber_idx" ON "prescriptions"("prescriptionNumber");

-- CreateIndex
CREATE INDEX "prescriptions_prescriptionDate_idx" ON "prescriptions"("prescriptionDate");

-- CreateIndex
CREATE INDEX "prescriptions_providerId_idx" ON "prescriptions"("providerId");

-- CreateIndex
CREATE INDEX "prescriptions_medicationId_idx" ON "prescriptions"("medicationId");

-- CreateIndex
CREATE INDEX "prescriptions_status_idx" ON "prescriptions"("status");

-- CreateIndex
CREATE INDEX "prescriptions_drugSchedule_idx" ON "prescriptions"("drugSchedule");

-- CreateIndex
CREATE INDEX "treatment_plans_tenantId_idx" ON "treatment_plans"("tenantId");

-- CreateIndex
CREATE INDEX "treatment_plans_patientId_idx" ON "treatment_plans"("patientId");

-- CreateIndex
CREATE INDEX "treatment_plans_medicalRecordId_idx" ON "treatment_plans"("medicalRecordId");

-- CreateIndex
CREATE INDEX "treatment_plans_tenantId_patientId_idx" ON "treatment_plans"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "treatment_plans_startDate_idx" ON "treatment_plans"("startDate");

-- CreateIndex
CREATE INDEX "treatment_plans_endDate_idx" ON "treatment_plans"("endDate");

-- CreateIndex
CREATE INDEX "treatment_plans_status_idx" ON "treatment_plans"("status");

-- CreateIndex
CREATE INDEX "treatment_plans_nextReviewDate_idx" ON "treatment_plans"("nextReviewDate");

-- CreateIndex
CREATE INDEX "progress_notes_tenantId_idx" ON "progress_notes"("tenantId");

-- CreateIndex
CREATE INDEX "progress_notes_patientId_idx" ON "progress_notes"("patientId");

-- CreateIndex
CREATE INDEX "progress_notes_medicalRecordId_idx" ON "progress_notes"("medicalRecordId");

-- CreateIndex
CREATE INDEX "progress_notes_tenantId_patientId_idx" ON "progress_notes"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "progress_notes_noteDate_idx" ON "progress_notes"("noteDate");

-- CreateIndex
CREATE INDEX "progress_notes_noteType_idx" ON "progress_notes"("noteType");

-- CreateIndex
CREATE INDEX "progress_notes_providerId_idx" ON "progress_notes"("providerId");

-- CreateIndex
CREATE INDEX "progress_notes_status_idx" ON "progress_notes"("status");

-- CreateIndex
CREATE INDEX "messages_tenantId_idx" ON "messages"("tenantId");

-- CreateIndex
CREATE INDEX "messages_tenantId_status_idx" ON "messages"("tenantId", "status");

-- CreateIndex
CREATE INDEX "messages_tenantId_messageType_idx" ON "messages"("tenantId", "messageType");

-- CreateIndex
CREATE INDEX "messages_tenantId_category_idx" ON "messages"("tenantId", "category");

-- CreateIndex
CREATE INDEX "messages_patientId_idx" ON "messages"("patientId");

-- CreateIndex
CREATE INDEX "messages_userId_idx" ON "messages"("userId");

-- CreateIndex
CREATE INDEX "messages_phone_idx" ON "messages"("phone");

-- CreateIndex
CREATE INDEX "messages_status_idx" ON "messages"("status");

-- CreateIndex
CREATE INDEX "messages_messageType_idx" ON "messages"("messageType");

-- CreateIndex
CREATE INDEX "messages_sentAt_idx" ON "messages"("sentAt");

-- CreateIndex
CREATE INDEX "messages_scheduledFor_idx" ON "messages"("scheduledFor");

-- CreateIndex
CREATE INDEX "messages_appointmentId_idx" ON "messages"("appointmentId");

-- CreateIndex
CREATE INDEX "messages_invoiceId_idx" ON "messages"("invoiceId");

-- CreateIndex
CREATE INDEX "messages_labOrderId_idx" ON "messages"("labOrderId");

-- CreateIndex
CREATE INDEX "messages_batchId_idx" ON "messages"("batchId");

-- CreateIndex
CREATE INDEX "messages_whatsappMessageId_idx" ON "messages"("whatsappMessageId");

-- CreateIndex
CREATE INDEX "messages_smsMessageId_idx" ON "messages"("smsMessageId");

-- CreateIndex
CREATE INDEX "messages_emailMessageId_idx" ON "messages"("emailMessageId");

-- CreateIndex
CREATE INDEX "whatsapp_templates_tenantId_idx" ON "whatsapp_templates"("tenantId");

-- CreateIndex
CREATE INDEX "whatsapp_templates_tenantId_status_idx" ON "whatsapp_templates"("tenantId", "status");

-- CreateIndex
CREATE INDEX "whatsapp_templates_tenantId_category_idx" ON "whatsapp_templates"("tenantId", "category");

-- CreateIndex
CREATE INDEX "whatsapp_templates_tenantId_isActive_idx" ON "whatsapp_templates"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "whatsapp_templates_name_idx" ON "whatsapp_templates"("name");

-- CreateIndex
CREATE INDEX "whatsapp_templates_language_idx" ON "whatsapp_templates"("language");

-- CreateIndex
CREATE INDEX "whatsapp_templates_category_idx" ON "whatsapp_templates"("category");

-- CreateIndex
CREATE INDEX "whatsapp_templates_status_idx" ON "whatsapp_templates"("status");

-- CreateIndex
CREATE INDEX "whatsapp_templates_isActive_idx" ON "whatsapp_templates"("isActive");

-- CreateIndex
CREATE INDEX "whatsapp_templates_whatsappTemplateId_idx" ON "whatsapp_templates"("whatsappTemplateId");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_templates_tenantId_name_language_key" ON "whatsapp_templates"("tenantId", "name", "language");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_templates_tenantId_code_key" ON "whatsapp_templates"("tenantId", "code");

-- CreateIndex
CREATE INDEX "sms_templates_tenantId_idx" ON "sms_templates"("tenantId");

-- CreateIndex
CREATE INDEX "sms_templates_tenantId_isActive_idx" ON "sms_templates"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "sms_templates_tenantId_category_idx" ON "sms_templates"("tenantId", "category");

-- CreateIndex
CREATE INDEX "sms_templates_name_idx" ON "sms_templates"("name");

-- CreateIndex
CREATE INDEX "sms_templates_category_idx" ON "sms_templates"("category");

-- CreateIndex
CREATE INDEX "sms_templates_isActive_idx" ON "sms_templates"("isActive");

-- CreateIndex
CREATE INDEX "sms_templates_dltTemplateId_idx" ON "sms_templates"("dltTemplateId");

-- CreateIndex
CREATE UNIQUE INDEX "sms_templates_tenantId_code_key" ON "sms_templates"("tenantId", "code");

-- CreateIndex
CREATE INDEX "email_templates_tenantId_idx" ON "email_templates"("tenantId");

-- CreateIndex
CREATE INDEX "email_templates_tenantId_isActive_idx" ON "email_templates"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "email_templates_tenantId_category_idx" ON "email_templates"("tenantId", "category");

-- CreateIndex
CREATE INDEX "email_templates_name_idx" ON "email_templates"("name");

-- CreateIndex
CREATE INDEX "email_templates_category_idx" ON "email_templates"("category");

-- CreateIndex
CREATE INDEX "email_templates_isActive_idx" ON "email_templates"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "email_templates_tenantId_code_key" ON "email_templates"("tenantId", "code");

-- CreateIndex
CREATE INDEX "notifications_tenantId_idx" ON "notifications"("tenantId");

-- CreateIndex
CREATE INDEX "notifications_tenantId_userId_idx" ON "notifications"("tenantId", "userId");

-- CreateIndex
CREATE INDEX "notifications_tenantId_userId_isRead_idx" ON "notifications"("tenantId", "userId", "isRead");

-- CreateIndex
CREATE INDEX "notifications_userId_idx" ON "notifications"("userId");

-- CreateIndex
CREATE INDEX "notifications_userId_isRead_idx" ON "notifications"("userId", "isRead");

-- CreateIndex
CREATE INDEX "notifications_patientId_idx" ON "notifications"("patientId");

-- CreateIndex
CREATE INDEX "notifications_notificationType_idx" ON "notifications"("notificationType");

-- CreateIndex
CREATE INDEX "notifications_category_idx" ON "notifications"("category");

-- CreateIndex
CREATE INDEX "notifications_isRead_idx" ON "notifications"("isRead");

-- CreateIndex
CREATE INDEX "notifications_scheduledFor_idx" ON "notifications"("scheduledFor");

-- CreateIndex
CREATE INDEX "notifications_appointmentId_idx" ON "notifications"("appointmentId");

-- CreateIndex
CREATE INDEX "notifications_labOrderId_idx" ON "notifications"("labOrderId");

-- CreateIndex
CREATE INDEX "notifications_invoiceId_idx" ON "notifications"("invoiceId");

-- CreateIndex
CREATE INDEX "notifications_groupKey_idx" ON "notifications"("groupKey");

-- CreateIndex
CREATE INDEX "notifications_createdAt_idx" ON "notifications"("createdAt");

-- CreateIndex
CREATE INDEX "notification_preferences_tenantId_idx" ON "notification_preferences"("tenantId");

-- CreateIndex
CREATE INDEX "notification_preferences_userId_idx" ON "notification_preferences"("userId");

-- CreateIndex
CREATE INDEX "notification_preferences_patientId_idx" ON "notification_preferences"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "notification_preferences_tenantId_userId_key" ON "notification_preferences"("tenantId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "digital_consents_abdmConsentId_key" ON "digital_consents"("abdmConsentId");

-- CreateIndex
CREATE INDEX "digital_consents_tenantId_idx" ON "digital_consents"("tenantId");

-- CreateIndex
CREATE INDEX "digital_consents_tenantId_patientId_idx" ON "digital_consents"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "digital_consents_tenantId_consentType_idx" ON "digital_consents"("tenantId", "consentType");

-- CreateIndex
CREATE INDEX "digital_consents_tenantId_status_idx" ON "digital_consents"("tenantId", "status");

-- CreateIndex
CREATE INDEX "digital_consents_patientId_idx" ON "digital_consents"("patientId");

-- CreateIndex
CREATE INDEX "digital_consents_consentType_idx" ON "digital_consents"("consentType");

-- CreateIndex
CREATE INDEX "digital_consents_status_idx" ON "digital_consents"("status");

-- CreateIndex
CREATE INDEX "digital_consents_expiresAt_idx" ON "digital_consents"("expiresAt");

-- CreateIndex
CREATE INDEX "digital_consents_grantedAt_idx" ON "digital_consents"("grantedAt");

-- CreateIndex
CREATE INDEX "digital_consents_abdmConsentId_idx" ON "digital_consents"("abdmConsentId");

-- CreateIndex
CREATE INDEX "digital_consents_isActive_idx" ON "digital_consents"("isActive");

-- CreateIndex
CREATE INDEX "digital_consents_tenantId_patientId_consentType_status_idx" ON "digital_consents"("tenantId", "patientId", "consentType", "status");

-- CreateIndex
CREATE INDEX "consent_audit_logs_tenantId_idx" ON "consent_audit_logs"("tenantId");

-- CreateIndex
CREATE INDEX "consent_audit_logs_digitalConsentId_idx" ON "consent_audit_logs"("digitalConsentId");

-- CreateIndex
CREATE INDEX "consent_audit_logs_tenantId_digitalConsentId_idx" ON "consent_audit_logs"("tenantId", "digitalConsentId");

-- CreateIndex
CREATE INDEX "consent_audit_logs_action_idx" ON "consent_audit_logs"("action");

-- CreateIndex
CREATE INDEX "consent_audit_logs_actionBy_idx" ON "consent_audit_logs"("actionBy");

-- CreateIndex
CREATE INDEX "consent_audit_logs_actionDate_idx" ON "consent_audit_logs"("actionDate");

-- CreateIndex
CREATE INDEX "consent_audit_logs_accessedBy_idx" ON "consent_audit_logs"("accessedBy");

-- CreateIndex
CREATE INDEX "consent_audit_logs_tenantId_action_actionDate_idx" ON "consent_audit_logs"("tenantId", "action", "actionDate");

-- CreateIndex
CREATE INDEX "procedure_consents_tenantId_idx" ON "procedure_consents"("tenantId");

-- CreateIndex
CREATE INDEX "procedure_consents_tenantId_patientId_idx" ON "procedure_consents"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "procedure_consents_tenantId_consentType_idx" ON "procedure_consents"("tenantId", "consentType");

-- CreateIndex
CREATE INDEX "procedure_consents_tenantId_status_idx" ON "procedure_consents"("tenantId", "status");

-- CreateIndex
CREATE INDEX "procedure_consents_patientId_idx" ON "procedure_consents"("patientId");

-- CreateIndex
CREATE INDEX "procedure_consents_admissionId_idx" ON "procedure_consents"("admissionId");

-- CreateIndex
CREATE INDEX "procedure_consents_procedureId_idx" ON "procedure_consents"("procedureId");

-- CreateIndex
CREATE INDEX "procedure_consents_consentType_idx" ON "procedure_consents"("consentType");

-- CreateIndex
CREATE INDEX "procedure_consents_status_idx" ON "procedure_consents"("status");

-- CreateIndex
CREATE INDEX "procedure_consents_scheduledDate_idx" ON "procedure_consents"("scheduledDate");

-- CreateIndex
CREATE INDEX "procedure_consents_surgeonId_idx" ON "procedure_consents"("surgeonId");

-- CreateIndex
CREATE INDEX "procedure_consents_isActive_idx" ON "procedure_consents"("isActive");

-- CreateIndex
CREATE INDEX "procedure_consents_tenantId_patientId_consentType_status_idx" ON "procedure_consents"("tenantId", "patientId", "consentType", "status");

-- CreateIndex
CREATE INDEX "consent_templates_tenantId_idx" ON "consent_templates"("tenantId");

-- CreateIndex
CREATE INDEX "consent_templates_tenantId_consentType_idx" ON "consent_templates"("tenantId", "consentType");

-- CreateIndex
CREATE INDEX "consent_templates_tenantId_isActive_idx" ON "consent_templates"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "consent_templates_consentType_idx" ON "consent_templates"("consentType");

-- CreateIndex
CREATE INDEX "consent_templates_templateCode_idx" ON "consent_templates"("templateCode");

-- CreateIndex
CREATE INDEX "consent_templates_isActive_idx" ON "consent_templates"("isActive");

-- CreateIndex
CREATE INDEX "consent_templates_isDefault_idx" ON "consent_templates"("isDefault");

-- CreateIndex
CREATE INDEX "consent_templates_version_idx" ON "consent_templates"("version");

-- CreateIndex
CREATE UNIQUE INDEX "consent_templates_tenantId_templateCode_version_key" ON "consent_templates"("tenantId", "templateCode", "version");

-- CreateIndex
CREATE INDEX "consumables_tenantId_idx" ON "consumables"("tenantId");

-- CreateIndex
CREATE INDEX "consumables_tenantId_isActive_idx" ON "consumables"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "consumables_tenantId_category_idx" ON "consumables"("tenantId", "category");

-- CreateIndex
CREATE INDEX "consumables_tenantId_currentStock_idx" ON "consumables"("tenantId", "currentStock");

-- CreateIndex
CREATE INDEX "consumables_category_idx" ON "consumables"("category");

-- CreateIndex
CREATE INDEX "consumables_code_idx" ON "consumables"("code");

-- CreateIndex
CREATE UNIQUE INDEX "consumable_movement_movementNumber_key" ON "consumable_movement"("movementNumber");

-- CreateIndex
CREATE INDEX "consumable_movement_tenantId_idx" ON "consumable_movement"("tenantId");

-- CreateIndex
CREATE INDEX "consumable_movement_tenantId_consumableId_idx" ON "consumable_movement"("tenantId", "consumableId");

-- CreateIndex
CREATE INDEX "consumable_movement_tenantId_movementType_idx" ON "consumable_movement"("tenantId", "movementType");

-- CreateIndex
CREATE INDEX "consumable_movement_tenantId_movementDate_idx" ON "consumable_movement"("tenantId", "movementDate");

-- CreateIndex
CREATE INDEX "consumable_movement_tenantId_toDepartmentId_idx" ON "consumable_movement"("tenantId", "toDepartmentId");

-- CreateIndex
CREATE INDEX "consumable_movement_consumableId_idx" ON "consumable_movement"("consumableId");

-- CreateIndex
CREATE INDEX "consumable_movement_movementNumber_idx" ON "consumable_movement"("movementNumber");

-- CreateIndex
CREATE INDEX "consumable_movement_patientId_idx" ON "consumable_movement"("patientId");

-- CreateIndex
CREATE INDEX "consumable_movement_admissionId_idx" ON "consumable_movement"("admissionId");

-- CreateIndex
CREATE INDEX "consumable_movement_invoiceId_idx" ON "consumable_movement"("invoiceId");

-- CreateIndex
CREATE INDEX "department_consumable_stock_tenantId_idx" ON "department_consumable_stock"("tenantId");

-- CreateIndex
CREATE INDEX "department_consumable_stock_tenantId_departmentId_idx" ON "department_consumable_stock"("tenantId", "departmentId");

-- CreateIndex
CREATE INDEX "department_consumable_stock_tenantId_consumableId_idx" ON "department_consumable_stock"("tenantId", "consumableId");

-- CreateIndex
CREATE INDEX "department_consumable_stock_departmentId_idx" ON "department_consumable_stock"("departmentId");

-- CreateIndex
CREATE INDEX "department_consumable_stock_consumableId_idx" ON "department_consumable_stock"("consumableId");

-- CreateIndex
CREATE UNIQUE INDEX "department_consumable_stock_tenantId_departmentId_consumabl_key" ON "department_consumable_stock"("tenantId", "departmentId", "consumableId");

-- CreateIndex
CREATE INDEX "surgery_consumable_tenantId_idx" ON "surgery_consumable"("tenantId");

-- CreateIndex
CREATE INDEX "surgery_consumable_tenantId_surgeryId_idx" ON "surgery_consumable"("tenantId", "surgeryId");

-- CreateIndex
CREATE INDEX "surgery_consumable_tenantId_consumableId_idx" ON "surgery_consumable"("tenantId", "consumableId");

-- CreateIndex
CREATE INDEX "surgery_consumable_surgeryId_idx" ON "surgery_consumable"("surgeryId");

-- CreateIndex
CREATE INDEX "surgery_consumable_consumableId_idx" ON "surgery_consumable"("consumableId");

-- CreateIndex
CREATE INDEX "surgery_consumable_invoiceId_idx" ON "surgery_consumable"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "asset_assetCode_key" ON "asset"("assetCode");

-- CreateIndex
CREATE INDEX "asset_tenantId_idx" ON "asset"("tenantId");

-- CreateIndex
CREATE INDEX "asset_tenantId_status_idx" ON "asset"("tenantId", "status");

-- CreateIndex
CREATE INDEX "asset_tenantId_category_idx" ON "asset"("tenantId", "category");

-- CreateIndex
CREATE INDEX "asset_tenantId_departmentId_idx" ON "asset"("tenantId", "departmentId");

-- CreateIndex
CREATE INDEX "asset_assetCode_idx" ON "asset"("assetCode");

-- CreateIndex
CREATE INDEX "asset_category_idx" ON "asset"("category");

-- CreateIndex
CREATE INDEX "asset_departmentId_idx" ON "asset"("departmentId");

-- CreateIndex
CREATE INDEX "asset_nextCalibrationDate_idx" ON "asset"("nextCalibrationDate");

-- CreateIndex
CREATE UNIQUE INDEX "asset_maintenance_maintenanceNumber_key" ON "asset_maintenance"("maintenanceNumber");

-- CreateIndex
CREATE INDEX "asset_maintenance_tenantId_idx" ON "asset_maintenance"("tenantId");

-- CreateIndex
CREATE INDEX "asset_maintenance_tenantId_assetId_idx" ON "asset_maintenance"("tenantId", "assetId");

-- CreateIndex
CREATE INDEX "asset_maintenance_tenantId_status_idx" ON "asset_maintenance"("tenantId", "status");

-- CreateIndex
CREATE INDEX "asset_maintenance_tenantId_maintenanceDate_idx" ON "asset_maintenance"("tenantId", "maintenanceDate");

-- CreateIndex
CREATE INDEX "asset_maintenance_tenantId_nextMaintenanceDate_idx" ON "asset_maintenance"("tenantId", "nextMaintenanceDate");

-- CreateIndex
CREATE INDEX "asset_maintenance_assetId_idx" ON "asset_maintenance"("assetId");

-- CreateIndex
CREATE INDEX "asset_maintenance_maintenanceNumber_idx" ON "asset_maintenance"("maintenanceNumber");

-- CreateIndex
CREATE INDEX "asset_maintenance_scheduledDate_idx" ON "asset_maintenance"("scheduledDate");

-- CreateIndex
CREATE INDEX "asset_maintenance_nextMaintenanceDate_idx" ON "asset_maintenance"("nextMaintenanceDate");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_config_tenantId_key" ON "tenant_config"("tenantId");

-- CreateIndex
CREATE INDEX "users_tenantId_idx" ON "users"("tenantId");

-- CreateIndex
CREATE INDEX "users_tenantId_email_idx" ON "users"("tenantId", "email");

-- CreateIndex
CREATE INDEX "users_tenantId_isActive_idx" ON "users"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "users_abhaId_idx" ON "users"("abhaId");

-- CreateIndex
CREATE UNIQUE INDEX "users_tenantId_email_key" ON "users"("tenantId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_sessionToken_key" ON "sessions"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_refreshToken_key" ON "sessions"("refreshToken");

-- CreateIndex
CREATE INDEX "sessions_tenantId_idx" ON "sessions"("tenantId");

-- CreateIndex
CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");

-- CreateIndex
CREATE INDEX "sessions_sessionToken_idx" ON "sessions"("sessionToken");

-- CreateIndex
CREATE INDEX "sessions_tenantId_userId_idx" ON "sessions"("tenantId", "userId");

-- CreateIndex
CREATE INDEX "sessions_isActive_expiresAt_idx" ON "sessions"("isActive", "expiresAt");

-- CreateIndex
CREATE INDEX "roles_tenantId_idx" ON "roles"("tenantId");

-- CreateIndex
CREATE INDEX "roles_tenantId_isActive_idx" ON "roles"("tenantId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "roles_tenantId_name_key" ON "roles"("tenantId", "name");

-- CreateIndex
CREATE INDEX "permissions_resource_idx" ON "permissions"("resource");

-- CreateIndex
CREATE INDEX "permissions_category_idx" ON "permissions"("category");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_resource_action_key" ON "permissions"("resource", "action");

-- CreateIndex
CREATE INDEX "user_roles_tenantId_idx" ON "user_roles"("tenantId");

-- CreateIndex
CREATE INDEX "user_roles_userId_idx" ON "user_roles"("userId");

-- CreateIndex
CREATE INDEX "user_roles_roleId_idx" ON "user_roles"("roleId");

-- CreateIndex
CREATE INDEX "user_roles_tenantId_userId_idx" ON "user_roles"("tenantId", "userId");

-- CreateIndex
CREATE INDEX "user_roles_isActive_expiresAt_idx" ON "user_roles"("isActive", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "user_roles_userId_roleId_key" ON "user_roles"("userId", "roleId");

-- CreateIndex
CREATE INDEX "role_permissions_tenantId_idx" ON "role_permissions"("tenantId");

-- CreateIndex
CREATE INDEX "role_permissions_roleId_idx" ON "role_permissions"("roleId");

-- CreateIndex
CREATE INDEX "role_permissions_permissionId_idx" ON "role_permissions"("permissionId");

-- CreateIndex
CREATE UNIQUE INDEX "role_permissions_roleId_permissionId_key" ON "role_permissions"("roleId", "permissionId");

-- CreateIndex
CREATE INDEX "audit_logs_tenantId_idx" ON "audit_logs"("tenantId");

-- CreateIndex
CREATE INDEX "audit_logs_userId_idx" ON "audit_logs"("userId");

-- CreateIndex
CREATE INDEX "audit_logs_tenantId_userId_idx" ON "audit_logs"("tenantId", "userId");

-- CreateIndex
CREATE INDEX "audit_logs_resource_resourceId_idx" ON "audit_logs"("resource", "resourceId");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_timestamp_idx" ON "audit_logs"("timestamp");

-- CreateIndex
CREATE INDEX "corporate_accounts_tenantId_idx" ON "corporate_accounts"("tenantId");

-- CreateIndex
CREATE INDEX "corporate_accounts_tenantId_status_idx" ON "corporate_accounts"("tenantId", "status");

-- CreateIndex
CREATE INDEX "corporate_accounts_tenantId_isActive_idx" ON "corporate_accounts"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "corporate_accounts_code_idx" ON "corporate_accounts"("code");

-- CreateIndex
CREATE INDEX "corporate_accounts_gstin_idx" ON "corporate_accounts"("gstin");

-- CreateIndex
CREATE INDEX "corporate_accounts_isBlocked_idx" ON "corporate_accounts"("isBlocked");

-- CreateIndex
CREATE INDEX "corporate_accounts_billingCycle_idx" ON "corporate_accounts"("billingCycle");

-- CreateIndex
CREATE UNIQUE INDEX "corporate_accounts_tenantId_code_key" ON "corporate_accounts"("tenantId", "code");

-- CreateIndex
CREATE INDEX "corporate_employees_tenantId_idx" ON "corporate_employees"("tenantId");

-- CreateIndex
CREATE INDEX "corporate_employees_tenantId_status_idx" ON "corporate_employees"("tenantId", "status");

-- CreateIndex
CREATE INDEX "corporate_employees_corporateId_idx" ON "corporate_employees"("corporateId");

-- CreateIndex
CREATE INDEX "corporate_employees_patientId_idx" ON "corporate_employees"("patientId");

-- CreateIndex
CREATE INDEX "corporate_employees_tenantId_corporateId_idx" ON "corporate_employees"("tenantId", "corporateId");

-- CreateIndex
CREATE INDEX "corporate_employees_tenantId_patientId_idx" ON "corporate_employees"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "corporate_employees_employeeId_idx" ON "corporate_employees"("employeeId");

-- CreateIndex
CREATE INDEX "corporate_employees_isActive_idx" ON "corporate_employees"("isActive");

-- CreateIndex
CREATE INDEX "corporate_employees_isCovered_idx" ON "corporate_employees"("isCovered");

-- CreateIndex
CREATE UNIQUE INDEX "corporate_employees_tenantId_corporateId_employeeId_key" ON "corporate_employees"("tenantId", "corporateId", "employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "corporate_employees_tenantId_corporateId_patientId_key" ON "corporate_employees"("tenantId", "corporateId", "patientId");

-- CreateIndex
CREATE INDEX "corporate_invoices_tenantId_idx" ON "corporate_invoices"("tenantId");

-- CreateIndex
CREATE INDEX "corporate_invoices_tenantId_status_idx" ON "corporate_invoices"("tenantId", "status");

-- CreateIndex
CREATE INDEX "corporate_invoices_tenantId_paymentStatus_idx" ON "corporate_invoices"("tenantId", "paymentStatus");

-- CreateIndex
CREATE INDEX "corporate_invoices_corporateId_idx" ON "corporate_invoices"("corporateId");

-- CreateIndex
CREATE INDEX "corporate_invoices_tenantId_corporateId_idx" ON "corporate_invoices"("tenantId", "corporateId");

-- CreateIndex
CREATE INDEX "corporate_invoices_invoiceNumber_idx" ON "corporate_invoices"("invoiceNumber");

-- CreateIndex
CREATE INDEX "corporate_invoices_invoiceDate_idx" ON "corporate_invoices"("invoiceDate");

-- CreateIndex
CREATE INDEX "corporate_invoices_dueDate_idx" ON "corporate_invoices"("dueDate");

-- CreateIndex
CREATE INDEX "corporate_invoices_billingCycle_idx" ON "corporate_invoices"("billingCycle");

-- CreateIndex
CREATE INDEX "corporate_invoices_periodStartDate_periodEndDate_idx" ON "corporate_invoices"("periodStartDate", "periodEndDate");

-- CreateIndex
CREATE INDEX "corporate_invoices_isOverdue_idx" ON "corporate_invoices"("isOverdue");

-- CreateIndex
CREATE INDEX "corporate_invoices_status_idx" ON "corporate_invoices"("status");

-- CreateIndex
CREATE INDEX "corporate_invoices_paymentStatus_idx" ON "corporate_invoices"("paymentStatus");

-- CreateIndex
CREATE UNIQUE INDEX "corporate_invoices_tenantId_invoiceNumber_key" ON "corporate_invoices"("tenantId", "invoiceNumber");

-- CreateIndex
CREATE INDEX "corporate_invoice_line_items_tenantId_idx" ON "corporate_invoice_line_items"("tenantId");

-- CreateIndex
CREATE INDEX "corporate_invoice_line_items_invoiceId_idx" ON "corporate_invoice_line_items"("invoiceId");

-- CreateIndex
CREATE INDEX "corporate_invoice_line_items_tenantId_invoiceId_idx" ON "corporate_invoice_line_items"("tenantId", "invoiceId");

-- CreateIndex
CREATE INDEX "corporate_invoice_line_items_employeeId_idx" ON "corporate_invoice_line_items"("employeeId");

-- CreateIndex
CREATE INDEX "corporate_invoice_line_items_patientId_idx" ON "corporate_invoice_line_items"("patientId");

-- CreateIndex
CREATE INDEX "corporate_invoice_line_items_visitDate_idx" ON "corporate_invoice_line_items"("visitDate");

-- CreateIndex
CREATE INDEX "corporate_invoice_line_items_visitType_idx" ON "corporate_invoice_line_items"("visitType");

-- CreateIndex
CREATE INDEX "corporate_invoice_line_items_categoryId_idx" ON "corporate_invoice_line_items"("categoryId");

-- CreateIndex
CREATE INDEX "corporate_invoice_payments_tenantId_idx" ON "corporate_invoice_payments"("tenantId");

-- CreateIndex
CREATE INDEX "corporate_invoice_payments_invoiceId_idx" ON "corporate_invoice_payments"("invoiceId");

-- CreateIndex
CREATE INDEX "corporate_invoice_payments_tenantId_invoiceId_idx" ON "corporate_invoice_payments"("tenantId", "invoiceId");

-- CreateIndex
CREATE INDEX "corporate_invoice_payments_paymentDate_idx" ON "corporate_invoice_payments"("paymentDate");

-- CreateIndex
CREATE INDEX "corporate_invoice_payments_paymentMethod_idx" ON "corporate_invoice_payments"("paymentMethod");

-- CreateIndex
CREATE INDEX "corporate_invoice_payments_status_idx" ON "corporate_invoice_payments"("status");

-- CreateIndex
CREATE INDEX "corporate_invoice_payments_transactionId_idx" ON "corporate_invoice_payments"("transactionId");

-- CreateIndex
CREATE INDEX "corporate_invoice_payments_isReconciled_idx" ON "corporate_invoice_payments"("isReconciled");

-- CreateIndex
CREATE UNIQUE INDEX "corporate_invoice_payments_tenantId_paymentNumber_key" ON "corporate_invoice_payments"("tenantId", "paymentNumber");

-- CreateIndex
CREATE UNIQUE INDEX "credit_transactions_transactionNumber_key" ON "credit_transactions"("transactionNumber");

-- CreateIndex
CREATE INDEX "credit_transactions_tenantId_idx" ON "credit_transactions"("tenantId");

-- CreateIndex
CREATE INDEX "credit_transactions_corporateId_idx" ON "credit_transactions"("corporateId");

-- CreateIndex
CREATE INDEX "credit_transactions_tenantId_corporateId_idx" ON "credit_transactions"("tenantId", "corporateId");

-- CreateIndex
CREATE INDEX "credit_transactions_transactionDate_idx" ON "credit_transactions"("transactionDate");

-- CreateIndex
CREATE INDEX "credit_transactions_transactionType_idx" ON "credit_transactions"("transactionType");

-- CreateIndex
CREATE INDEX "credit_transactions_referenceId_idx" ON "credit_transactions"("referenceId");

-- CreateIndex
CREATE INDEX "government_schemes_tenantId_idx" ON "government_schemes"("tenantId");

-- CreateIndex
CREATE INDEX "government_schemes_tenantId_schemeType_idx" ON "government_schemes"("tenantId", "schemeType");

-- CreateIndex
CREATE INDEX "government_schemes_tenantId_status_idx" ON "government_schemes"("tenantId", "status");

-- CreateIndex
CREATE INDEX "government_schemes_patientId_idx" ON "government_schemes"("patientId");

-- CreateIndex
CREATE INDEX "government_schemes_beneficiaryId_idx" ON "government_schemes"("beneficiaryId");

-- CreateIndex
CREATE INDEX "government_schemes_schemeType_idx" ON "government_schemes"("schemeType");

-- CreateIndex
CREATE INDEX "government_schemes_cghsCardNumber_idx" ON "government_schemes"("cghsCardNumber");

-- CreateIndex
CREATE INDEX "government_schemes_echsCardNumber_idx" ON "government_schemes"("echsCardNumber");

-- CreateIndex
CREATE INDEX "government_schemes_esicIpNumber_idx" ON "government_schemes"("esicIpNumber");

-- CreateIndex
CREATE INDEX "government_schemes_pmjayFamilyId_idx" ON "government_schemes"("pmjayFamilyId");

-- CreateIndex
CREATE INDEX "government_schemes_cardNumber_idx" ON "government_schemes"("cardNumber");

-- CreateIndex
CREATE INDEX "government_schemes_isActive_idx" ON "government_schemes"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "government_schemes_tenantId_beneficiaryId_schemeType_key" ON "government_schemes"("tenantId", "beneficiaryId", "schemeType");

-- CreateIndex
CREATE UNIQUE INDEX "government_claims_claimNumber_key" ON "government_claims"("claimNumber");

-- CreateIndex
CREATE INDEX "government_claims_tenantId_idx" ON "government_claims"("tenantId");

-- CreateIndex
CREATE INDEX "government_claims_tenantId_status_idx" ON "government_claims"("tenantId", "status");

-- CreateIndex
CREATE INDEX "government_claims_governmentSchemeId_idx" ON "government_claims"("governmentSchemeId");

-- CreateIndex
CREATE INDEX "government_claims_schemeType_idx" ON "government_claims"("schemeType");

-- CreateIndex
CREATE INDEX "government_claims_patientId_idx" ON "government_claims"("patientId");

-- CreateIndex
CREATE INDEX "government_claims_admissionId_idx" ON "government_claims"("admissionId");

-- CreateIndex
CREATE INDEX "government_claims_invoiceId_idx" ON "government_claims"("invoiceId");

-- CreateIndex
CREATE INDEX "government_claims_claimNumber_idx" ON "government_claims"("claimNumber");

-- CreateIndex
CREATE INDEX "government_claims_status_idx" ON "government_claims"("status");

-- CreateIndex
CREATE INDEX "government_claims_claimType_idx" ON "government_claims"("claimType");

-- CreateIndex
CREATE INDEX "government_claims_claimSubmittedDate_idx" ON "government_claims"("claimSubmittedDate");

-- CreateIndex
CREATE INDEX "government_claims_claimSettledDate_idx" ON "government_claims"("claimSettledDate");

-- CreateIndex
CREATE INDEX "government_claims_preAuthNumber_idx" ON "government_claims"("preAuthNumber");

-- CreateIndex
CREATE INDEX "scheme_documents_tenantId_idx" ON "scheme_documents"("tenantId");

-- CreateIndex
CREATE INDEX "scheme_documents_governmentSchemeId_idx" ON "scheme_documents"("governmentSchemeId");

-- CreateIndex
CREATE INDEX "scheme_documents_governmentClaimId_idx" ON "scheme_documents"("governmentClaimId");

-- CreateIndex
CREATE INDEX "scheme_documents_documentType_idx" ON "scheme_documents"("documentType");

-- CreateIndex
CREATE INDEX "scheme_documents_isVerified_idx" ON "scheme_documents"("isVerified");

-- CreateIndex
CREATE INDEX "wards_tenantId_idx" ON "wards"("tenantId");

-- CreateIndex
CREATE INDEX "wards_tenantId_status_idx" ON "wards"("tenantId", "status");

-- CreateIndex
CREATE INDEX "wards_tenantId_wardType_idx" ON "wards"("tenantId", "wardType");

-- CreateIndex
CREATE INDEX "wards_tenantId_roomCategory_idx" ON "wards"("tenantId", "roomCategory");

-- CreateIndex
CREATE INDEX "wards_tenantId_isActive_idx" ON "wards"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "wards_wardCode_idx" ON "wards"("wardCode");

-- CreateIndex
CREATE UNIQUE INDEX "wards_tenantId_wardCode_key" ON "wards"("tenantId", "wardCode");

-- CreateIndex
CREATE INDEX "beds_tenantId_idx" ON "beds"("tenantId");

-- CreateIndex
CREATE INDEX "beds_tenantId_status_idx" ON "beds"("tenantId", "status");

-- CreateIndex
CREATE INDEX "beds_tenantId_wardId_idx" ON "beds"("tenantId", "wardId");

-- CreateIndex
CREATE INDEX "beds_tenantId_isOccupied_idx" ON "beds"("tenantId", "isOccupied");

-- CreateIndex
CREATE INDEX "beds_tenantId_isActive_idx" ON "beds"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "beds_tenantId_roomCategory_idx" ON "beds"("tenantId", "roomCategory");

-- CreateIndex
CREATE INDEX "beds_wardId_idx" ON "beds"("wardId");

-- CreateIndex
CREATE INDEX "beds_bedCode_idx" ON "beds"("bedCode");

-- CreateIndex
CREATE INDEX "beds_currentPatientId_idx" ON "beds"("currentPatientId");

-- CreateIndex
CREATE UNIQUE INDEX "beds_tenantId_bedCode_key" ON "beds"("tenantId", "bedCode");

-- CreateIndex
CREATE UNIQUE INDEX "admissions_admissionNumber_key" ON "admissions"("admissionNumber");

-- CreateIndex
CREATE INDEX "admissions_tenantId_idx" ON "admissions"("tenantId");

-- CreateIndex
CREATE INDEX "admissions_tenantId_status_idx" ON "admissions"("tenantId", "status");

-- CreateIndex
CREATE INDEX "admissions_tenantId_patientId_idx" ON "admissions"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "admissions_tenantId_admissionDate_idx" ON "admissions"("tenantId", "admissionDate");

-- CreateIndex
CREATE INDEX "admissions_tenantId_dischargeDate_idx" ON "admissions"("tenantId", "dischargeDate");

-- CreateIndex
CREATE INDEX "admissions_patientId_idx" ON "admissions"("patientId");

-- CreateIndex
CREATE INDEX "admissions_bedId_idx" ON "admissions"("bedId");

-- CreateIndex
CREATE INDEX "admissions_wardId_idx" ON "admissions"("wardId");

-- CreateIndex
CREATE INDEX "admissions_admissionNumber_idx" ON "admissions"("admissionNumber");

-- CreateIndex
CREATE INDEX "admissions_admittingDoctorId_idx" ON "admissions"("admittingDoctorId");

-- CreateIndex
CREATE INDEX "admissions_status_idx" ON "admissions"("status");

-- CreateIndex
CREATE INDEX "admissions_admissionDate_idx" ON "admissions"("admissionDate");

-- CreateIndex
CREATE UNIQUE INDEX "admissions_tenantId_admissionNumber_key" ON "admissions"("tenantId", "admissionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "attendant_passes_passNumber_key" ON "attendant_passes"("passNumber");

-- CreateIndex
CREATE INDEX "attendant_passes_tenantId_idx" ON "attendant_passes"("tenantId");

-- CreateIndex
CREATE INDEX "attendant_passes_tenantId_status_idx" ON "attendant_passes"("tenantId", "status");

-- CreateIndex
CREATE INDEX "attendant_passes_tenantId_admissionId_idx" ON "attendant_passes"("tenantId", "admissionId");

-- CreateIndex
CREATE INDEX "attendant_passes_tenantId_patientId_idx" ON "attendant_passes"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "attendant_passes_admissionId_idx" ON "attendant_passes"("admissionId");

-- CreateIndex
CREATE INDEX "attendant_passes_patientId_idx" ON "attendant_passes"("patientId");

-- CreateIndex
CREATE INDEX "attendant_passes_passNumber_idx" ON "attendant_passes"("passNumber");

-- CreateIndex
CREATE INDEX "attendant_passes_status_idx" ON "attendant_passes"("status");

-- CreateIndex
CREATE INDEX "attendant_passes_validFrom_validUntil_idx" ON "attendant_passes"("validFrom", "validUntil");

-- CreateIndex
CREATE INDEX "attendant_passes_attendantPhone_idx" ON "attendant_passes"("attendantPhone");

-- CreateIndex
CREATE UNIQUE INDEX "attendant_passes_tenantId_passNumber_key" ON "attendant_passes"("tenantId", "passNumber");

-- CreateIndex
CREATE UNIQUE INDEX "discharge_summaries_admissionId_key" ON "discharge_summaries"("admissionId");

-- CreateIndex
CREATE UNIQUE INDEX "discharge_summaries_summaryNumber_key" ON "discharge_summaries"("summaryNumber");

-- CreateIndex
CREATE INDEX "discharge_summaries_tenantId_idx" ON "discharge_summaries"("tenantId");

-- CreateIndex
CREATE INDEX "discharge_summaries_tenantId_admissionId_idx" ON "discharge_summaries"("tenantId", "admissionId");

-- CreateIndex
CREATE INDEX "discharge_summaries_tenantId_patientId_idx" ON "discharge_summaries"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "discharge_summaries_admissionId_idx" ON "discharge_summaries"("admissionId");

-- CreateIndex
CREATE INDEX "discharge_summaries_patientId_idx" ON "discharge_summaries"("patientId");

-- CreateIndex
CREATE INDEX "discharge_summaries_summaryNumber_idx" ON "discharge_summaries"("summaryNumber");

-- CreateIndex
CREATE INDEX "discharge_summaries_summaryDate_idx" ON "discharge_summaries"("summaryDate");

-- CreateIndex
CREATE INDEX "discharge_summaries_preparedBy_idx" ON "discharge_summaries"("preparedBy");

-- CreateIndex
CREATE UNIQUE INDEX "discharge_summaries_tenantId_summaryNumber_key" ON "discharge_summaries"("tenantId", "summaryNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ward_transfers_transferNumber_key" ON "ward_transfers"("transferNumber");

-- CreateIndex
CREATE INDEX "ward_transfers_tenantId_idx" ON "ward_transfers"("tenantId");

-- CreateIndex
CREATE INDEX "ward_transfers_tenantId_admissionId_idx" ON "ward_transfers"("tenantId", "admissionId");

-- CreateIndex
CREATE INDEX "ward_transfers_tenantId_patientId_idx" ON "ward_transfers"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "ward_transfers_tenantId_status_idx" ON "ward_transfers"("tenantId", "status");

-- CreateIndex
CREATE INDEX "ward_transfers_tenantId_transferDate_idx" ON "ward_transfers"("tenantId", "transferDate");

-- CreateIndex
CREATE INDEX "ward_transfers_admissionId_idx" ON "ward_transfers"("admissionId");

-- CreateIndex
CREATE INDEX "ward_transfers_patientId_idx" ON "ward_transfers"("patientId");

-- CreateIndex
CREATE INDEX "ward_transfers_fromWardId_idx" ON "ward_transfers"("fromWardId");

-- CreateIndex
CREATE INDEX "ward_transfers_toWardId_idx" ON "ward_transfers"("toWardId");

-- CreateIndex
CREATE INDEX "ward_transfers_transferNumber_idx" ON "ward_transfers"("transferNumber");

-- CreateIndex
CREATE INDEX "ward_transfers_status_idx" ON "ward_transfers"("status");

-- CreateIndex
CREATE INDEX "ward_transfers_transferDate_idx" ON "ward_transfers"("transferDate");

-- CreateIndex
CREATE UNIQUE INDEX "ward_transfers_tenantId_transferNumber_key" ON "ward_transfers"("tenantId", "transferNumber");

-- CreateIndex
CREATE UNIQUE INDEX "home_hospital_care_admissionId_key" ON "home_hospital_care"("admissionId");

-- CreateIndex
CREATE UNIQUE INDEX "home_hospital_care_careNumber_key" ON "home_hospital_care"("careNumber");

-- CreateIndex
CREATE INDEX "home_hospital_care_tenantId_idx" ON "home_hospital_care"("tenantId");

-- CreateIndex
CREATE INDEX "home_hospital_care_tenantId_admissionId_idx" ON "home_hospital_care"("tenantId", "admissionId");

-- CreateIndex
CREATE INDEX "home_hospital_care_tenantId_patientId_idx" ON "home_hospital_care"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "home_hospital_care_tenantId_status_idx" ON "home_hospital_care"("tenantId", "status");

-- CreateIndex
CREATE INDEX "home_hospital_care_tenantId_startDate_idx" ON "home_hospital_care"("tenantId", "startDate");

-- CreateIndex
CREATE INDEX "home_hospital_care_admissionId_idx" ON "home_hospital_care"("admissionId");

-- CreateIndex
CREATE INDEX "home_hospital_care_patientId_idx" ON "home_hospital_care"("patientId");

-- CreateIndex
CREATE INDEX "home_hospital_care_careNumber_idx" ON "home_hospital_care"("careNumber");

-- CreateIndex
CREATE INDEX "home_hospital_care_status_idx" ON "home_hospital_care"("status");

-- CreateIndex
CREATE INDEX "home_hospital_care_primaryDoctorId_idx" ON "home_hospital_care"("primaryDoctorId");

-- CreateIndex
CREATE INDEX "home_hospital_care_primaryNurseId_idx" ON "home_hospital_care"("primaryNurseId");

-- CreateIndex
CREATE INDEX "home_hospital_care_nextDoctorVisit_idx" ON "home_hospital_care"("nextDoctorVisit");

-- CreateIndex
CREATE INDEX "home_hospital_care_nextNurseVisit_idx" ON "home_hospital_care"("nextNurseVisit");

-- CreateIndex
CREATE UNIQUE INDEX "home_hospital_care_tenantId_careNumber_key" ON "home_hospital_care"("tenantId", "careNumber");

-- CreateIndex
CREATE UNIQUE INDEX "home_visits_visitNumber_key" ON "home_visits"("visitNumber");

-- CreateIndex
CREATE INDEX "home_visits_tenantId_idx" ON "home_visits"("tenantId");

-- CreateIndex
CREATE INDEX "home_visits_tenantId_homeHospitalCareId_idx" ON "home_visits"("tenantId", "homeHospitalCareId");

-- CreateIndex
CREATE INDEX "home_visits_tenantId_admissionId_idx" ON "home_visits"("tenantId", "admissionId");

-- CreateIndex
CREATE INDEX "home_visits_tenantId_patientId_idx" ON "home_visits"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "home_visits_tenantId_status_idx" ON "home_visits"("tenantId", "status");

-- CreateIndex
CREATE INDEX "home_visits_tenantId_visitDate_idx" ON "home_visits"("tenantId", "visitDate");

-- CreateIndex
CREATE INDEX "home_visits_homeHospitalCareId_idx" ON "home_visits"("homeHospitalCareId");

-- CreateIndex
CREATE INDEX "home_visits_admissionId_idx" ON "home_visits"("admissionId");

-- CreateIndex
CREATE INDEX "home_visits_patientId_idx" ON "home_visits"("patientId");

-- CreateIndex
CREATE INDEX "home_visits_visitNumber_idx" ON "home_visits"("visitNumber");

-- CreateIndex
CREATE INDEX "home_visits_status_idx" ON "home_visits"("status");

-- CreateIndex
CREATE INDEX "home_visits_visitDate_idx" ON "home_visits"("visitDate");

-- CreateIndex
CREATE INDEX "home_visits_primaryVisitorId_idx" ON "home_visits"("primaryVisitorId");

-- CreateIndex
CREATE INDEX "home_visits_scheduledDate_idx" ON "home_visits"("scheduledDate");

-- CreateIndex
CREATE UNIQUE INDEX "home_visits_tenantId_visitNumber_key" ON "home_visits"("tenantId", "visitNumber");

-- CreateIndex
CREATE INDEX "tpa_providers_tenantId_idx" ON "tpa_providers"("tenantId");

-- CreateIndex
CREATE INDEX "tpa_providers_tenantId_status_idx" ON "tpa_providers"("tenantId", "status");

-- CreateIndex
CREATE INDEX "tpa_providers_tenantId_isActive_idx" ON "tpa_providers"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "tpa_providers_code_idx" ON "tpa_providers"("code");

-- CreateIndex
CREATE INDEX "tpa_providers_isNetworkProvider_idx" ON "tpa_providers"("isNetworkProvider");

-- CreateIndex
CREATE UNIQUE INDEX "tpa_providers_tenantId_code_key" ON "tpa_providers"("tenantId", "code");

-- CreateIndex
CREATE INDEX "insurance_policies_tenantId_idx" ON "insurance_policies"("tenantId");

-- CreateIndex
CREATE INDEX "insurance_policies_tenantId_status_idx" ON "insurance_policies"("tenantId", "status");

-- CreateIndex
CREATE INDEX "insurance_policies_patientId_idx" ON "insurance_policies"("patientId");

-- CreateIndex
CREATE INDEX "insurance_policies_tenantId_patientId_idx" ON "insurance_policies"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "insurance_policies_policyNumber_idx" ON "insurance_policies"("policyNumber");

-- CreateIndex
CREATE INDEX "insurance_policies_tpaProviderId_idx" ON "insurance_policies"("tpaProviderId");

-- CreateIndex
CREATE INDEX "insurance_policies_policyType_idx" ON "insurance_policies"("policyType");

-- CreateIndex
CREATE INDEX "insurance_policies_isActive_idx" ON "insurance_policies"("isActive");

-- CreateIndex
CREATE INDEX "insurance_policies_policyEndDate_idx" ON "insurance_policies"("policyEndDate");

-- CreateIndex
CREATE INDEX "insurance_policies_isCorporatePolicy_idx" ON "insurance_policies"("isCorporatePolicy");

-- CreateIndex
CREATE INDEX "insurance_policies_corporateId_idx" ON "insurance_policies"("corporateId");

-- CreateIndex
CREATE UNIQUE INDEX "insurance_policies_tenantId_policyNumber_key" ON "insurance_policies"("tenantId", "policyNumber");

-- CreateIndex
CREATE UNIQUE INDEX "insurance_claims_claimNumber_key" ON "insurance_claims"("claimNumber");

-- CreateIndex
CREATE INDEX "insurance_claims_tenantId_idx" ON "insurance_claims"("tenantId");

-- CreateIndex
CREATE INDEX "insurance_claims_tenantId_status_idx" ON "insurance_claims"("tenantId", "status");

-- CreateIndex
CREATE INDEX "insurance_claims_policyId_idx" ON "insurance_claims"("policyId");

-- CreateIndex
CREATE INDEX "insurance_claims_tpaProviderId_idx" ON "insurance_claims"("tpaProviderId");

-- CreateIndex
CREATE INDEX "insurance_claims_patientId_idx" ON "insurance_claims"("patientId");

-- CreateIndex
CREATE INDEX "insurance_claims_claimNumber_idx" ON "insurance_claims"("claimNumber");

-- CreateIndex
CREATE INDEX "insurance_claims_tenantId_patientId_idx" ON "insurance_claims"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "insurance_claims_tenantId_claimNumber_idx" ON "insurance_claims"("tenantId", "claimNumber");

-- CreateIndex
CREATE INDEX "insurance_claims_status_idx" ON "insurance_claims"("status");

-- CreateIndex
CREATE INDEX "insurance_claims_claimType_idx" ON "insurance_claims"("claimType");

-- CreateIndex
CREATE INDEX "insurance_claims_admissionId_idx" ON "insurance_claims"("admissionId");

-- CreateIndex
CREATE INDEX "insurance_claims_appointmentId_idx" ON "insurance_claims"("appointmentId");

-- CreateIndex
CREATE INDEX "insurance_claims_invoiceId_idx" ON "insurance_claims"("invoiceId");

-- CreateIndex
CREATE INDEX "insurance_claims_preAuthNumber_idx" ON "insurance_claims"("preAuthNumber");

-- CreateIndex
CREATE INDEX "insurance_claims_claimSubmittedDate_idx" ON "insurance_claims"("claimSubmittedDate");

-- CreateIndex
CREATE INDEX "insurance_claims_claimSettledDate_idx" ON "insurance_claims"("claimSettledDate");

-- CreateIndex
CREATE INDEX "insurance_claims_isRejected_idx" ON "insurance_claims"("isRejected");

-- CreateIndex
CREATE INDEX "insurance_claims_isAppealed_idx" ON "insurance_claims"("isAppealed");

-- CreateIndex
CREATE INDEX "insurance_claims_priority_idx" ON "insurance_claims"("priority");

-- CreateIndex
CREATE INDEX "insurance_claims_slaBreached_idx" ON "insurance_claims"("slaBreached");

-- CreateIndex
CREATE INDEX "insurance_claims_slaDueDate_idx" ON "insurance_claims"("slaDueDate");

-- CreateIndex
CREATE UNIQUE INDEX "pre_authorizations_preAuthNumber_key" ON "pre_authorizations"("preAuthNumber");

-- CreateIndex
CREATE INDEX "pre_authorizations_tenantId_idx" ON "pre_authorizations"("tenantId");

-- CreateIndex
CREATE INDEX "pre_authorizations_tenantId_status_idx" ON "pre_authorizations"("tenantId", "status");

-- CreateIndex
CREATE INDEX "pre_authorizations_policyId_idx" ON "pre_authorizations"("policyId");

-- CreateIndex
CREATE INDEX "pre_authorizations_tpaProviderId_idx" ON "pre_authorizations"("tpaProviderId");

-- CreateIndex
CREATE INDEX "pre_authorizations_patientId_idx" ON "pre_authorizations"("patientId");

-- CreateIndex
CREATE INDEX "pre_authorizations_claimId_idx" ON "pre_authorizations"("claimId");

-- CreateIndex
CREATE INDEX "pre_authorizations_preAuthNumber_idx" ON "pre_authorizations"("preAuthNumber");

-- CreateIndex
CREATE INDEX "pre_authorizations_tenantId_patientId_idx" ON "pre_authorizations"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "pre_authorizations_status_idx" ON "pre_authorizations"("status");

-- CreateIndex
CREATE INDEX "pre_authorizations_preAuthType_idx" ON "pre_authorizations"("preAuthType");

-- CreateIndex
CREATE INDEX "pre_authorizations_validUntil_idx" ON "pre_authorizations"("validUntil");

-- CreateIndex
CREATE INDEX "pre_authorizations_isExpired_idx" ON "pre_authorizations"("isExpired");

-- CreateIndex
CREATE INDEX "pre_authorizations_requestedDate_idx" ON "pre_authorizations"("requestedDate");

-- CreateIndex
CREATE INDEX "pre_authorizations_approvedDate_idx" ON "pre_authorizations"("approvedDate");

-- CreateIndex
CREATE INDEX "insurance_claim_documents_tenantId_idx" ON "insurance_claim_documents"("tenantId");

-- CreateIndex
CREATE INDEX "insurance_claim_documents_claimId_idx" ON "insurance_claim_documents"("claimId");

-- CreateIndex
CREATE INDEX "insurance_claim_documents_tenantId_claimId_idx" ON "insurance_claim_documents"("tenantId", "claimId");

-- CreateIndex
CREATE INDEX "insurance_claim_documents_documentType_idx" ON "insurance_claim_documents"("documentType");

-- CreateIndex
CREATE INDEX "insurance_claim_documents_uploadedAt_idx" ON "insurance_claim_documents"("uploadedAt");

-- CreateIndex
CREATE INDEX "insurance_claim_documents_isVerified_idx" ON "insurance_claim_documents"("isVerified");

-- CreateIndex
CREATE INDEX "integrations_tenantId_idx" ON "integrations"("tenantId");

-- CreateIndex
CREATE INDEX "integrations_tenantId_category_idx" ON "integrations"("tenantId", "category");

-- CreateIndex
CREATE INDEX "integrations_tenantId_status_idx" ON "integrations"("tenantId", "status");

-- CreateIndex
CREATE INDEX "integrations_tenantId_isPrimary_idx" ON "integrations"("tenantId", "isPrimary");

-- CreateIndex
CREATE INDEX "integrations_tenantId_isEnabled_idx" ON "integrations"("tenantId", "isEnabled");

-- CreateIndex
CREATE INDEX "integrations_provider_idx" ON "integrations"("provider");

-- CreateIndex
CREATE INDEX "integrations_category_idx" ON "integrations"("category");

-- CreateIndex
CREATE INDEX "integrations_status_idx" ON "integrations"("status");

-- CreateIndex
CREATE INDEX "integrations_assignmentId_idx" ON "integrations"("assignmentId");

-- CreateIndex
CREATE INDEX "integrations_isOverride_idx" ON "integrations"("isOverride");

-- CreateIndex
CREATE INDEX "integrations_healthStatus_idx" ON "integrations"("healthStatus");

-- CreateIndex
CREATE UNIQUE INDEX "integrations_tenantId_provider_name_key" ON "integrations"("tenantId", "provider", "name");

-- CreateIndex
CREATE INDEX "integration_logs_tenantId_idx" ON "integration_logs"("tenantId");

-- CreateIndex
CREATE INDEX "integration_logs_tenantId_provider_idx" ON "integration_logs"("tenantId", "provider");

-- CreateIndex
CREATE INDEX "integration_logs_tenantId_category_idx" ON "integration_logs"("tenantId", "category");

-- CreateIndex
CREATE INDEX "integration_logs_tenantId_status_idx" ON "integration_logs"("tenantId", "status");

-- CreateIndex
CREATE INDEX "integration_logs_integrationId_idx" ON "integration_logs"("integrationId");

-- CreateIndex
CREATE INDEX "integration_logs_provider_idx" ON "integration_logs"("provider");

-- CreateIndex
CREATE INDEX "integration_logs_category_idx" ON "integration_logs"("category");

-- CreateIndex
CREATE INDEX "integration_logs_status_idx" ON "integration_logs"("status");

-- CreateIndex
CREATE INDEX "integration_logs_createdAt_idx" ON "integration_logs"("createdAt");

-- CreateIndex
CREATE INDEX "integration_logs_userId_idx" ON "integration_logs"("userId");

-- CreateIndex
CREATE INDEX "integration_logs_patientId_idx" ON "integration_logs"("patientId");

-- CreateIndex
CREATE INDEX "families_tenantId_idx" ON "families"("tenantId");

-- CreateIndex
CREATE INDEX "families_tenantId_status_idx" ON "families"("tenantId", "status");

-- CreateIndex
CREATE INDEX "families_familyHeadId_idx" ON "families"("familyHeadId");

-- CreateIndex
CREATE UNIQUE INDEX "families_tenantId_familyCode_key" ON "families"("tenantId", "familyCode");

-- CreateIndex
CREATE UNIQUE INDEX "patients_aadhaarNumber_key" ON "patients"("aadhaarNumber");

-- CreateIndex
CREATE UNIQUE INDEX "patients_abhaId_key" ON "patients"("abhaId");

-- CreateIndex
CREATE UNIQUE INDEX "patients_registrationNumber_key" ON "patients"("registrationNumber");

-- CreateIndex
CREATE INDEX "patients_tenantId_idx" ON "patients"("tenantId");

-- CreateIndex
CREATE INDEX "patients_tenantId_status_idx" ON "patients"("tenantId", "status");

-- CreateIndex
CREATE INDEX "patients_tenantId_patientType_idx" ON "patients"("tenantId", "patientType");

-- CreateIndex
CREATE INDEX "patients_aadhaarNumber_idx" ON "patients"("aadhaarNumber");

-- CreateIndex
CREATE INDEX "patients_abhaId_idx" ON "patients"("abhaId");

-- CreateIndex
CREATE INDEX "patients_phone_idx" ON "patients"("phone");

-- CreateIndex
CREATE INDEX "patients_email_idx" ON "patients"("email");

-- CreateIndex
CREATE INDEX "patients_familyId_idx" ON "patients"("familyId");

-- CreateIndex
CREATE INDEX "patients_registrationNumber_idx" ON "patients"("registrationNumber");

-- CreateIndex
CREATE INDEX "patients_dateOfBirth_idx" ON "patients"("dateOfBirth");

-- CreateIndex
CREATE INDEX "patients_firstName_lastName_idx" ON "patients"("firstName", "lastName");

-- CreateIndex
CREATE UNIQUE INDEX "patients_tenantId_registrationNumber_key" ON "patients"("tenantId", "registrationNumber");

-- CreateIndex
CREATE INDEX "patient_contacts_tenantId_idx" ON "patient_contacts"("tenantId");

-- CreateIndex
CREATE INDEX "patient_contacts_patientId_idx" ON "patient_contacts"("patientId");

-- CreateIndex
CREATE INDEX "patient_contacts_tenantId_patientId_idx" ON "patient_contacts"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "patient_contacts_phone_idx" ON "patient_contacts"("phone");

-- CreateIndex
CREATE INDEX "emergency_contacts_tenantId_idx" ON "emergency_contacts"("tenantId");

-- CreateIndex
CREATE INDEX "emergency_contacts_patientId_idx" ON "emergency_contacts"("patientId");

-- CreateIndex
CREATE INDEX "emergency_contacts_tenantId_patientId_idx" ON "emergency_contacts"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "emergency_contacts_priority_idx" ON "emergency_contacts"("priority");

-- CreateIndex
CREATE INDEX "emergency_contacts_phone_idx" ON "emergency_contacts"("phone");

-- CreateIndex
CREATE INDEX "patient_documents_tenantId_idx" ON "patient_documents"("tenantId");

-- CreateIndex
CREATE INDEX "patient_documents_patientId_idx" ON "patient_documents"("patientId");

-- CreateIndex
CREATE INDEX "patient_documents_tenantId_patientId_idx" ON "patient_documents"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "patient_documents_documentType_idx" ON "patient_documents"("documentType");

-- CreateIndex
CREATE INDEX "patient_documents_documentNumber_idx" ON "patient_documents"("documentNumber");

-- CreateIndex
CREATE INDEX "patient_documents_isVerified_idx" ON "patient_documents"("isVerified");

-- CreateIndex
CREATE INDEX "patient_documents_category_idx" ON "patient_documents"("category");

-- CreateIndex
CREATE INDEX "gst_configurations_tenantId_idx" ON "gst_configurations"("tenantId");

-- CreateIndex
CREATE INDEX "gst_configurations_tenantId_status_idx" ON "gst_configurations"("tenantId", "status");

-- CreateIndex
CREATE INDEX "gst_configurations_tenantId_isActive_idx" ON "gst_configurations"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "gst_configurations_tenantId_isDefault_idx" ON "gst_configurations"("tenantId", "isDefault");

-- CreateIndex
CREATE INDEX "gst_configurations_tenantGSTIN_idx" ON "gst_configurations"("tenantGSTIN");

-- CreateIndex
CREATE INDEX "gst_configurations_effectiveFrom_effectiveTo_idx" ON "gst_configurations"("effectiveFrom", "effectiveTo");

-- CreateIndex
CREATE UNIQUE INDEX "gst_configurations_tenantId_code_key" ON "gst_configurations"("tenantId", "code");

-- CreateIndex
CREATE INDEX "gst_reports_tenantId_idx" ON "gst_reports"("tenantId");

-- CreateIndex
CREATE INDEX "gst_reports_tenantId_status_idx" ON "gst_reports"("tenantId", "status");

-- CreateIndex
CREATE INDEX "gst_reports_tenantId_reportType_idx" ON "gst_reports"("tenantId", "reportType");

-- CreateIndex
CREATE INDEX "gst_reports_tenantId_financialYear_idx" ON "gst_reports"("tenantId", "financialYear");

-- CreateIndex
CREATE INDEX "gst_reports_tenantId_periodStart_periodEnd_idx" ON "gst_reports"("tenantId", "periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX "gst_reports_reportNumber_idx" ON "gst_reports"("reportNumber");

-- CreateIndex
CREATE INDEX "gst_reports_reportType_idx" ON "gst_reports"("reportType");

-- CreateIndex
CREATE INDEX "gst_reports_financialYear_idx" ON "gst_reports"("financialYear");

-- CreateIndex
CREATE INDEX "gst_reports_filingStatus_idx" ON "gst_reports"("filingStatus");

-- CreateIndex
CREATE INDEX "gst_reports_periodStart_periodEnd_idx" ON "gst_reports"("periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX "gst_reports_gstConfigurationId_idx" ON "gst_reports"("gstConfigurationId");

-- CreateIndex
CREATE UNIQUE INDEX "gst_reports_tenantId_reportNumber_key" ON "gst_reports"("tenantId", "reportNumber");

-- CreateIndex
CREATE INDEX "payments_tenantId_idx" ON "payments"("tenantId");

-- CreateIndex
CREATE INDEX "payments_tenantId_status_idx" ON "payments"("tenantId", "status");

-- CreateIndex
CREATE INDEX "payments_patientId_idx" ON "payments"("patientId");

-- CreateIndex
CREATE INDEX "payments_customerId_idx" ON "payments"("customerId");

-- CreateIndex
CREATE INDEX "payments_paymentNumber_idx" ON "payments"("paymentNumber");

-- CreateIndex
CREATE INDEX "payments_paymentDate_idx" ON "payments"("paymentDate");

-- CreateIndex
CREATE INDEX "payments_paymentMethod_idx" ON "payments"("paymentMethod");

-- CreateIndex
CREATE INDEX "payments_status_idx" ON "payments"("status");

-- CreateIndex
CREATE INDEX "payments_transactionId_idx" ON "payments"("transactionId");

-- CreateIndex
CREATE INDEX "payments_upiTransactionId_idx" ON "payments"("upiTransactionId");

-- CreateIndex
CREATE INDEX "payments_gatewayOrderId_idx" ON "payments"("gatewayOrderId");

-- CreateIndex
CREATE INDEX "payments_referenceId_idx" ON "payments"("referenceId");

-- CreateIndex
CREATE INDEX "payments_isReconciled_idx" ON "payments"("isReconciled");

-- CreateIndex
CREATE UNIQUE INDEX "payments_tenantId_paymentNumber_key" ON "payments"("tenantId", "paymentNumber");

-- CreateIndex
CREATE INDEX "advance_deposits_tenantId_idx" ON "advance_deposits"("tenantId");

-- CreateIndex
CREATE INDEX "advance_deposits_tenantId_status_idx" ON "advance_deposits"("tenantId", "status");

-- CreateIndex
CREATE INDEX "advance_deposits_patientId_idx" ON "advance_deposits"("patientId");

-- CreateIndex
CREATE INDEX "advance_deposits_depositNumber_idx" ON "advance_deposits"("depositNumber");

-- CreateIndex
CREATE INDEX "advance_deposits_depositDate_idx" ON "advance_deposits"("depositDate");

-- CreateIndex
CREATE INDEX "advance_deposits_status_idx" ON "advance_deposits"("status");

-- CreateIndex
CREATE INDEX "advance_deposits_validUntil_idx" ON "advance_deposits"("validUntil");

-- CreateIndex
CREATE UNIQUE INDEX "advance_deposits_tenantId_depositNumber_key" ON "advance_deposits"("tenantId", "depositNumber");

-- CreateIndex
CREATE INDEX "payment_gateways_tenantId_idx" ON "payment_gateways"("tenantId");

-- CreateIndex
CREATE INDEX "payment_gateways_tenantId_status_idx" ON "payment_gateways"("tenantId", "status");

-- CreateIndex
CREATE INDEX "payment_gateways_tenantId_isActive_idx" ON "payment_gateways"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "payment_gateways_tenantId_isDefault_idx" ON "payment_gateways"("tenantId", "isDefault");

-- CreateIndex
CREATE INDEX "payment_gateways_provider_idx" ON "payment_gateways"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "payment_gateways_tenantId_code_key" ON "payment_gateways"("tenantId", "code");

-- CreateIndex
CREATE INDEX "refunds_tenantId_idx" ON "refunds"("tenantId");

-- CreateIndex
CREATE INDEX "refunds_tenantId_status_idx" ON "refunds"("tenantId", "status");

-- CreateIndex
CREATE INDEX "refunds_patientId_idx" ON "refunds"("patientId");

-- CreateIndex
CREATE INDEX "refunds_customerId_idx" ON "refunds"("customerId");

-- CreateIndex
CREATE INDEX "refunds_refundNumber_idx" ON "refunds"("refundNumber");

-- CreateIndex
CREATE INDEX "refunds_refundDate_idx" ON "refunds"("refundDate");

-- CreateIndex
CREATE INDEX "refunds_status_idx" ON "refunds"("status");

-- CreateIndex
CREATE INDEX "refunds_originalPaymentId_idx" ON "refunds"("originalPaymentId");

-- CreateIndex
CREATE INDEX "refunds_transactionId_idx" ON "refunds"("transactionId");

-- CreateIndex
CREATE UNIQUE INDEX "refunds_tenantId_refundNumber_key" ON "refunds"("tenantId", "refundNumber");

-- CreateIndex
CREATE INDEX "medication_tenantId_idx" ON "medication"("tenantId");

-- CreateIndex
CREATE INDEX "medication_tenantId_isActive_idx" ON "medication"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "medication_tenantId_drugSchedule_idx" ON "medication"("tenantId", "drugSchedule");

-- CreateIndex
CREATE INDEX "medication_genericName_idx" ON "medication"("genericName");

-- CreateIndex
CREATE INDEX "medication_brandName_idx" ON "medication"("brandName");

-- CreateIndex
CREATE INDEX "medication_hsnCode_idx" ON "medication"("hsnCode");

-- CreateIndex
CREATE INDEX "medication_batch_tenantId_idx" ON "medication_batch"("tenantId");

-- CreateIndex
CREATE INDEX "medication_batch_tenantId_medicationId_idx" ON "medication_batch"("tenantId", "medicationId");

-- CreateIndex
CREATE INDEX "medication_batch_tenantId_expiryDate_idx" ON "medication_batch"("tenantId", "expiryDate");

-- CreateIndex
CREATE INDEX "medication_batch_batchNumber_idx" ON "medication_batch"("batchNumber");

-- CreateIndex
CREATE INDEX "medication_batch_expiryDate_idx" ON "medication_batch"("expiryDate");

-- CreateIndex
CREATE UNIQUE INDEX "medication_batch_tenantId_medicationId_batchNumber_key" ON "medication_batch"("tenantId", "medicationId", "batchNumber");

-- CreateIndex
CREATE INDEX "drug_interaction_tenantId_idx" ON "drug_interaction"("tenantId");

-- CreateIndex
CREATE INDEX "drug_interaction_tenantId_drugAId_idx" ON "drug_interaction"("tenantId", "drugAId");

-- CreateIndex
CREATE INDEX "drug_interaction_tenantId_drugBId_idx" ON "drug_interaction"("tenantId", "drugBId");

-- CreateIndex
CREATE INDEX "drug_interaction_severity_idx" ON "drug_interaction"("severity");

-- CreateIndex
CREATE UNIQUE INDEX "drug_interaction_tenantId_drugAId_drugBId_key" ON "drug_interaction"("tenantId", "drugAId", "drugBId");

-- CreateIndex
CREATE UNIQUE INDEX "pharmacy_order_orderNumber_key" ON "pharmacy_order"("orderNumber");

-- CreateIndex
CREATE INDEX "pharmacy_order_tenantId_idx" ON "pharmacy_order"("tenantId");

-- CreateIndex
CREATE INDEX "pharmacy_order_tenantId_status_idx" ON "pharmacy_order"("tenantId", "status");

-- CreateIndex
CREATE INDEX "pharmacy_order_tenantId_orderDate_idx" ON "pharmacy_order"("tenantId", "orderDate");

-- CreateIndex
CREATE INDEX "pharmacy_order_tenantId_patientId_idx" ON "pharmacy_order"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "pharmacy_order_tenantId_admissionId_idx" ON "pharmacy_order"("tenantId", "admissionId");

-- CreateIndex
CREATE INDEX "pharmacy_order_tenantId_orderType_idx" ON "pharmacy_order"("tenantId", "orderType");

-- CreateIndex
CREATE INDEX "pharmacy_order_orderNumber_idx" ON "pharmacy_order"("orderNumber");

-- CreateIndex
CREATE INDEX "pharmacy_order_prescriptionId_idx" ON "pharmacy_order"("prescriptionId");

-- CreateIndex
CREATE INDEX "pharmacy_order_admissionId_idx" ON "pharmacy_order"("admissionId");

-- CreateIndex
CREATE INDEX "pharmacy_order_invoiceId_idx" ON "pharmacy_order"("invoiceId");

-- CreateIndex
CREATE INDEX "pharmacy_order_item_tenantId_idx" ON "pharmacy_order_item"("tenantId");

-- CreateIndex
CREATE INDEX "pharmacy_order_item_tenantId_pharmacyOrderId_idx" ON "pharmacy_order_item"("tenantId", "pharmacyOrderId");

-- CreateIndex
CREATE INDEX "pharmacy_order_item_tenantId_medicationId_idx" ON "pharmacy_order_item"("tenantId", "medicationId");

-- CreateIndex
CREATE INDEX "pharmacy_order_item_medicationBatchId_idx" ON "pharmacy_order_item"("medicationBatchId");

-- CreateIndex
CREATE UNIQUE INDEX "stock_movement_movementNumber_key" ON "stock_movement"("movementNumber");

-- CreateIndex
CREATE INDEX "stock_movement_tenantId_idx" ON "stock_movement"("tenantId");

-- CreateIndex
CREATE INDEX "stock_movement_tenantId_medicationId_idx" ON "stock_movement"("tenantId", "medicationId");

-- CreateIndex
CREATE INDEX "stock_movement_tenantId_movementType_idx" ON "stock_movement"("tenantId", "movementType");

-- CreateIndex
CREATE INDEX "stock_movement_tenantId_movementDate_idx" ON "stock_movement"("tenantId", "movementDate");

-- CreateIndex
CREATE INDEX "stock_movement_medicationBatchId_idx" ON "stock_movement"("medicationBatchId");

-- CreateIndex
CREATE INDEX "stock_movement_movementNumber_idx" ON "stock_movement"("movementNumber");

-- CreateIndex
CREATE INDEX "prescription_item_tenantId_idx" ON "prescription_item"("tenantId");

-- CreateIndex
CREATE INDEX "prescription_item_tenantId_prescriptionId_idx" ON "prescription_item"("tenantId", "prescriptionId");

-- CreateIndex
CREATE INDEX "prescription_item_medicationId_idx" ON "prescription_item"("medicationId");

-- CreateIndex
CREATE UNIQUE INDEX "pharmacy_return_returnNumber_key" ON "pharmacy_return"("returnNumber");

-- CreateIndex
CREATE INDEX "pharmacy_return_tenantId_idx" ON "pharmacy_return"("tenantId");

-- CreateIndex
CREATE INDEX "pharmacy_return_tenantId_status_idx" ON "pharmacy_return"("tenantId", "status");

-- CreateIndex
CREATE INDEX "pharmacy_return_tenantId_returnDate_idx" ON "pharmacy_return"("tenantId", "returnDate");

-- CreateIndex
CREATE INDEX "pharmacy_return_tenantId_patientId_idx" ON "pharmacy_return"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "pharmacy_return_tenantId_admissionId_idx" ON "pharmacy_return"("tenantId", "admissionId");

-- CreateIndex
CREATE INDEX "pharmacy_return_pharmacyOrderId_idx" ON "pharmacy_return"("pharmacyOrderId");

-- CreateIndex
CREATE INDEX "pharmacy_return_returnNumber_idx" ON "pharmacy_return"("returnNumber");

-- CreateIndex
CREATE INDEX "pharmacy_return_admissionId_idx" ON "pharmacy_return"("admissionId");

-- CreateIndex
CREATE INDEX "pharmacy_return_item_tenantId_idx" ON "pharmacy_return_item"("tenantId");

-- CreateIndex
CREATE INDEX "pharmacy_return_item_tenantId_pharmacyReturnId_idx" ON "pharmacy_return_item"("tenantId", "pharmacyReturnId");

-- CreateIndex
CREATE INDEX "pharmacy_return_item_medicationId_idx" ON "pharmacy_return_item"("medicationId");

-- CreateIndex
CREATE INDEX "pharmacy_return_item_medicationBatchId_idx" ON "pharmacy_return_item"("medicationBatchId");

-- CreateIndex
CREATE INDEX "pharmacy_return_item_pharmacyOrderItemId_idx" ON "pharmacy_return_item"("pharmacyOrderItemId");

-- CreateIndex
CREATE INDEX "ward_stock_tenantId_idx" ON "ward_stock"("tenantId");

-- CreateIndex
CREATE INDEX "ward_stock_tenantId_wardId_idx" ON "ward_stock"("tenantId", "wardId");

-- CreateIndex
CREATE INDEX "ward_stock_tenantId_medicationId_idx" ON "ward_stock"("tenantId", "medicationId");

-- CreateIndex
CREATE INDEX "ward_stock_wardId_idx" ON "ward_stock"("wardId");

-- CreateIndex
CREATE INDEX "ward_stock_medicationId_idx" ON "ward_stock"("medicationId");

-- CreateIndex
CREATE INDEX "ward_stock_medicationBatchId_idx" ON "ward_stock"("medicationBatchId");

-- CreateIndex
CREATE UNIQUE INDEX "ward_stock_tenantId_wardId_medicationId_medicationBatchId_key" ON "ward_stock"("tenantId", "wardId", "medicationId", "medicationBatchId");

-- CreateIndex
CREATE UNIQUE INDEX "ward_stock_issue_issueNumber_key" ON "ward_stock_issue"("issueNumber");

-- CreateIndex
CREATE INDEX "ward_stock_issue_tenantId_idx" ON "ward_stock_issue"("tenantId");

-- CreateIndex
CREATE INDEX "ward_stock_issue_tenantId_wardStockId_idx" ON "ward_stock_issue"("tenantId", "wardStockId");

-- CreateIndex
CREATE INDEX "ward_stock_issue_tenantId_patientId_idx" ON "ward_stock_issue"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "ward_stock_issue_tenantId_admissionId_idx" ON "ward_stock_issue"("tenantId", "admissionId");

-- CreateIndex
CREATE INDEX "ward_stock_issue_tenantId_issueDate_idx" ON "ward_stock_issue"("tenantId", "issueDate");

-- CreateIndex
CREATE INDEX "ward_stock_issue_issueNumber_idx" ON "ward_stock_issue"("issueNumber");

-- CreateIndex
CREATE INDEX "ward_stock_issue_patientId_idx" ON "ward_stock_issue"("patientId");

-- CreateIndex
CREATE INDEX "ward_stock_issue_admissionId_idx" ON "ward_stock_issue"("admissionId");

-- CreateIndex
CREATE INDEX "ward_stock_issue_medicationId_idx" ON "ward_stock_issue"("medicationId");

-- CreateIndex
CREATE INDEX "ward_stock_issue_invoiceId_idx" ON "ward_stock_issue"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "ward_stock_replenishment_replenishmentNumber_key" ON "ward_stock_replenishment"("replenishmentNumber");

-- CreateIndex
CREATE INDEX "ward_stock_replenishment_tenantId_idx" ON "ward_stock_replenishment"("tenantId");

-- CreateIndex
CREATE INDEX "ward_stock_replenishment_tenantId_wardStockId_idx" ON "ward_stock_replenishment"("tenantId", "wardStockId");

-- CreateIndex
CREATE INDEX "ward_stock_replenishment_tenantId_status_idx" ON "ward_stock_replenishment"("tenantId", "status");

-- CreateIndex
CREATE INDEX "ward_stock_replenishment_tenantId_replenishmentDate_idx" ON "ward_stock_replenishment"("tenantId", "replenishmentDate");

-- CreateIndex
CREATE INDEX "ward_stock_replenishment_replenishmentNumber_idx" ON "ward_stock_replenishment"("replenishmentNumber");

-- CreateIndex
CREATE INDEX "ward_stock_replenishment_wardStockId_idx" ON "ward_stock_replenishment"("wardStockId");

-- CreateIndex
CREATE INDEX "ward_stock_replenishment_medicationId_idx" ON "ward_stock_replenishment"("medicationId");

-- CreateIndex
CREATE INDEX "service_categories_tenantId_idx" ON "service_categories"("tenantId");

-- CreateIndex
CREATE INDEX "service_categories_tenantId_status_idx" ON "service_categories"("tenantId", "status");

-- CreateIndex
CREATE INDEX "service_categories_parentCategoryId_idx" ON "service_categories"("parentCategoryId");

-- CreateIndex
CREATE INDEX "service_categories_code_idx" ON "service_categories"("code");

-- CreateIndex
CREATE UNIQUE INDEX "service_categories_tenantId_code_key" ON "service_categories"("tenantId", "code");

-- CreateIndex
CREATE INDEX "rate_lists_tenantId_idx" ON "rate_lists"("tenantId");

-- CreateIndex
CREATE INDEX "rate_lists_tenantId_status_idx" ON "rate_lists"("tenantId", "status");

-- CreateIndex
CREATE INDEX "rate_lists_tenantId_isActive_idx" ON "rate_lists"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "rate_lists_priority_idx" ON "rate_lists"("priority");

-- CreateIndex
CREATE INDEX "rate_lists_effectiveFrom_effectiveTo_idx" ON "rate_lists"("effectiveFrom", "effectiveTo");

-- CreateIndex
CREATE UNIQUE INDEX "rate_lists_tenantId_code_key" ON "rate_lists"("tenantId", "code");

-- CreateIndex
CREATE INDEX "rate_list_items_tenantId_idx" ON "rate_list_items"("tenantId");

-- CreateIndex
CREATE INDEX "rate_list_items_rateListId_idx" ON "rate_list_items"("rateListId");

-- CreateIndex
CREATE INDEX "rate_list_items_categoryId_idx" ON "rate_list_items"("categoryId");

-- CreateIndex
CREATE INDEX "rate_list_items_serviceCode_idx" ON "rate_list_items"("serviceCode");

-- CreateIndex
CREATE INDEX "rate_list_items_tenantId_serviceCode_idx" ON "rate_list_items"("tenantId", "serviceCode");

-- CreateIndex
CREATE UNIQUE INDEX "rate_list_items_tenantId_rateListId_serviceCode_key" ON "rate_list_items"("tenantId", "rateListId", "serviceCode");

-- CreateIndex
CREATE INDEX "pricing_rules_tenantId_idx" ON "pricing_rules"("tenantId");

-- CreateIndex
CREATE INDEX "pricing_rules_tenantId_status_idx" ON "pricing_rules"("tenantId", "status");

-- CreateIndex
CREATE INDEX "pricing_rules_tenantId_isActive_idx" ON "pricing_rules"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "pricing_rules_categoryId_idx" ON "pricing_rules"("categoryId");

-- CreateIndex
CREATE INDEX "pricing_rules_priority_idx" ON "pricing_rules"("priority");

-- CreateIndex
CREATE INDEX "pricing_rules_effectiveFrom_effectiveTo_idx" ON "pricing_rules"("effectiveFrom", "effectiveTo");

-- CreateIndex
CREATE UNIQUE INDEX "pricing_rules_tenantId_code_key" ON "pricing_rules"("tenantId", "code");

-- CreateIndex
CREATE INDEX "invoices_tenantId_idx" ON "invoices"("tenantId");

-- CreateIndex
CREATE INDEX "invoices_tenantId_status_idx" ON "invoices"("tenantId", "status");

-- CreateIndex
CREATE INDEX "invoices_tenantId_paymentStatus_idx" ON "invoices"("tenantId", "paymentStatus");

-- CreateIndex
CREATE INDEX "invoices_patientId_idx" ON "invoices"("patientId");

-- CreateIndex
CREATE INDEX "invoices_customerId_idx" ON "invoices"("customerId");

-- CreateIndex
CREATE INDEX "invoices_invoiceNumber_idx" ON "invoices"("invoiceNumber");

-- CreateIndex
CREATE INDEX "invoices_invoiceDate_idx" ON "invoices"("invoiceDate");

-- CreateIndex
CREATE INDEX "invoices_dueDate_idx" ON "invoices"("dueDate");

-- CreateIndex
CREATE INDEX "invoices_corporateId_idx" ON "invoices"("corporateId");

-- CreateIndex
CREATE INDEX "invoices_insurancePolicyId_idx" ON "invoices"("insurancePolicyId");

-- CreateIndex
CREATE INDEX "invoices_referenceId_idx" ON "invoices"("referenceId");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_tenantId_invoiceNumber_key" ON "invoices"("tenantId", "invoiceNumber");

-- CreateIndex
CREATE INDEX "invoice_line_items_tenantId_idx" ON "invoice_line_items"("tenantId");

-- CreateIndex
CREATE INDEX "invoice_line_items_invoiceId_idx" ON "invoice_line_items"("invoiceId");

-- CreateIndex
CREATE INDEX "invoice_line_items_categoryId_idx" ON "invoice_line_items"("categoryId");

-- CreateIndex
CREATE INDEX "invoice_line_items_serviceCode_idx" ON "invoice_line_items"("serviceCode");

-- CreateIndex
CREATE INDEX "invoice_payments_tenantId_idx" ON "invoice_payments"("tenantId");

-- CreateIndex
CREATE INDEX "invoice_payments_invoiceId_idx" ON "invoice_payments"("invoiceId");

-- CreateIndex
CREATE INDEX "invoice_payments_paymentDate_idx" ON "invoice_payments"("paymentDate");

-- CreateIndex
CREATE INDEX "invoice_payments_paymentMethod_idx" ON "invoice_payments"("paymentMethod");

-- CreateIndex
CREATE INDEX "invoice_payments_status_idx" ON "invoice_payments"("status");

-- CreateIndex
CREATE INDEX "invoice_payments_transactionId_idx" ON "invoice_payments"("transactionId");

-- CreateIndex
CREATE UNIQUE INDEX "invoice_payments_tenantId_paymentNumber_key" ON "invoice_payments"("tenantId", "paymentNumber");

-- CreateIndex
CREATE INDEX "referring_providers_tenantId_idx" ON "referring_providers"("tenantId");

-- CreateIndex
CREATE INDEX "referring_providers_tenantId_isActive_idx" ON "referring_providers"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "referring_providers_tenantId_specialization_idx" ON "referring_providers"("tenantId", "specialization");

-- CreateIndex
CREATE INDEX "referring_providers_phone_idx" ON "referring_providers"("phone");

-- CreateIndex
CREATE INDEX "referring_providers_email_idx" ON "referring_providers"("email");

-- CreateIndex
CREATE INDEX "referring_providers_accountStatus_idx" ON "referring_providers"("accountStatus");

-- CreateIndex
CREATE UNIQUE INDEX "referring_providers_tenantId_phone_key" ON "referring_providers"("tenantId", "phone");

-- CreateIndex
CREATE INDEX "referring_hospitals_tenantId_idx" ON "referring_hospitals"("tenantId");

-- CreateIndex
CREATE INDEX "referring_hospitals_tenantId_isActive_idx" ON "referring_hospitals"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "referring_hospitals_city_idx" ON "referring_hospitals"("city");

-- CreateIndex
CREATE INDEX "referring_hospitals_phone_idx" ON "referring_hospitals"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "referring_hospitals_tenantId_hospitalName_key" ON "referring_hospitals"("tenantId", "hospitalName");

-- CreateIndex
CREATE UNIQUE INDEX "referrals_referralNumber_key" ON "referrals"("referralNumber");

-- CreateIndex
CREATE INDEX "referrals_tenantId_idx" ON "referrals"("tenantId");

-- CreateIndex
CREATE INDEX "referrals_tenantId_referralDirection_idx" ON "referrals"("tenantId", "referralDirection");

-- CreateIndex
CREATE INDEX "referrals_tenantId_status_idx" ON "referrals"("tenantId", "status");

-- CreateIndex
CREATE INDEX "referrals_patientId_idx" ON "referrals"("patientId");

-- CreateIndex
CREATE INDEX "referrals_referringProviderId_idx" ON "referrals"("referringProviderId");

-- CreateIndex
CREATE INDEX "referrals_referringHospitalId_idx" ON "referrals"("referringHospitalId");

-- CreateIndex
CREATE INDEX "referrals_referredToHospitalId_idx" ON "referrals"("referredToHospitalId");

-- CreateIndex
CREATE INDEX "referrals_referralDate_idx" ON "referrals"("referralDate");

-- CreateIndex
CREATE INDEX "referrals_specialtyRequired_idx" ON "referrals"("specialtyRequired");

-- CreateIndex
CREATE INDEX "referrals_urgency_idx" ON "referrals"("urgency");

-- CreateIndex
CREATE INDEX "referrals_status_idx" ON "referrals"("status");

-- CreateIndex
CREATE UNIQUE INDEX "referrals_tenantId_referralNumber_key" ON "referrals"("tenantId", "referralNumber");

-- CreateIndex
CREATE INDEX "commission_rules_tenantId_idx" ON "commission_rules"("tenantId");

-- CreateIndex
CREATE INDEX "commission_rules_referringProviderId_idx" ON "commission_rules"("referringProviderId");

-- CreateIndex
CREATE INDEX "commission_rules_tenantId_ruleType_idx" ON "commission_rules"("tenantId", "ruleType");

-- CreateIndex
CREATE INDEX "commission_rules_effectiveFrom_effectiveTo_idx" ON "commission_rules"("effectiveFrom", "effectiveTo");

-- CreateIndex
CREATE INDEX "commission_rules_isActive_idx" ON "commission_rules"("isActive");

-- CreateIndex
CREATE INDEX "commission_ledger_tenantId_idx" ON "commission_ledger"("tenantId");

-- CreateIndex
CREATE INDEX "commission_ledger_referringProviderId_idx" ON "commission_ledger"("referringProviderId");

-- CreateIndex
CREATE INDEX "commission_ledger_tenantId_referringProviderId_idx" ON "commission_ledger"("tenantId", "referringProviderId");

-- CreateIndex
CREATE INDEX "commission_ledger_transactionDate_idx" ON "commission_ledger"("transactionDate");

-- CreateIndex
CREATE INDEX "commission_ledger_paymentStatus_idx" ON "commission_ledger"("paymentStatus");

-- CreateIndex
CREATE INDEX "commission_ledger_periodMonth_periodYear_idx" ON "commission_ledger"("periodMonth", "periodYear");

-- CreateIndex
CREATE INDEX "commission_ledger_referralId_idx" ON "commission_ledger"("referralId");

-- CreateIndex
CREATE INDEX "commission_ledger_invoiceId_idx" ON "commission_ledger"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "triages_triageNumber_key" ON "triages"("triageNumber");

-- CreateIndex
CREATE INDEX "triages_tenantId_idx" ON "triages"("tenantId");

-- CreateIndex
CREATE INDEX "triages_patientId_idx" ON "triages"("patientId");

-- CreateIndex
CREATE INDEX "triages_tenantId_patientId_idx" ON "triages"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "triages_triageNumber_idx" ON "triages"("triageNumber");

-- CreateIndex
CREATE INDEX "triages_triageDate_idx" ON "triages"("triageDate");

-- CreateIndex
CREATE INDEX "triages_status_idx" ON "triages"("status");

-- CreateIndex
CREATE INDEX "triages_disposition_idx" ON "triages"("disposition");

-- CreateIndex
CREATE INDEX "triages_assignedDoctorId_idx" ON "triages"("assignedDoctorId");

-- CreateIndex
CREATE INDEX "triages_triageNurseId_idx" ON "triages"("triageNurseId");

-- CreateIndex
CREATE INDEX "triage_vitals_tenantId_idx" ON "triage_vitals"("tenantId");

-- CreateIndex
CREATE INDEX "triage_vitals_triageId_idx" ON "triage_vitals"("triageId");

-- CreateIndex
CREATE INDEX "triage_vitals_patientId_idx" ON "triage_vitals"("patientId");

-- CreateIndex
CREATE INDEX "triage_vitals_measuredAt_idx" ON "triage_vitals"("measuredAt");

-- CreateIndex
CREATE INDEX "triage_notes_tenantId_idx" ON "triage_notes"("tenantId");

-- CreateIndex
CREATE INDEX "triage_notes_triageId_idx" ON "triage_notes"("triageId");

-- CreateIndex
CREATE INDEX "triage_notes_patientId_idx" ON "triage_notes"("patientId");

-- CreateIndex
CREATE INDEX "triage_notes_noteTime_idx" ON "triage_notes"("noteTime");

-- CreateIndex
CREATE INDEX "triage_notes_noteType_idx" ON "triage_notes"("noteType");

-- CreateIndex
CREATE INDEX "departments_tenantId_idx" ON "departments"("tenantId");

-- CreateIndex
CREATE INDEX "departments_tenantId_isActive_idx" ON "departments"("tenantId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "departments_tenantId_code_key" ON "departments"("tenantId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "staff_members_userId_key" ON "staff_members"("userId");

-- CreateIndex
CREATE INDEX "staff_members_tenantId_idx" ON "staff_members"("tenantId");

-- CreateIndex
CREATE INDEX "staff_members_tenantId_status_idx" ON "staff_members"("tenantId", "status");

-- CreateIndex
CREATE INDEX "staff_members_tenantId_category_idx" ON "staff_members"("tenantId", "category");

-- CreateIndex
CREATE INDEX "staff_members_tenantId_departmentId_idx" ON "staff_members"("tenantId", "departmentId");

-- CreateIndex
CREATE INDEX "staff_members_userId_idx" ON "staff_members"("userId");

-- CreateIndex
CREATE INDEX "staff_members_phone_idx" ON "staff_members"("phone");

-- CreateIndex
CREATE INDEX "staff_members_email_idx" ON "staff_members"("email");

-- CreateIndex
CREATE UNIQUE INDEX "staff_members_tenantId_employeeId_key" ON "staff_members"("tenantId", "employeeId");

-- CreateIndex
CREATE INDEX "shifts_tenantId_idx" ON "shifts"("tenantId");

-- CreateIndex
CREATE INDEX "shifts_tenantId_departmentId_idx" ON "shifts"("tenantId", "departmentId");

-- CreateIndex
CREATE INDEX "shifts_tenantId_isActive_idx" ON "shifts"("tenantId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "shifts_tenantId_code_key" ON "shifts"("tenantId", "code");

-- CreateIndex
CREATE INDEX "staff_shifts_tenantId_idx" ON "staff_shifts"("tenantId");

-- CreateIndex
CREATE INDEX "staff_shifts_staffMemberId_idx" ON "staff_shifts"("staffMemberId");

-- CreateIndex
CREATE INDEX "staff_shifts_shiftId_idx" ON "staff_shifts"("shiftId");

-- CreateIndex
CREATE INDEX "staff_shifts_tenantId_staffMemberId_idx" ON "staff_shifts"("tenantId", "staffMemberId");

-- CreateIndex
CREATE INDEX "staff_shifts_effectiveFrom_effectiveTo_idx" ON "staff_shifts"("effectiveFrom", "effectiveTo");

-- CreateIndex
CREATE INDEX "attendances_tenantId_idx" ON "attendances"("tenantId");

-- CreateIndex
CREATE INDEX "attendances_staffMemberId_idx" ON "attendances"("staffMemberId");

-- CreateIndex
CREATE INDEX "attendances_tenantId_staffMemberId_idx" ON "attendances"("tenantId", "staffMemberId");

-- CreateIndex
CREATE INDEX "attendances_tenantId_date_idx" ON "attendances"("tenantId", "date");

-- CreateIndex
CREATE INDEX "attendances_tenantId_status_idx" ON "attendances"("tenantId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "attendances_tenantId_staffMemberId_date_key" ON "attendances"("tenantId", "staffMemberId", "date");

-- CreateIndex
CREATE INDEX "leaves_tenantId_idx" ON "leaves"("tenantId");

-- CreateIndex
CREATE INDEX "leaves_staffMemberId_idx" ON "leaves"("staffMemberId");

-- CreateIndex
CREATE INDEX "leaves_tenantId_staffMemberId_idx" ON "leaves"("tenantId", "staffMemberId");

-- CreateIndex
CREATE INDEX "leaves_tenantId_status_idx" ON "leaves"("tenantId", "status");

-- CreateIndex
CREATE INDEX "leaves_tenantId_fromDate_toDate_idx" ON "leaves"("tenantId", "fromDate", "toDate");

-- CreateIndex
CREATE INDEX "leaves_leaveType_idx" ON "leaves"("leaveType");

-- CreateIndex
CREATE INDEX "payrolls_tenantId_idx" ON "payrolls"("tenantId");

-- CreateIndex
CREATE INDEX "payrolls_staffMemberId_idx" ON "payrolls"("staffMemberId");

-- CreateIndex
CREATE INDEX "payrolls_tenantId_staffMemberId_idx" ON "payrolls"("tenantId", "staffMemberId");

-- CreateIndex
CREATE INDEX "payrolls_tenantId_month_year_idx" ON "payrolls"("tenantId", "month", "year");

-- CreateIndex
CREATE INDEX "payrolls_tenantId_status_idx" ON "payrolls"("tenantId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "payrolls_tenantId_staffMemberId_month_year_key" ON "payrolls"("tenantId", "staffMemberId", "month", "year");

-- CreateIndex
CREATE INDEX "operation_theaters_tenantId_idx" ON "operation_theaters"("tenantId");

-- CreateIndex
CREATE INDEX "operation_theaters_tenantId_status_idx" ON "operation_theaters"("tenantId", "status");

-- CreateIndex
CREATE INDEX "operation_theaters_tenantId_otType_idx" ON "operation_theaters"("tenantId", "otType");

-- CreateIndex
CREATE INDEX "operation_theaters_tenantId_isActive_idx" ON "operation_theaters"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "operation_theaters_tenantId_isOccupied_idx" ON "operation_theaters"("tenantId", "isOccupied");

-- CreateIndex
CREATE INDEX "operation_theaters_otCode_idx" ON "operation_theaters"("otCode");

-- CreateIndex
CREATE UNIQUE INDEX "operation_theaters_tenantId_otCode_key" ON "operation_theaters"("tenantId", "otCode");

-- CreateIndex
CREATE UNIQUE INDEX "surgeries_surgeryNumber_key" ON "surgeries"("surgeryNumber");

-- CreateIndex
CREATE INDEX "surgeries_tenantId_idx" ON "surgeries"("tenantId");

-- CreateIndex
CREATE INDEX "surgeries_tenantId_status_idx" ON "surgeries"("tenantId", "status");

-- CreateIndex
CREATE INDEX "surgeries_tenantId_patientId_idx" ON "surgeries"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "surgeries_tenantId_surgeryDate_idx" ON "surgeries"("tenantId", "surgeryDate");

-- CreateIndex
CREATE INDEX "surgeries_tenantId_surgeryType_idx" ON "surgeries"("tenantId", "surgeryType");

-- CreateIndex
CREATE INDEX "surgeries_patientId_idx" ON "surgeries"("patientId");

-- CreateIndex
CREATE INDEX "surgeries_otId_idx" ON "surgeries"("otId");

-- CreateIndex
CREATE INDEX "surgeries_admissionId_idx" ON "surgeries"("admissionId");

-- CreateIndex
CREATE INDEX "surgeries_surgeryNumber_idx" ON "surgeries"("surgeryNumber");

-- CreateIndex
CREATE INDEX "surgeries_surgeryDate_idx" ON "surgeries"("surgeryDate");

-- CreateIndex
CREATE INDEX "surgeries_status_idx" ON "surgeries"("status");

-- CreateIndex
CREATE INDEX "surgeries_anesthetistId_idx" ON "surgeries"("anesthetistId");

-- CreateIndex
CREATE UNIQUE INDEX "surgeries_tenantId_surgeryNumber_key" ON "surgeries"("tenantId", "surgeryNumber");

-- CreateIndex
CREATE UNIQUE INDEX "surgery_schedules_scheduleNumber_key" ON "surgery_schedules"("scheduleNumber");

-- CreateIndex
CREATE INDEX "surgery_schedules_tenantId_idx" ON "surgery_schedules"("tenantId");

-- CreateIndex
CREATE INDEX "surgery_schedules_tenantId_status_idx" ON "surgery_schedules"("tenantId", "status");

-- CreateIndex
CREATE INDEX "surgery_schedules_tenantId_otId_idx" ON "surgery_schedules"("tenantId", "otId");

-- CreateIndex
CREATE INDEX "surgery_schedules_tenantId_scheduleDate_idx" ON "surgery_schedules"("tenantId", "scheduleDate");

-- CreateIndex
CREATE INDEX "surgery_schedules_tenantId_patientId_idx" ON "surgery_schedules"("tenantId", "patientId");

-- CreateIndex
CREATE INDEX "surgery_schedules_otId_idx" ON "surgery_schedules"("otId");

-- CreateIndex
CREATE INDEX "surgery_schedules_surgeryId_idx" ON "surgery_schedules"("surgeryId");

-- CreateIndex
CREATE INDEX "surgery_schedules_patientId_idx" ON "surgery_schedules"("patientId");

-- CreateIndex
CREATE INDEX "surgery_schedules_surgeonId_idx" ON "surgery_schedules"("surgeonId");

-- CreateIndex
CREATE INDEX "surgery_schedules_scheduleNumber_idx" ON "surgery_schedules"("scheduleNumber");

-- CreateIndex
CREATE INDEX "surgery_schedules_scheduleDate_idx" ON "surgery_schedules"("scheduleDate");

-- CreateIndex
CREATE INDEX "surgery_schedules_status_idx" ON "surgery_schedules"("status");

-- CreateIndex
CREATE UNIQUE INDEX "surgery_schedules_tenantId_scheduleNumber_key" ON "surgery_schedules"("tenantId", "scheduleNumber");

-- CreateIndex
CREATE INDEX "surgery_team_tenantId_idx" ON "surgery_team"("tenantId");

-- CreateIndex
CREATE INDEX "surgery_team_tenantId_surgeryId_idx" ON "surgery_team"("tenantId", "surgeryId");

-- CreateIndex
CREATE INDEX "surgery_team_tenantId_staffId_idx" ON "surgery_team"("tenantId", "staffId");

-- CreateIndex
CREATE INDEX "surgery_team_surgeryId_idx" ON "surgery_team"("surgeryId");

-- CreateIndex
CREATE INDEX "surgery_team_staffId_idx" ON "surgery_team"("staffId");

-- CreateIndex
CREATE INDEX "surgery_team_role_idx" ON "surgery_team"("role");

-- CreateIndex
CREATE INDEX "surgery_team_status_idx" ON "surgery_team"("status");

-- CreateIndex
CREATE INDEX "surgery_consumables_tenantId_idx" ON "surgery_consumables"("tenantId");

-- CreateIndex
CREATE INDEX "surgery_consumables_tenantId_surgeryId_idx" ON "surgery_consumables"("tenantId", "surgeryId");

-- CreateIndex
CREATE INDEX "surgery_consumables_tenantId_consumableId_idx" ON "surgery_consumables"("tenantId", "consumableId");

-- CreateIndex
CREATE INDEX "surgery_consumables_tenantId_category_idx" ON "surgery_consumables"("tenantId", "category");

-- CreateIndex
CREATE INDEX "surgery_consumables_surgeryId_idx" ON "surgery_consumables"("surgeryId");

-- CreateIndex
CREATE INDEX "surgery_consumables_consumableId_idx" ON "surgery_consumables"("consumableId");

-- CreateIndex
CREATE INDEX "surgery_consumables_category_idx" ON "surgery_consumables"("category");

-- CreateIndex
CREATE INDEX "surgery_consumables_batchNumber_idx" ON "surgery_consumables"("batchNumber");

-- CreateIndex
CREATE INDEX "surgery_consumables_serialNumber_idx" ON "surgery_consumables"("serialNumber");

-- CreateIndex
CREATE INDEX "surgery_consumables_status_idx" ON "surgery_consumables"("status");

-- CreateIndex
CREATE INDEX "surveys_tenantId_idx" ON "surveys"("tenantId");

-- CreateIndex
CREATE INDEX "surveys_tenantId_isActive_idx" ON "surveys"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "surveys_tenantId_surveyType_idx" ON "surveys"("tenantId", "surveyType");

-- CreateIndex
CREATE INDEX "surveys_tenantId_status_idx" ON "surveys"("tenantId", "status");

-- CreateIndex
CREATE INDEX "surveys_surveyType_idx" ON "surveys"("surveyType");

-- CreateIndex
CREATE INDEX "surveys_isActive_idx" ON "surveys"("isActive");

-- CreateIndex
CREATE INDEX "surveys_status_idx" ON "surveys"("status");

-- CreateIndex
CREATE INDEX "surveys_departmentId_idx" ON "surveys"("departmentId");

-- CreateIndex
CREATE INDEX "surveys_doctorId_idx" ON "surveys"("doctorId");

-- CreateIndex
CREATE INDEX "surveys_startDate_idx" ON "surveys"("startDate");

-- CreateIndex
CREATE INDEX "surveys_endDate_idx" ON "surveys"("endDate");

-- CreateIndex
CREATE UNIQUE INDEX "surveys_tenantId_code_key" ON "surveys"("tenantId", "code");

-- CreateIndex
CREATE INDEX "survey_questions_tenantId_idx" ON "survey_questions"("tenantId");

-- CreateIndex
CREATE INDEX "survey_questions_surveyId_idx" ON "survey_questions"("surveyId");

-- CreateIndex
CREATE INDEX "survey_questions_surveyId_displayOrder_idx" ON "survey_questions"("surveyId", "displayOrder");

-- CreateIndex
CREATE INDEX "survey_questions_questionType_idx" ON "survey_questions"("questionType");

-- CreateIndex
CREATE UNIQUE INDEX "survey_responses_responseToken_key" ON "survey_responses"("responseToken");

-- CreateIndex
CREATE INDEX "survey_responses_tenantId_idx" ON "survey_responses"("tenantId");

-- CreateIndex
CREATE INDEX "survey_responses_surveyId_idx" ON "survey_responses"("surveyId");

-- CreateIndex
CREATE INDEX "survey_responses_tenantId_surveyId_idx" ON "survey_responses"("tenantId", "surveyId");

-- CreateIndex
CREATE INDEX "survey_responses_patientId_idx" ON "survey_responses"("patientId");

-- CreateIndex
CREATE INDEX "survey_responses_userId_idx" ON "survey_responses"("userId");

-- CreateIndex
CREATE INDEX "survey_responses_isCompleted_idx" ON "survey_responses"("isCompleted");

-- CreateIndex
CREATE INDEX "survey_responses_startedAt_idx" ON "survey_responses"("startedAt");

-- CreateIndex
CREATE INDEX "survey_responses_completedAt_idx" ON "survey_responses"("completedAt");

-- CreateIndex
CREATE INDEX "survey_responses_appointmentId_idx" ON "survey_responses"("appointmentId");

-- CreateIndex
CREATE INDEX "survey_responses_admissionId_idx" ON "survey_responses"("admissionId");

-- CreateIndex
CREATE INDEX "survey_answers_tenantId_idx" ON "survey_answers"("tenantId");

-- CreateIndex
CREATE INDEX "survey_answers_responseId_idx" ON "survey_answers"("responseId");

-- CreateIndex
CREATE INDEX "survey_answers_questionId_idx" ON "survey_answers"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "survey_answers_responseId_questionId_key" ON "survey_answers"("responseId", "questionId");

-- CreateIndex
CREATE INDEX "nps_scores_tenantId_idx" ON "nps_scores"("tenantId");

-- CreateIndex
CREATE INDEX "nps_scores_tenantId_category_idx" ON "nps_scores"("tenantId", "category");

-- CreateIndex
CREATE INDEX "nps_scores_tenantId_surveyType_idx" ON "nps_scores"("tenantId", "surveyType");

-- CreateIndex
CREATE INDEX "nps_scores_patientId_idx" ON "nps_scores"("patientId");

-- CreateIndex
CREATE INDEX "nps_scores_score_idx" ON "nps_scores"("score");

-- CreateIndex
CREATE INDEX "nps_scores_category_idx" ON "nps_scores"("category");

-- CreateIndex
CREATE INDEX "nps_scores_surveyType_idx" ON "nps_scores"("surveyType");

-- CreateIndex
CREATE INDEX "nps_scores_surveyId_idx" ON "nps_scores"("surveyId");

-- CreateIndex
CREATE INDEX "nps_scores_appointmentId_idx" ON "nps_scores"("appointmentId");

-- CreateIndex
CREATE INDEX "nps_scores_admissionId_idx" ON "nps_scores"("admissionId");

-- CreateIndex
CREATE INDEX "nps_scores_doctorId_idx" ON "nps_scores"("doctorId");

-- CreateIndex
CREATE INDEX "nps_scores_departmentId_idx" ON "nps_scores"("departmentId");

-- CreateIndex
CREATE INDEX "nps_scores_createdAt_idx" ON "nps_scores"("createdAt");

-- CreateIndex
CREATE INDEX "nps_scores_isResolved_idx" ON "nps_scores"("isResolved");

-- CreateIndex
CREATE INDEX "doctor_ratings_tenantId_idx" ON "doctor_ratings"("tenantId");

-- CreateIndex
CREATE INDEX "doctor_ratings_tenantId_doctorId_idx" ON "doctor_ratings"("tenantId", "doctorId");

-- CreateIndex
CREATE INDEX "doctor_ratings_doctorId_idx" ON "doctor_ratings"("doctorId");

-- CreateIndex
CREATE INDEX "doctor_ratings_patientId_idx" ON "doctor_ratings"("patientId");

-- CreateIndex
CREATE INDEX "doctor_ratings_overallRating_idx" ON "doctor_ratings"("overallRating");

-- CreateIndex
CREATE INDEX "doctor_ratings_appointmentId_idx" ON "doctor_ratings"("appointmentId");

-- CreateIndex
CREATE INDEX "doctor_ratings_admissionId_idx" ON "doctor_ratings"("admissionId");

-- CreateIndex
CREATE INDEX "doctor_ratings_visitType_idx" ON "doctor_ratings"("visitType");

-- CreateIndex
CREATE INDEX "doctor_ratings_isPublic_idx" ON "doctor_ratings"("isPublic");

-- CreateIndex
CREATE INDEX "doctor_ratings_isApproved_idx" ON "doctor_ratings"("isApproved");

-- CreateIndex
CREATE INDEX "doctor_ratings_isVerified_idx" ON "doctor_ratings"("isVerified");

-- CreateIndex
CREATE INDEX "doctor_ratings_isFlagged_idx" ON "doctor_ratings"("isFlagged");

-- CreateIndex
CREATE INDEX "doctor_ratings_createdAt_idx" ON "doctor_ratings"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "complaints_complaintNumber_key" ON "complaints"("complaintNumber");

-- CreateIndex
CREATE INDEX "complaints_tenantId_idx" ON "complaints"("tenantId");

-- CreateIndex
CREATE INDEX "complaints_tenantId_status_idx" ON "complaints"("tenantId", "status");

-- CreateIndex
CREATE INDEX "complaints_tenantId_category_idx" ON "complaints"("tenantId", "category");

-- CreateIndex
CREATE INDEX "complaints_tenantId_severity_idx" ON "complaints"("tenantId", "severity");

-- CreateIndex
CREATE INDEX "complaints_complaintNumber_idx" ON "complaints"("complaintNumber");

-- CreateIndex
CREATE INDEX "complaints_patientId_idx" ON "complaints"("patientId");

-- CreateIndex
CREATE INDEX "complaints_userId_idx" ON "complaints"("userId");

-- CreateIndex
CREATE INDEX "complaints_status_idx" ON "complaints"("status");

-- CreateIndex
CREATE INDEX "complaints_category_idx" ON "complaints"("category");

-- CreateIndex
CREATE INDEX "complaints_severity_idx" ON "complaints"("severity");

-- CreateIndex
CREATE INDEX "complaints_priority_idx" ON "complaints"("priority");

-- CreateIndex
CREATE INDEX "complaints_assignedTo_idx" ON "complaints"("assignedTo");

-- CreateIndex
CREATE INDEX "complaints_appointmentId_idx" ON "complaints"("appointmentId");

-- CreateIndex
CREATE INDEX "complaints_admissionId_idx" ON "complaints"("admissionId");

-- CreateIndex
CREATE INDEX "complaints_invoiceId_idx" ON "complaints"("invoiceId");

-- CreateIndex
CREATE INDEX "complaints_departmentId_idx" ON "complaints"("departmentId");

-- CreateIndex
CREATE INDEX "complaints_doctorId_idx" ON "complaints"("doctorId");

-- CreateIndex
CREATE INDEX "complaints_staffId_idx" ON "complaints"("staffId");

-- CreateIndex
CREATE INDEX "complaints_slaDueDate_idx" ON "complaints"("slaDueDate");

-- CreateIndex
CREATE INDEX "complaints_isSLABreached_idx" ON "complaints"("isSLABreached");

-- CreateIndex
CREATE INDEX "complaints_isEscalated_idx" ON "complaints"("isEscalated");

-- CreateIndex
CREATE INDEX "complaints_createdAt_idx" ON "complaints"("createdAt");

-- CreateIndex
CREATE INDEX "complaints_resolvedAt_idx" ON "complaints"("resolvedAt");

-- CreateIndex
CREATE INDEX "complaint_activities_tenantId_idx" ON "complaint_activities"("tenantId");

-- CreateIndex
CREATE INDEX "complaint_activities_complaintId_idx" ON "complaint_activities"("complaintId");

-- CreateIndex
CREATE INDEX "complaint_activities_complaintId_createdAt_idx" ON "complaint_activities"("complaintId", "createdAt");

-- CreateIndex
CREATE INDEX "complaint_activities_activityType_idx" ON "complaint_activities"("activityType");

-- CreateIndex
CREATE INDEX "complaint_activities_performedBy_idx" ON "complaint_activities"("performedBy");

-- AddForeignKey
ALTER TABLE "ambulances" ADD CONSTRAINT "ambulances_primaryDriverId_fkey" FOREIGN KEY ("primaryDriverId") REFERENCES "staff_members"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ambulance_trips" ADD CONSTRAINT "ambulance_trips_ambulanceId_fkey" FOREIGN KEY ("ambulanceId") REFERENCES "ambulances"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ambulance_trips" ADD CONSTRAINT "ambulance_trips_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "staff_members"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_appointmentTypeId_fkey" FOREIGN KEY ("appointmentTypeId") REFERENCES "appointment_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_queueTokenId_fkey" FOREIGN KEY ("queueTokenId") REFERENCES "queue_tokens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultation_notes" ADD CONSTRAINT "consultation_notes_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telehealth_sessions" ADD CONSTRAINT "telehealth_sessions_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vitals" ADD CONSTRAINT "vitals_medicalRecordId_fkey" FOREIGN KEY ("medicalRecordId") REFERENCES "medical_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnoses" ADD CONSTRAINT "diagnoses_medicalRecordId_fkey" FOREIGN KEY ("medicalRecordId") REFERENCES "medical_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_medicalRecordId_fkey" FOREIGN KEY ("medicalRecordId") REFERENCES "medical_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_medicalRecordId_fkey" FOREIGN KEY ("medicalRecordId") REFERENCES "medical_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "progress_notes" ADD CONSTRAINT "progress_notes_medicalRecordId_fkey" FOREIGN KEY ("medicalRecordId") REFERENCES "medical_records"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consent_audit_logs" ADD CONSTRAINT "consent_audit_logs_digitalConsentId_fkey" FOREIGN KEY ("digitalConsentId") REFERENCES "digital_consents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consumable_movement" ADD CONSTRAINT "consumable_movement_consumableId_fkey" FOREIGN KEY ("consumableId") REFERENCES "consumables"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "department_consumable_stock" ADD CONSTRAINT "department_consumable_stock_consumableId_fkey" FOREIGN KEY ("consumableId") REFERENCES "consumables"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "surgery_consumable" ADD CONSTRAINT "surgery_consumable_consumableId_fkey" FOREIGN KEY ("consumableId") REFERENCES "consumables"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_maintenance" ADD CONSTRAINT "asset_maintenance_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corporate_employees" ADD CONSTRAINT "corporate_employees_corporateId_fkey" FOREIGN KEY ("corporateId") REFERENCES "corporate_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corporate_invoices" ADD CONSTRAINT "corporate_invoices_corporateId_fkey" FOREIGN KEY ("corporateId") REFERENCES "corporate_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corporate_invoice_line_items" ADD CONSTRAINT "corporate_invoice_line_items_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "corporate_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "corporate_invoice_payments" ADD CONSTRAINT "corporate_invoice_payments_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "corporate_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "government_claims" ADD CONSTRAINT "government_claims_governmentSchemeId_fkey" FOREIGN KEY ("governmentSchemeId") REFERENCES "government_schemes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "beds" ADD CONSTRAINT "beds_wardId_fkey" FOREIGN KEY ("wardId") REFERENCES "wards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admissions" ADD CONSTRAINT "admissions_bedId_fkey" FOREIGN KEY ("bedId") REFERENCES "beds"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendant_passes" ADD CONSTRAINT "attendant_passes_admissionId_fkey" FOREIGN KEY ("admissionId") REFERENCES "admissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discharge_summaries" ADD CONSTRAINT "discharge_summaries_admissionId_fkey" FOREIGN KEY ("admissionId") REFERENCES "admissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ward_transfers" ADD CONSTRAINT "ward_transfers_admissionId_fkey" FOREIGN KEY ("admissionId") REFERENCES "admissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ward_transfers" ADD CONSTRAINT "ward_transfers_fromWardId_fkey" FOREIGN KEY ("fromWardId") REFERENCES "wards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ward_transfers" ADD CONSTRAINT "ward_transfers_toWardId_fkey" FOREIGN KEY ("toWardId") REFERENCES "wards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_hospital_care" ADD CONSTRAINT "home_hospital_care_admissionId_fkey" FOREIGN KEY ("admissionId") REFERENCES "admissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_visits" ADD CONSTRAINT "home_visits_homeHospitalCareId_fkey" FOREIGN KEY ("homeHospitalCareId") REFERENCES "home_hospital_care"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurance_policies" ADD CONSTRAINT "insurance_policies_tpaProviderId_fkey" FOREIGN KEY ("tpaProviderId") REFERENCES "tpa_providers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurance_claims" ADD CONSTRAINT "insurance_claims_policyId_fkey" FOREIGN KEY ("policyId") REFERENCES "insurance_policies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurance_claims" ADD CONSTRAINT "insurance_claims_tpaProviderId_fkey" FOREIGN KEY ("tpaProviderId") REFERENCES "tpa_providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_logs" ADD CONSTRAINT "integration_logs_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "integrations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patients" ADD CONSTRAINT "patients_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "families"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_contacts" ADD CONSTRAINT "patient_contacts_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emergency_contacts" ADD CONSTRAINT "emergency_contacts_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_documents" ADD CONSTRAINT "patient_documents_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gst_reports" ADD CONSTRAINT "gst_reports_gstConfigurationId_fkey" FOREIGN KEY ("gstConfigurationId") REFERENCES "gst_configurations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medication" ADD CONSTRAINT "medication_genericEquivalentId_fkey" FOREIGN KEY ("genericEquivalentId") REFERENCES "medication"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medication_batch" ADD CONSTRAINT "medication_batch_medicationId_fkey" FOREIGN KEY ("medicationId") REFERENCES "medication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drug_interaction" ADD CONSTRAINT "drug_interaction_drugAId_fkey" FOREIGN KEY ("drugAId") REFERENCES "medication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drug_interaction" ADD CONSTRAINT "drug_interaction_drugBId_fkey" FOREIGN KEY ("drugBId") REFERENCES "medication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_order_item" ADD CONSTRAINT "pharmacy_order_item_pharmacyOrderId_fkey" FOREIGN KEY ("pharmacyOrderId") REFERENCES "pharmacy_order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_order_item" ADD CONSTRAINT "pharmacy_order_item_medicationId_fkey" FOREIGN KEY ("medicationId") REFERENCES "medication"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_order_item" ADD CONSTRAINT "pharmacy_order_item_medicationBatchId_fkey" FOREIGN KEY ("medicationBatchId") REFERENCES "medication_batch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movement" ADD CONSTRAINT "stock_movement_medicationId_fkey" FOREIGN KEY ("medicationId") REFERENCES "medication"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movement" ADD CONSTRAINT "stock_movement_medicationBatchId_fkey" FOREIGN KEY ("medicationBatchId") REFERENCES "medication_batch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescription_item" ADD CONSTRAINT "prescription_item_medicationId_fkey" FOREIGN KEY ("medicationId") REFERENCES "medication"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_return" ADD CONSTRAINT "pharmacy_return_pharmacyOrderId_fkey" FOREIGN KEY ("pharmacyOrderId") REFERENCES "pharmacy_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_return_item" ADD CONSTRAINT "pharmacy_return_item_pharmacyReturnId_fkey" FOREIGN KEY ("pharmacyReturnId") REFERENCES "pharmacy_return"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_return_item" ADD CONSTRAINT "pharmacy_return_item_medicationId_fkey" FOREIGN KEY ("medicationId") REFERENCES "medication"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_return_item" ADD CONSTRAINT "pharmacy_return_item_medicationBatchId_fkey" FOREIGN KEY ("medicationBatchId") REFERENCES "medication_batch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ward_stock" ADD CONSTRAINT "ward_stock_medicationId_fkey" FOREIGN KEY ("medicationId") REFERENCES "medication"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ward_stock" ADD CONSTRAINT "ward_stock_medicationBatchId_fkey" FOREIGN KEY ("medicationBatchId") REFERENCES "medication_batch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ward_stock_issue" ADD CONSTRAINT "ward_stock_issue_wardStockId_fkey" FOREIGN KEY ("wardStockId") REFERENCES "ward_stock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ward_stock_issue" ADD CONSTRAINT "ward_stock_issue_medicationId_fkey" FOREIGN KEY ("medicationId") REFERENCES "medication"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ward_stock_issue" ADD CONSTRAINT "ward_stock_issue_medicationBatchId_fkey" FOREIGN KEY ("medicationBatchId") REFERENCES "medication_batch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ward_stock_replenishment" ADD CONSTRAINT "ward_stock_replenishment_wardStockId_fkey" FOREIGN KEY ("wardStockId") REFERENCES "ward_stock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ward_stock_replenishment" ADD CONSTRAINT "ward_stock_replenishment_medicationId_fkey" FOREIGN KEY ("medicationId") REFERENCES "medication"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ward_stock_replenishment" ADD CONSTRAINT "ward_stock_replenishment_medicationBatchId_fkey" FOREIGN KEY ("medicationBatchId") REFERENCES "medication_batch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_categories" ADD CONSTRAINT "service_categories_parentCategoryId_fkey" FOREIGN KEY ("parentCategoryId") REFERENCES "service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rate_list_items" ADD CONSTRAINT "rate_list_items_rateListId_fkey" FOREIGN KEY ("rateListId") REFERENCES "rate_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rate_list_items" ADD CONSTRAINT "rate_list_items_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pricing_rules" ADD CONSTRAINT "pricing_rules_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_line_items" ADD CONSTRAINT "invoice_line_items_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_payments" ADD CONSTRAINT "invoice_payments_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referringProviderId_fkey" FOREIGN KEY ("referringProviderId") REFERENCES "referring_providers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referringHospitalId_fkey" FOREIGN KEY ("referringHospitalId") REFERENCES "referring_hospitals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referredToHospitalId_fkey" FOREIGN KEY ("referredToHospitalId") REFERENCES "referring_hospitals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commission_rules" ADD CONSTRAINT "commission_rules_referringProviderId_fkey" FOREIGN KEY ("referringProviderId") REFERENCES "referring_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commission_ledger" ADD CONSTRAINT "commission_ledger_referringProviderId_fkey" FOREIGN KEY ("referringProviderId") REFERENCES "referring_providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "triage_vitals" ADD CONSTRAINT "triage_vitals_triageId_fkey" FOREIGN KEY ("triageId") REFERENCES "triages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "triage_notes" ADD CONSTRAINT "triage_notes_triageId_fkey" FOREIGN KEY ("triageId") REFERENCES "triages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_members" ADD CONSTRAINT "staff_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_members" ADD CONSTRAINT "staff_members_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_shifts" ADD CONSTRAINT "staff_shifts_staffMemberId_fkey" FOREIGN KEY ("staffMemberId") REFERENCES "staff_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_shifts" ADD CONSTRAINT "staff_shifts_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "shifts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_staffMemberId_fkey" FOREIGN KEY ("staffMemberId") REFERENCES "staff_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leaves" ADD CONSTRAINT "leaves_staffMemberId_fkey" FOREIGN KEY ("staffMemberId") REFERENCES "staff_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payrolls" ADD CONSTRAINT "payrolls_staffMemberId_fkey" FOREIGN KEY ("staffMemberId") REFERENCES "staff_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "surgeries" ADD CONSTRAINT "surgeries_otId_fkey" FOREIGN KEY ("otId") REFERENCES "operation_theaters"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "surgery_schedules" ADD CONSTRAINT "surgery_schedules_otId_fkey" FOREIGN KEY ("otId") REFERENCES "operation_theaters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "surgery_team" ADD CONSTRAINT "surgery_team_surgeryId_fkey" FOREIGN KEY ("surgeryId") REFERENCES "surgeries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "surgery_consumables" ADD CONSTRAINT "surgery_consumables_surgeryId_fkey" FOREIGN KEY ("surgeryId") REFERENCES "surgeries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_questions" ADD CONSTRAINT "survey_questions_surveyId_fkey" FOREIGN KEY ("surveyId") REFERENCES "surveys"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_responses" ADD CONSTRAINT "survey_responses_surveyId_fkey" FOREIGN KEY ("surveyId") REFERENCES "surveys"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_answers" ADD CONSTRAINT "survey_answers_responseId_fkey" FOREIGN KEY ("responseId") REFERENCES "survey_responses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "survey_answers" ADD CONSTRAINT "survey_answers_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "survey_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
