-- CreateEnum
CREATE TYPE "PatientStatus" AS ENUM ('active', 'inactive', 'archived');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('male', 'female', 'other', 'prefer_not_to_say');

-- CreateEnum
CREATE TYPE "Region" AS ENUM ('north_america', 'europe', 'india', 'middle_east', 'southeast_asia', 'latin_america', 'africa', 'oceania');

-- CreateEnum
CREATE TYPE "ToothNotation" AS ENUM ('universal', 'fdi');

-- CreateEnum
CREATE TYPE "ToothConditionStatus" AS ENUM ('present', 'missing', 'extracted', 'impacted', 'congenitally_missing', 'unerupted');

-- CreateEnum
CREATE TYPE "DentitionType" AS ENUM ('primary', 'permanent', 'mixed');

-- CreateEnum
CREATE TYPE "AppointmentStatus" AS ENUM ('scheduled', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show', 'rescheduled');

-- CreateEnum
CREATE TYPE "AppointmentType" AS ENUM ('examination', 'hygiene', 'treatment', 'emergency', 'consultation', 'follow_up');

-- CreateEnum
CREATE TYPE "TreatmentStatus" AS ENUM ('proposed', 'approved', 'scheduled', 'in_progress', 'completed', 'cancelled', 'on_hold');

-- CreateEnum
CREATE TYPE "ClaimStatus" AS ENUM ('draft', 'submitted', 'pending', 'approved', 'rejected', 'paid', 'appealed');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('cash', 'card', 'insurance', 'payment_plan', 'upi', 'bank_transfer', 'emi');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('pending', 'partial', 'paid', 'refunded', 'cancelled');

-- CreateEnum
CREATE TYPE "CommunicationType" AS ENUM ('sms', 'email', 'phone', 'whatsapp', 'portal', 'automated');

-- CreateEnum
CREATE TYPE "CommunicationPurpose" AS ENUM ('appointment_reminder', 'recall', 'post_op_instructions', 'prescription_reminder', 'payment_reminder', 'general', 'marketing');

-- CreateEnum
CREATE TYPE "ImageType" AS ENUM ('periapical', 'bitewing', 'occlusal', 'panoramic', 'cephalometric', 'cbct', 'intraoral_photo', 'extraoral_photo');

-- CreateEnum
CREATE TYPE "AIModelType" AS ENUM ('image_analysis', 'treatment_recommendation', 'risk_assessment', 'scheduling_optimization', 'claim_optimization', 'voice_transcription');

-- CreateEnum
CREATE TYPE "ProviderAction" AS ENUM ('accepted', 'rejected', 'modified', 'pending_review');

-- CreateEnum
CREATE TYPE "RegulationType" AS ENUM ('data_privacy', 'clinical_standards', 'billing', 'insurance', 'professional_licensing', 'facility_registration');

-- CreateEnum
CREATE TYPE "ComplianceStatus" AS ENUM ('compliant', 'partial', 'non_compliant', 'not_applicable');

-- CreateEnum
CREATE TYPE "ContentType" AS ENUM ('ui_label', 'email_template', 'sms_template', 'consent_form', 'patient_education', 'treatment_plan_template');

-- CreateEnum
CREATE TYPE "TranslatedBy" AS ENUM ('professional', 'machine', 'community');

-- CreateEnum
CREATE TYPE "TranslationQuality" AS ENUM ('verified', 'unverified', 'needs_review');

-- CreateEnum
CREATE TYPE "WorkingLengthMethod" AS ENUM ('radiographic', 'electronic', 'both');

-- CreateEnum
CREATE TYPE "ObturationTechnique" AS ENUM ('lateral_condensation', 'vertical_condensation', 'warm_vertical', 'carrier_based', 'thermoplasticized');

-- CreateEnum
CREATE TYPE "OrthodonticStatus" AS ENUM ('planning', 'active', 'retention', 'completed', 'discontinued');

-- CreateEnum
CREATE TYPE "ApplianceType" AS ENUM ('fixed_braces', 'clear_aligners', 'removable', 'functional', 'headgear', 'retainer', 'lingual_braces', 'self_ligating');

-- CreateEnum
CREATE TYPE "SkeletalPattern" AS ENUM ('class_I', 'class_II', 'class_III');

-- CreateEnum
CREATE TYPE "GrowthPattern" AS ENUM ('horizontal', 'average', 'vertical');

-- CreateEnum
CREATE TYPE "CephalometricAnalysisType" AS ENUM ('lateral', 'frontal', 'both');

-- CreateEnum
CREATE TYPE "TreatmentPlanStatus" AS ENUM ('draft', 'proposed', 'approved', 'in_progress', 'completed', 'cancelled', 'on_hold');

-- CreateEnum
CREATE TYPE "TreatmentPhaseStatus" AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "ProcedureStatus" AS ENUM ('planned', 'scheduled', 'in_progress', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "NoteType" AS ENUM ('soap', 'progress', 'consultation', 'referral', 'emergency', 'follow_up');

-- CreateEnum
CREATE TYPE "TranscriptionStatus" AS ENUM ('pending', 'processing', 'completed', 'failed', 'reviewed');

-- CreateEnum
CREATE TYPE "LabOrderStatus" AS ENUM ('draft', 'submitted', 'in_progress', 'ready_for_try_in', 'completed', 'cancelled', 'quality_issue');

-- CreateEnum
CREATE TYPE "LabWorkType" AS ENUM ('crown', 'bridge', 'denture', 'partial_denture', 'implant_crown', 'veneer', 'inlay', 'onlay', 'nightguard', 'splint', 'other');

-- CreateEnum
CREATE TYPE "DayOfWeek" AS ENUM ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday');

-- CreateEnum
CREATE TYPE "RecallType" AS ENUM ('hygiene', 'periodontal', 'orthodontic', 'implant_followup', 'crown_check', 'denture_adjustment', 'general_checkup');

-- CreateEnum
CREATE TYPE "RecallStatus" AS ENUM ('pending', 'scheduled', 'completed', 'missed', 'cancelled');

-- CreateEnum
CREATE TYPE "OperatoryStatus" AS ENUM ('available', 'occupied', 'maintenance', 'offline');

-- CreateEnum
CREATE TYPE "InsuranceProvider" AS ENUM ('delta_dental', 'cigna', 'aetna', 'metlife', 'guardian', 'united_healthcare', 'humana', 'blue_cross_blue_shield', 'other');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('pending', 'verified', 'failed', 'expired');

-- CreateEnum
CREATE TYPE "CollectionStatus" AS ENUM ('current', 'overdue_30', 'overdue_60', 'overdue_90', 'collections', 'written_off');

-- CreateEnum
CREATE TYPE "IndiaInsuranceSchemeType" AS ENUM ('cghs', 'esic', 'ayushman_bharat', 'state_scheme', 'private_insurance', 'tpa');

-- CreateEnum
CREATE TYPE "AyushmanBharatStatus" AS ENUM ('eligible', 'not_eligible', 'pending_verification', 'verified', 'blocked');

-- CreateEnum
CREATE TYPE "GSTType" AS ENUM ('cgst', 'sgst', 'igst');

-- CreateEnum
CREATE TYPE "InvoiceType" AS ENUM ('b2b', 'b2c', 'export', 'sez');

-- CreateEnum
CREATE TYPE "IndiaPaymentMethod" AS ENUM ('upi', 'paytm', 'phonepe', 'googlepay', 'razorpay', 'ccavenue', 'instamojo', 'bajaj_finserv_emi', 'zestmoney_emi', 'lazypay', 'card', 'netbanking', 'cash');

-- CreateEnum
CREATE TYPE "PaymentGatewayStatus" AS ENUM ('active', 'inactive', 'suspended');

-- CreateEnum
CREATE TYPE "StorageProvider" AS ENUM ('s3', 'azure_blob', 'google_cloud', 'dicom_server', 'local');

-- CreateEnum
CREATE TYPE "ImageQuality" AS ENUM ('original', 'high', 'medium', 'low', 'thumbnail');

-- CreateEnum
CREATE TYPE "PredictionType" AS ENUM ('caries_detection', 'fracture_detection', 'bone_loss_assessment', 'periapical_lesion', 'impacted_tooth', 'root_canal_quality', 'restoration_quality', 'periodontal_disease');

-- CreateEnum
CREATE TYPE "VectorDBProvider" AS ENUM ('pgvector', 'pinecone', 'weaviate', 'qdrant', 'milvus');

-- CreateEnum
CREATE TYPE "TwoFactorMethod" AS ENUM ('sms', 'email', 'authenticator_app', 'none');

-- CreateEnum
CREATE TYPE "ShareMethod" AS ENUM ('email', 'secure_link', 'fax', 'direct_download');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('login', 'logout', 'view_record', 'download_record', 'share_record', 'book_appointment', 'cancel_appointment', 'make_payment', 'update_profile', 'failed_login');

-- CreateEnum
CREATE TYPE "EducationContentFormat" AS ENUM ('video', 'article', 'infographic', 'interactive_3d', 'ar_experience', 'quiz', 'animation');

-- CreateEnum
CREATE TYPE "ReadingLevel" AS ENUM ('elementary', 'middle_school', 'high_school', 'college', 'professional');

-- CreateEnum
CREATE TYPE "VisualizationType" AS ENUM ('before_after_photo', 'ai_simulation', 'ar_preview', 'model_3d', 'animation');

-- CreateEnum
CREATE TYPE "InventoryCategory" AS ENUM ('consumables', 'instruments', 'equipment', 'medications', 'lab_materials', 'office_supplies');

-- CreateEnum
CREATE TYPE "InventoryUnit" AS ENUM ('piece', 'box', 'pack', 'bottle', 'tube', 'roll', 'set', 'kg', 'liter');

-- CreateEnum
CREATE TYPE "TrainingStatus" AS ENUM ('not_started', 'in_progress', 'completed', 'overdue');

-- CreateEnum
CREATE TYPE "ConsentStatus" AS ENUM ('pending', 'signed', 'declined', 'revoked', 'expired');

-- CreateEnum
CREATE TYPE "ReferralStatus" AS ENUM ('pending', 'sent', 'acknowledged', 'in_progress', 'completed', 'declined');

-- CreateEnum
CREATE TYPE "SterilizationMethod" AS ENUM ('autoclave', 'dry_heat', 'chemical_vapor', 'ethylene_oxide', 'cold_sterilization');

-- CreateEnum
CREATE TYPE "SterilizationStatus" AS ENUM ('pending', 'in_progress', 'completed', 'failed');

-- CreateEnum
CREATE TYPE "BlockchainNetwork" AS ENUM ('ethereum', 'polygon', 'binance_smart_chain', 'solana', 'hyperledger', 'private_chain');

-- CreateEnum
CREATE TYPE "NFTType" AS ENUM ('dental_record', 'xray_image', 'treatment_plan', 'consent_form', 'prescription', 'lab_report');

-- CreateEnum
CREATE TYPE "SmartContractStatus" AS ENUM ('pending', 'deployed', 'active', 'paused', 'terminated');

-- CreateEnum
CREATE TYPE "DeviceType" AS ENUM ('smart_toothbrush', 'sleep_apnea_monitor', 'bruxism_detector', 'oral_health_camera', 'smart_retainer', 'tmj_monitor');

-- CreateEnum
CREATE TYPE "DeviceStatus" AS ENUM ('active', 'inactive', 'paired', 'unpaired', 'malfunctioning');

-- CreateEnum
CREATE TYPE "AlertSeverity" AS ENUM ('info', 'warning', 'critical');

-- CreateEnum
CREATE TYPE "GeneticTestType" AS ENUM ('pharmacogenomic', 'disease_risk', 'trait_analysis', 'ancestry', 'comprehensive');

-- CreateEnum
CREATE TYPE "ImmersiveDeviceType" AS ENUM ('apple_vision_pro', 'meta_quest', 'hololens', 'magic_leap', 'web_xr');

-- CreateEnum
CREATE TYPE "QuantumAlgorithm" AS ENUM ('shor', 'grover', 'qaoa', 'vqe', 'custom');

-- CreateEnum
CREATE TYPE "QuantumJobStatus" AS ENUM ('queued', 'running', 'completed', 'failed', 'cancelled');

-- CreateTable
CREATE TABLE "tenant_config" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "practiceName" TEXT NOT NULL,
    "legalName" TEXT,
    "addressLine1" TEXT NOT NULL,
    "addressLine2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "postalCode" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "website" TEXT,
    "logoUrl" TEXT,
    "region" "Region" NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "language" TEXT NOT NULL DEFAULT 'en',
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "hipaaCompliant" BOOLEAN NOT NULL DEFAULT true,
    "gdprCompliant" BOOLEAN NOT NULL DEFAULT false,
    "dishaCompliant" BOOLEAN NOT NULL DEFAULT false,
    "dciCompliant" BOOLEAN NOT NULL DEFAULT false,
    "workingHoursStart" TEXT NOT NULL DEFAULT '09:00',
    "workingHoursEnd" TEXT NOT NULL DEFAULT '17:00',
    "operatoryCount" INTEGER NOT NULL DEFAULT 1,
    "defaultLanguage" TEXT NOT NULL DEFAULT 'en',
    "dateFormat" TEXT NOT NULL DEFAULT 'MM/DD/YYYY',
    "toothNotation" "ToothNotation" NOT NULL DEFAULT 'universal',
    "taxRate" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "gstEnabled" BOOLEAN NOT NULL DEFAULT false,
    "gstin" TEXT,
    "hsnCode" TEXT,
    "aiEnabled" BOOLEAN NOT NULL DEFAULT true,
    "voiceDocumentation" BOOLEAN NOT NULL DEFAULT true,
    "patientPortalEnabled" BOOLEAN NOT NULL DEFAULT true,
    "onlineBookingEnabled" BOOLEAN NOT NULL DEFAULT true,
    "teledentalEnabled" BOOLEAN NOT NULL DEFAULT false,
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
    "role" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "staffType" TEXT,
    "specialty" TEXT,
    "qualification" TEXT,
    "registrationNo" TEXT,
    "licenseNumber" TEXT,
    "licenseState" TEXT,
    "licenseExpiry" TIMESTAMP(3),
    "workingDays" JSONB,
    "workingHours" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_sessions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "portal" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "deviceFingerprint" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isRevoked" BOOLEAN NOT NULL DEFAULT false,
    "revokedAt" TIMESTAMP(3),
    "revokedBy" TEXT,
    "revokedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "regional_compliance" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "regulationType" "RegulationType" NOT NULL,
    "regulationName" TEXT NOT NULL,
    "complianceStatus" "ComplianceStatus" NOT NULL,
    "requiredActions" JSONB,
    "completedActions" JSONB,
    "pendingActions" JSONB,
    "lastAuditDate" TIMESTAMP(3),
    "nextAuditDate" TIMESTAMP(3),
    "auditorName" TEXT,
    "certifications" JSONB,
    "certificateExpiry" JSONB,
    "violations" JSONB,
    "remediationPlan" TEXT,
    "responsiblePerson" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "regional_compliance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "localization_content" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT,
    "contentKey" TEXT NOT NULL,
    "contentType" "ContentType" NOT NULL,
    "language" TEXT NOT NULL,
    "region" TEXT,
    "content" TEXT NOT NULL,
    "variables" JSONB,
    "isRtl" BOOLEAN NOT NULL DEFAULT false,
    "translatedBy" "TranslatedBy" NOT NULL,
    "translationQuality" "TranslationQuality" NOT NULL,
    "lastReviewed" TIMESTAMP(3),
    "reviewedBy" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "localization_content_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patients" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "middleName" TEXT,
    "lastName" TEXT NOT NULL,
    "dateOfBirth" TIMESTAMP(3),
    "age" INTEGER,
    "gender" "Gender" NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "addressLine1" TEXT,
    "addressLine2" TEXT,
    "city" TEXT,
    "state" TEXT,
    "postalCode" TEXT,
    "country" TEXT NOT NULL DEFAULT 'US',
    "emergencyContactName" TEXT,
    "emergencyContactRelationship" TEXT,
    "emergencyContactPhone" TEXT,
    "emergencyContactEmail" TEXT,
    "preferredContactMethod" TEXT NOT NULL DEFAULT 'phone',
    "preferredLanguage" TEXT NOT NULL DEFAULT 'en',
    "appointmentReminders" BOOLEAN NOT NULL DEFAULT true,
    "marketingConsent" BOOLEAN NOT NULL DEFAULT false,
    "region" "Region" NOT NULL DEFAULT 'north_america',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "status" "PatientStatus" NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medical_histories" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "chiefComplaints" JSONB,
    "medicalConditions" JSONB,
    "allergies" JSONB,
    "currentMedications" JSONB,
    "previousDentalTreatments" JSONB,
    "dentalTrauma" JSONB,
    "orthodonticHistory" JSONB,
    "contraindications" JSONB,
    "smokingStatus" TEXT,
    "alcoholUse" TEXT,
    "substanceUse" TEXT,
    "dietaryHabits" JSONB,
    "isPregnant" BOOLEAN NOT NULL DEFAULT false,
    "pregnancyDueDate" TIMESTAMP(3),
    "isNursing" BOOLEAN NOT NULL DEFAULT false,
    "lastUpdatedBy" TEXT,
    "lastReviewDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "medical_histories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_comfort_preferences" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "dentalAnxietyLevel" INTEGER NOT NULL DEFAULT 0,
    "anxietyTriggers" JSONB,
    "previousBadExperience" TEXT,
    "copingStrategies" JSONB,
    "sedationPreference" TEXT,
    "sedationHistory" JSONB,
    "sedationAllergies" TEXT,
    "preferredMusicGenre" TEXT,
    "prefersHeadphones" BOOLEAN NOT NULL DEFAULT false,
    "prefersWeightedBlanket" BOOLEAN NOT NULL DEFAULT false,
    "prefersDimLights" BOOLEAN NOT NULL DEFAULT false,
    "prefersBreaksDuring" BOOLEAN NOT NULL DEFAULT false,
    "breakFrequencyMinutes" INTEGER,
    "wantsDetailedExplanations" BOOLEAN NOT NULL DEFAULT true,
    "prefersVisualAids" BOOLEAN NOT NULL DEFAULT false,
    "needsInterpreter" BOOLEAN NOT NULL DEFAULT false,
    "interpreterLanguage" TEXT,
    "hasSpecialNeeds" BOOLEAN NOT NULL DEFAULT false,
    "specialNeedsDetails" TEXT,
    "wheelchairAccess" BOOLEAN NOT NULL DEFAULT false,
    "hearingImpaired" BOOLEAN NOT NULL DEFAULT false,
    "visuallyImpaired" BOOLEAN NOT NULL DEFAULT false,
    "culturalConsiderations" TEXT,
    "religiousRestrictions" JSONB,
    "genderPreference" TEXT,
    "additionalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_comfort_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tooth_charts" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "chartDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dentitionType" "DentitionType" NOT NULL,
    "createdBy" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tooth_charts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tooth_statuses" (
    "id" TEXT NOT NULL,
    "toothChartId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "toothNumber" INTEGER NOT NULL,
    "fdiNotation" TEXT NOT NULL,
    "universalNotation" TEXT NOT NULL,
    "toothStatus" "ToothConditionStatus" NOT NULL DEFAULT 'present',
    "conditions" JSONB,
    "restorations" JSONB,
    "mobility" INTEGER,
    "percussion" TEXT,
    "palpation" TEXT,
    "thermalTest" TEXT,
    "electricTest" TEXT,
    "lastModified" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastModifiedBy" TEXT,
    "changeReason" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tooth_statuses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "periodontal_charts" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "examDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "examiner" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "periodontal_charts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "periodontal_measurements" (
    "id" TEXT NOT NULL,
    "periodontalChartId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "toothNumber" INTEGER NOT NULL,
    "probingDepths" JSONB NOT NULL,
    "bleeding" JSONB NOT NULL,
    "plaque" JSONB NOT NULL,
    "suppuration" JSONB NOT NULL,
    "mobility" INTEGER NOT NULL DEFAULT 0,
    "furcation" INTEGER,
    "recession" JSONB NOT NULL,
    "clinicalAttachmentLevel" JSONB NOT NULL,
    "boneLossPercentage" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "periodontal_measurements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "periodontal_disease_staging" (
    "id" TEXT NOT NULL,
    "periodontalChartId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "stageRationale" TEXT,
    "grade" TEXT NOT NULL,
    "gradeRationale" TEXT,
    "extent" TEXT NOT NULL,
    "maxCAL" DOUBLE PRECISION,
    "maxProbingDepth" DOUBLE PRECISION,
    "boneLoss" DOUBLE PRECISION,
    "toothLoss" INTEGER NOT NULL DEFAULT 0,
    "complexity" JSONB,
    "riskFactors" JSONB,
    "diagnosedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diagnosedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "periodontal_disease_staging_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "endodontic_treatments" (
    "id" TEXT NOT NULL,
    "treatmentProcedureId" TEXT,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "toothNumber" INTEGER NOT NULL,
    "pulpalDiagnosis" TEXT NOT NULL,
    "periapicalDiagnosis" TEXT NOT NULL,
    "diagnosisNotes" TEXT,
    "numberOfCanals" INTEGER NOT NULL,
    "canalDetails" JSONB NOT NULL,
    "workingLengthMethod" "WorkingLengthMethod" NOT NULL,
    "masterConeType" TEXT NOT NULL,
    "obturationTechnique" "ObturationTechnique" NOT NULL,
    "sealer" TEXT NOT NULL,
    "sealerBatch" TEXT,
    "postSpacePreparation" BOOLEAN NOT NULL DEFAULT false,
    "postSpaceLength" DOUBLE PRECISION,
    "temporaryRestoration" TEXT,
    "complications" TEXT,
    "complicationDate" TIMESTAMP(3),
    "complicationNotes" TEXT,
    "radiographs" JSONB,
    "followUpRequired" BOOLEAN NOT NULL DEFAULT true,
    "followUpDate" TIMESTAMP(3),
    "followUpNotes" TEXT,
    "treatmentDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedBy" TEXT NOT NULL,
    "visitNumber" INTEGER NOT NULL DEFAULT 1,
    "isComplete" BOOLEAN NOT NULL DEFAULT false,
    "completionDate" TIMESTAMP(3),
    "outcomeStatus" TEXT,
    "outcomeDate" TIMESTAMP(3),
    "outcomeNotes" TEXT,
    "clinicalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "endodontic_treatments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orthodontic_treatments" (
    "id" TEXT NOT NULL,
    "treatmentPlanId" TEXT,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "chiefComplaint" TEXT NOT NULL,
    "diagnosis" TEXT NOT NULL,
    "treatmentGoals" JSONB NOT NULL,
    "estimatedDuration" INTEGER NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "expectedEndDate" TIMESTAMP(3) NOT NULL,
    "actualEndDate" TIMESTAMP(3),
    "status" "OrthodonticStatus" NOT NULL DEFAULT 'planning',
    "applianceType" "ApplianceType" NOT NULL,
    "upperArchWire" TEXT,
    "lowerArchWire" TEXT,
    "elasticConfiguration" TEXT,
    "iprRequired" BOOLEAN NOT NULL DEFAULT false,
    "iprPlan" JSONB,
    "extractionPlan" JSONB,
    "anchorageType" TEXT,
    "retentionPlan" TEXT,
    "treatingOrthodontist" TEXT NOT NULL,
    "clinicalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orthodontic_treatments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orthodontic_appointments" (
    "id" TEXT NOT NULL,
    "orthodonticTreatmentId" TEXT NOT NULL,
    "appointmentId" TEXT,
    "tenantId" TEXT NOT NULL,
    "visitNumber" INTEGER NOT NULL,
    "visitDate" TIMESTAMP(3) NOT NULL,
    "adjustmentsMade" TEXT NOT NULL,
    "wireChange" BOOLEAN NOT NULL DEFAULT false,
    "upperArchWire" TEXT,
    "lowerArchWire" TEXT,
    "bracketsPlaced" JSONB,
    "bracketsRemoved" JSONB,
    "bracketsRebonded" JSONB,
    "elasticsChanged" TEXT,
    "iprPerformed" JSONB,
    "nextAppointmentInterval" INTEGER,
    "progressNotes" TEXT NOT NULL,
    "progressPhotos" JSONB,
    "performedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orthodontic_appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cephalometric_analyses" (
    "id" TEXT NOT NULL,
    "orthodonticTreatmentId" TEXT NOT NULL,
    "dentalImageId" TEXT,
    "tenantId" TEXT NOT NULL,
    "analysisDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "analysisType" "CephalometricAnalysisType" NOT NULL,
    "measurements" JSONB NOT NULL,
    "skeletalPattern" "SkeletalPattern" NOT NULL,
    "growthPattern" "GrowthPattern" NOT NULL,
    "aiAssisted" BOOLEAN NOT NULL DEFAULT false,
    "aiPredictions" JSONB,
    "manualAdjustments" JSONB,
    "interpretation" TEXT NOT NULL,
    "analyzedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cephalometric_analyses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treatment_plans" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "planName" TEXT NOT NULL,
    "description" TEXT,
    "status" "TreatmentPlanStatus" NOT NULL DEFAULT 'draft',
    "totalCost" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "insuranceCoverage" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "patientResponsibility" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "proposedDate" TIMESTAMP(3),
    "approvedDate" TIMESTAMP(3),
    "approvedBy" TEXT,
    "consentSigned" BOOLEAN NOT NULL DEFAULT false,
    "consentDate" TIMESTAMP(3),
    "consentFormUrl" TEXT,
    "createdBy" TEXT NOT NULL,
    "isAiGenerated" BOOLEAN NOT NULL DEFAULT false,
    "aiModelVersion" TEXT,
    "aiConfidence" DOUBLE PRECISION,
    "clinicalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "treatment_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treatment_phases" (
    "id" TEXT NOT NULL,
    "treatmentPlanId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "phaseNumber" INTEGER NOT NULL,
    "phaseName" TEXT NOT NULL,
    "description" TEXT,
    "status" "TreatmentPhaseStatus" NOT NULL DEFAULT 'pending',
    "startDate" TIMESTAMP(3),
    "estimatedEndDate" TIMESTAMP(3),
    "actualEndDate" TIMESTAMP(3),
    "dependsOnPhase" INTEGER,
    "phaseCost" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "treatment_phases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treatment_procedures" (
    "id" TEXT NOT NULL,
    "treatmentPlanId" TEXT NOT NULL,
    "treatmentPhaseId" TEXT,
    "tenantId" TEXT NOT NULL,
    "procedureCode" TEXT NOT NULL,
    "procedureName" TEXT NOT NULL,
    "description" TEXT,
    "toothNumber" INTEGER,
    "surfaces" TEXT,
    "status" "ProcedureStatus" NOT NULL DEFAULT 'planned',
    "scheduledDate" TIMESTAMP(3),
    "completedDate" TIMESTAMP(3),
    "appointmentId" TEXT,
    "fee" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "insuranceCoverage" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "patientCost" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "alternatives" JSONB,
    "requiresLabWork" BOOLEAN NOT NULL DEFAULT false,
    "labOrderId" TEXT,
    "assignedProvider" TEXT,
    "completedBy" TEXT,
    "clinicalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "treatment_procedures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "smart_treatment_plans" (
    "id" TEXT NOT NULL,
    "treatmentPlanId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "aiModelVersion" TEXT NOT NULL,
    "generatedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "clinicalReasoning" JSONB NOT NULL,
    "financialOptions" JSONB NOT NULL,
    "successPredictions" JSONB NOT NULL,
    "reviewedBy" TEXT,
    "reviewedDate" TIMESTAMP(3),
    "providerAction" "ProviderAction" NOT NULL DEFAULT 'pending_review',
    "reviewNotes" TEXT,
    "providerModifications" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "smart_treatment_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinical_notes" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "noteType" "NoteType" NOT NULL,
    "noteDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "subjective" TEXT,
    "objective" TEXT,
    "assessment" TEXT,
    "plan" TEXT,
    "isAiGenerated" BOOLEAN NOT NULL DEFAULT false,
    "aiModelVersion" TEXT,
    "aiConfidence" DOUBLE PRECISION,
    "hasAudioRecording" BOOLEAN NOT NULL DEFAULT false,
    "audioRecordingUrl" TEXT,
    "audioDuration" INTEGER,
    "voiceNoteId" TEXT,
    "createdBy" TEXT NOT NULL,
    "signedBy" TEXT,
    "signedAt" TIMESTAMP(3),
    "appointmentId" TEXT,
    "isAddendum" BOOLEAN NOT NULL DEFAULT false,
    "originalNoteId" TEXT,
    "addendumReason" TEXT,
    "additionalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinical_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "procedure_notes" (
    "id" TEXT NOT NULL,
    "treatmentProcedureId" TEXT,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "procedureCode" TEXT NOT NULL,
    "procedureName" TEXT NOT NULL,
    "procedureDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "toothNumber" INTEGER,
    "surfaces" TEXT,
    "preOpCondition" TEXT,
    "procedureSteps" TEXT NOT NULL,
    "postOpCondition" TEXT,
    "materialsUsed" JSONB,
    "anesthesia" JSONB,
    "complications" TEXT,
    "adverseEvents" TEXT,
    "signedBy" TEXT,
    "signedAt" TIMESTAMP(3),
    "digitalSignature" TEXT,
    "performedBy" TEXT NOT NULL,
    "assistedBy" TEXT,
    "images" JSONB,
    "additionalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "procedure_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "voice_notes" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "audioUrl" TEXT NOT NULL,
    "audioDuration" INTEGER NOT NULL,
    "audioFormat" TEXT NOT NULL,
    "audioSize" INTEGER NOT NULL,
    "transcriptionStatus" "TranscriptionStatus" NOT NULL DEFAULT 'pending',
    "rawTranscript" TEXT,
    "processedTranscript" TEXT,
    "extractedData" JSONB,
    "generatedSoapNote" TEXT,
    "soapNoteQuality" DOUBLE PRECISION,
    "reviewStatus" TEXT NOT NULL DEFAULT 'pending',
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNotes" TEXT,
    "clinicalNoteId" TEXT,
    "aiModelVersion" TEXT,
    "transcriptionTime" INTEGER,
    "extractionTime" INTEGER,
    "recordedBy" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "appointmentId" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "voice_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dental_lab_orders" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "laboratoryId" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "workType" "LabWorkType" NOT NULL,
    "description" TEXT NOT NULL,
    "toothNumber" INTEGER,
    "surfaces" TEXT,
    "shadeSystem" TEXT,
    "shadeGuide" TEXT,
    "customShade" TEXT,
    "shadePhotoUrl" TEXT,
    "material" TEXT,
    "materialDetails" TEXT,
    "hasDigitalScan" BOOLEAN NOT NULL DEFAULT false,
    "scanFileUrl" TEXT,
    "scannerType" TEXT,
    "scanDate" TIMESTAMP(3),
    "impressionType" TEXT,
    "impressionDate" TIMESTAMP(3),
    "orderDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expectedDelivery" TIMESTAMP(3),
    "actualDelivery" TIMESTAMP(3),
    "tryInScheduled" BOOLEAN NOT NULL DEFAULT false,
    "tryInDate" TIMESTAMP(3),
    "tryInAppointmentId" TEXT,
    "status" "LabOrderStatus" NOT NULL DEFAULT 'draft',
    "hasQualityIssue" BOOLEAN NOT NULL DEFAULT false,
    "qualityIssueDate" TIMESTAMP(3),
    "qualityIssueDescription" TEXT,
    "qualityIssueResolution" TEXT,
    "remakeRequired" BOOLEAN NOT NULL DEFAULT false,
    "labFee" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "rushFee" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "totalCost" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "orderedBy" TEXT NOT NULL,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "treatmentProcedureId" TEXT,
    "communicationLog" JSONB,
    "specialInstructions" TEXT,
    "internalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dental_lab_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dental_laboratories" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "labName" TEXT NOT NULL,
    "contactName" TEXT,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "website" TEXT,
    "addressLine1" TEXT NOT NULL,
    "addressLine2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "postalCode" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'US',
    "specialties" JSONB NOT NULL,
    "turnaroundTimes" JSONB NOT NULL,
    "acceptsDigitalScans" BOOLEAN NOT NULL DEFAULT false,
    "scannerCompatibility" JSONB,
    "hasDigitalDesign" BOOLEAN NOT NULL DEFAULT false,
    "has3dPrinting" BOOLEAN NOT NULL DEFAULT false,
    "hasCadCam" BOOLEAN NOT NULL DEFAULT false,
    "performanceMetrics" JSONB,
    "pricingStructure" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isPreferred" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dental_laboratories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "appointmentDate" TIMESTAMP(3) NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3) NOT NULL,
    "duration" INTEGER NOT NULL,
    "providerId" TEXT NOT NULL,
    "operatoryId" TEXT,
    "appointmentType" "AppointmentType" NOT NULL,
    "appointmentReason" TEXT,
    "status" "AppointmentStatus" NOT NULL DEFAULT 'scheduled',
    "noShowPrediction" DOUBLE PRECISION,
    "noShowRiskFactors" JSONB,
    "aiModelVersion" TEXT,
    "confirmationRequired" BOOLEAN NOT NULL DEFAULT true,
    "confirmationStatus" TEXT NOT NULL DEFAULT 'pending',
    "lastConfirmationAttempt" TIMESTAMP(3),
    "treatmentProcedureIds" JSONB,
    "checkedInAt" TIMESTAMP(3),
    "checkedOutAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancelledBy" TEXT,
    "cancellationReason" TEXT,
    "rescheduledFrom" TEXT,
    "rescheduledTo" TEXT,
    "rescheduledAt" TIMESTAMP(3),
    "rescheduledBy" TEXT,
    "appointmentNotes" TEXT,
    "internalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_waitlist" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "requestedDate" TIMESTAMP(3),
    "requestedTimeOfDay" TEXT,
    "preferredDays" JSONB,
    "appointmentType" "AppointmentType" NOT NULL,
    "appointmentReason" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "priorityReason" TEXT,
    "preferredProviderId" TEXT,
    "anyProviderOk" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'active',
    "scheduledAppointmentId" TEXT,
    "autoBookEnabled" BOOLEAN NOT NULL DEFAULT true,
    "notificationSent" BOOLEAN NOT NULL DEFAULT false,
    "notificationSentAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointment_waitlist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_confirmations" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "attemptNumber" INTEGER NOT NULL,
    "attemptDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attemptMethod" "CommunicationType" NOT NULL,
    "responseReceived" BOOLEAN NOT NULL DEFAULT false,
    "responseDate" TIMESTAMP(3),
    "responseMethod" "CommunicationType",
    "responseStatus" TEXT,
    "messageSent" TEXT,
    "messageDelivered" BOOLEAN NOT NULL DEFAULT false,
    "messageDeliveryStatus" TEXT,
    "followUpRequired" BOOLEAN NOT NULL DEFAULT false,
    "followUpDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointment_confirmations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emergency_slot_pool" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "slotDate" TIMESTAMP(3) NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3) NOT NULL,
    "duration" INTEGER NOT NULL,
    "providerId" TEXT NOT NULL,
    "operatoryId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'available',
    "reservedFor" TEXT,
    "reservedAt" TIMESTAMP(3),
    "bookedAppointmentId" TEXT,
    "autoReleaseAt" TIMESTAMP(3),
    "autoReleaseEnabled" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "emergency_slot_pool_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_appointment_preferences" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "preferredProviderId" TEXT,
    "alternateProviderIds" JSONB,
    "anyProviderOk" BOOLEAN NOT NULL DEFAULT false,
    "preferredDays" JSONB,
    "preferredTimeOfDay" TEXT,
    "avoidDays" JSONB,
    "avoidTimeOfDay" TEXT,
    "reminderPreference" TEXT NOT NULL DEFAULT 'all',
    "reminderTiming" JSONB,
    "confirmationMethod" "CommunicationType" NOT NULL DEFAULT 'sms',
    "preferredLocationId" TEXT,
    "willingToTravel" BOOLEAN NOT NULL DEFAULT false,
    "maxTravelDistance" INTEGER,
    "minimumNotice" INTEGER NOT NULL DEFAULT 24,
    "bufferBetweenAppointments" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_appointment_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_self_scheduling" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "onlineBookingEnabled" BOOLEAN NOT NULL DEFAULT true,
    "allowedAppointmentTypes" JSONB NOT NULL,
    "maxAdvanceBookingDays" INTEGER NOT NULL DEFAULT 90,
    "minAdvanceBookingHours" INTEGER NOT NULL DEFAULT 24,
    "canCancelOnline" BOOLEAN NOT NULL DEFAULT true,
    "canRescheduleOnline" BOOLEAN NOT NULL DEFAULT true,
    "cancellationDeadlineHours" INTEGER NOT NULL DEFAULT 24,
    "rescheduleDeadlineHours" INTEGER NOT NULL DEFAULT 24,
    "maxCancellationsPerMonth" INTEGER NOT NULL DEFAULT 2,
    "maxReschedulesPerMonth" INTEGER NOT NULL DEFAULT 2,
    "cancellationsThisMonth" INTEGER NOT NULL DEFAULT 0,
    "reschedulesThisMonth" INTEGER NOT NULL DEFAULT 0,
    "lastResetDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isRestricted" BOOLEAN NOT NULL DEFAULT false,
    "restrictionReason" TEXT,
    "restrictionUntil" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_self_scheduling_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recall_schedules" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "recallType" "RecallType" NOT NULL,
    "recallReason" TEXT,
    "intervalMonths" INTEGER NOT NULL,
    "riskLevel" TEXT NOT NULL DEFAULT 'normal',
    "riskFactors" JSONB,
    "lastVisitDate" TIMESTAMP(3) NOT NULL,
    "nextDueDate" TIMESTAMP(3) NOT NULL,
    "scheduledAppointmentId" TEXT,
    "status" "RecallStatus" NOT NULL DEFAULT 'pending',
    "campaignEnabled" BOOLEAN NOT NULL DEFAULT true,
    "lastCampaignDate" TIMESTAMP(3),
    "campaignAttempts" INTEGER NOT NULL DEFAULT 0,
    "maxCampaignAttempts" INTEGER NOT NULL DEFAULT 3,
    "missedRecallDate" TIMESTAMP(3),
    "missedRecallReason" TEXT,
    "followUpRequired" BOOLEAN NOT NULL DEFAULT false,
    "assignedProviderId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recall_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operatories" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "operatoryNumber" TEXT NOT NULL,
    "operatoryName" TEXT NOT NULL,
    "description" TEXT,
    "locationId" TEXT,
    "floor" TEXT,
    "roomNumber" TEXT,
    "equipment" JSONB,
    "capabilities" JSONB NOT NULL,
    "status" "OperatoryStatus" NOT NULL DEFAULT 'available',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "defaultProviderIds" JSONB,
    "allowOnlineBooking" BOOLEAN NOT NULL DEFAULT true,
    "lastMaintenanceDate" TIMESTAMP(3),
    "nextMaintenanceDate" TIMESTAMP(3),
    "maintenanceNotes" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "operatories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dental_insurance" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "insuranceProvider" "InsuranceProvider" NOT NULL,
    "providerName" TEXT NOT NULL,
    "policyNumber" TEXT NOT NULL,
    "groupNumber" TEXT,
    "subscriberName" TEXT NOT NULL,
    "subscriberDateOfBirth" TIMESTAMP(3),
    "subscriberRelationship" TEXT NOT NULL,
    "subscriberEmployer" TEXT,
    "annualMaximum" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "annualMaximumUsed" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "annualMaximumRemaining" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "deductible" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "deductibleMet" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "deductibleRemaining" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "preventiveCoverage" INTEGER NOT NULL DEFAULT 100,
    "basicCoverage" INTEGER NOT NULL DEFAULT 80,
    "majorCoverage" INTEGER NOT NULL DEFAULT 50,
    "orthodonticCoverage" INTEGER NOT NULL DEFAULT 0,
    "planEffectiveDate" TIMESTAMP(3),
    "planExpirationDate" TIMESTAMP(3),
    "planRenewalDate" TIMESTAMP(3),
    "lastVerificationDate" TIMESTAMP(3),
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'pending',
    "verificationMethod" TEXT,
    "requiresPreAuth" BOOLEAN NOT NULL DEFAULT false,
    "preAuthProcedures" JSONB,
    "insurancePhone" TEXT,
    "insuranceWebsite" TEXT,
    "claimsAddress" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dental_insurance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurance_verification_logs" (
    "id" TEXT NOT NULL,
    "dentalInsuranceId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "verificationDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verificationMethod" TEXT NOT NULL,
    "verifiedBy" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL,
    "responseData" JSONB,
    "responseTime" INTEGER,
    "benefitsRetrieved" BOOLEAN NOT NULL DEFAULT false,
    "annualMaximum" DOUBLE PRECISION,
    "annualMaximumUsed" DOUBLE PRECISION,
    "deductible" DOUBLE PRECISION,
    "deductibleMet" DOUBLE PRECISION,
    "errorMessage" TEXT,
    "errorCode" TEXT,
    "cacheExpiry" TIMESTAMP(3),
    "isCached" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurance_verification_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_insurance_estimates" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "dentalInsuranceId" TEXT,
    "treatmentProcedureId" TEXT,
    "tenantId" TEXT NOT NULL,
    "procedureCode" TEXT NOT NULL,
    "procedureName" TEXT NOT NULL,
    "toothNumber" INTEGER,
    "procedureFee" DOUBLE PRECISION NOT NULL,
    "insuranceCoverage" DOUBLE PRECISION NOT NULL,
    "patientResponsibility" DOUBLE PRECISION NOT NULL,
    "deductibleApplied" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "copayAmount" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "alternativeProcedures" JSONB,
    "estimateDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estimateValidUntil" TIMESTAMP(3),
    "isPreAuthorized" BOOLEAN NOT NULL DEFAULT false,
    "preAuthNumber" TEXT,
    "isAccurate" BOOLEAN NOT NULL DEFAULT true,
    "accuracyConfidence" DOUBLE PRECISION,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_insurance_estimates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_cost_comparisons" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "procedureCode" TEXT NOT NULL,
    "procedureName" TEXT NOT NULL,
    "practiceFee" DOUBLE PRECISION NOT NULL,
    "marketAverage" DOUBLE PRECISION,
    "marketLow" DOUBLE PRECISION,
    "marketHigh" DOUBLE PRECISION,
    "marketPercentile" INTEGER,
    "dataSource" TEXT,
    "dataDate" TIMESTAMP(3),
    "zipCode" TEXT,
    "comparisonDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_cost_comparisons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurance_claims" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "dentalInsuranceId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "claimNumber" TEXT NOT NULL,
    "claimDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "serviceDate" TIMESTAMP(3) NOT NULL,
    "status" "ClaimStatus" NOT NULL DEFAULT 'draft',
    "submittedDate" TIMESTAMP(3),
    "paidDate" TIMESTAMP(3),
    "totalCharges" DOUBLE PRECISION NOT NULL,
    "insurancePayment" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "patientPayment" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "adjustments" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "balance" DOUBLE PRECISION NOT NULL,
    "isAiOptimized" BOOLEAN NOT NULL DEFAULT false,
    "aiModelVersion" TEXT,
    "aiSuggestions" JSONB,
    "rejectionProbability" DOUBLE PRECISION,
    "submissionMethod" TEXT,
    "clearinghouseId" TEXT,
    "trackingNumber" TEXT,
    "isRejected" BOOLEAN NOT NULL DEFAULT false,
    "rejectionDate" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "rejectionCode" TEXT,
    "isAppealed" BOOLEAN NOT NULL DEFAULT false,
    "appealDate" TIMESTAMP(3),
    "appealNotes" TEXT,
    "providerId" TEXT NOT NULL,
    "billingProviderId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurance_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "claim_line_items" (
    "id" TEXT NOT NULL,
    "insuranceClaimId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "procedureCode" TEXT NOT NULL,
    "procedureName" TEXT NOT NULL,
    "toothNumber" INTEGER,
    "surfaces" TEXT,
    "serviceDate" TIMESTAMP(3) NOT NULL,
    "fee" DOUBLE PRECISION NOT NULL,
    "insurancePayment" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "patientPayment" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "adjustment" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "isDenied" BOOLEAN NOT NULL DEFAULT false,
    "denialReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "claim_line_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "referenceNumber" TEXT,
    "cardLast4" TEXT,
    "cardBrand" TEXT,
    "cardToken" TEXT,
    "upiId" TEXT,
    "upiTransactionId" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'pending',
    "processedDate" TIMESTAMP(3),
    "allocations" JSONB,
    "isRefunded" BOOLEAN NOT NULL DEFAULT false,
    "refundDate" TIMESTAMP(3),
    "refundAmount" DOUBLE PRECISION,
    "refundReason" TEXT,
    "paymentPlanId" TEXT,
    "isAutomated" BOOLEAN NOT NULL DEFAULT false,
    "automatedPaymentDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_plans" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "planName" TEXT NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "downPayment" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "financedAmount" DOUBLE PRECISION NOT NULL,
    "numberOfPayments" INTEGER NOT NULL,
    "paymentAmount" DOUBLE PRECISION NOT NULL,
    "paymentFrequency" TEXT NOT NULL,
    "interestRate" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "totalInterest" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "setupFee" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "lateFee" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "nextPaymentDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'active',
    "paymentsCompleted" INTEGER NOT NULL DEFAULT 0,
    "amountPaid" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "amountRemaining" DOUBLE PRECISION NOT NULL,
    "autoPayEnabled" BOOLEAN NOT NULL DEFAULT false,
    "autoPayCardToken" TEXT,
    "autoPayDay" INTEGER,
    "missedPayments" INTEGER NOT NULL DEFAULT 0,
    "lastMissedPaymentDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_plan_schedules" (
    "id" TEXT NOT NULL,
    "paymentPlanId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "paymentNumber" INTEGER NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "paidDate" TIMESTAMP(3),
    "paidAmount" DOUBLE PRECISION,
    "paymentId" TEXT,
    "reminderSent" BOOLEAN NOT NULL DEFAULT false,
    "reminderSentDate" TIMESTAMP(3),
    "reminderCount" INTEGER NOT NULL DEFAULT 0,
    "isLate" BOOLEAN NOT NULL DEFAULT false,
    "lateFeeApplied" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_plan_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_actions" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "paymentPlanId" TEXT,
    "tenantId" TEXT NOT NULL,
    "actionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actionType" TEXT NOT NULL,
    "actionTaken" TEXT NOT NULL,
    "escalationLevel" INTEGER NOT NULL DEFAULT 1,
    "nextEscalationDate" TIMESTAMP(3),
    "responseReceived" BOOLEAN NOT NULL DEFAULT false,
    "responseDate" TIMESTAMP(3),
    "responseNotes" TEXT,
    "isResolved" BOOLEAN NOT NULL DEFAULT false,
    "resolutionDate" TIMESTAMP(3),
    "resolutionNotes" TEXT,
    "performedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "collection_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_financial_profiles" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "totalPaid" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "totalOwed" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "onTimePayments" INTEGER NOT NULL DEFAULT 0,
    "latePayments" INTEGER NOT NULL DEFAULT 0,
    "missedPayments" INTEGER NOT NULL DEFAULT 0,
    "creditScore" INTEGER,
    "creditScoreDate" TIMESTAMP(3),
    "paymentReliability" TEXT,
    "collectionStatus" "CollectionStatus" NOT NULL DEFAULT 'current',
    "daysOverdue" INTEGER NOT NULL DEFAULT 0,
    "inCollections" BOOLEAN NOT NULL DEFAULT false,
    "collectionsDate" TIMESTAMP(3),
    "requiresDepositForAppointments" BOOLEAN NOT NULL DEFAULT false,
    "requiresPaymentPlan" BOOLEAN NOT NULL DEFAULT false,
    "maxCreditLimit" DOUBLE PRECISION,
    "lastCalculated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_financial_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "india_insurance_schemes" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "schemeType" "IndiaInsuranceSchemeType" NOT NULL,
    "schemeName" TEXT NOT NULL,
    "ayushmanBharatCardNumber" TEXT,
    "ayushmanBharatStatus" "AyushmanBharatStatus",
    "familyId" TEXT,
    "coverageAmount" DOUBLE PRECISION,
    "aadhaarLinked" BOOLEAN NOT NULL DEFAULT false,
    "aadhaarNumber" TEXT,
    "cghsBeneficiaryId" TEXT,
    "cghsCardNumber" TEXT,
    "cghsCategory" TEXT,
    "esicNumber" TEXT,
    "esicDispensary" TEXT,
    "esicCoverageType" TEXT,
    "stateSchemeId" TEXT,
    "stateName" TEXT,
    "stateSchemeName" TEXT,
    "insuranceCompany" TEXT,
    "policyNumber" TEXT,
    "policyStartDate" TIMESTAMP(3),
    "policyEndDate" TIMESTAMP(3),
    "tpaName" TEXT,
    "tpaId" TEXT,
    "tpaContactNumber" TEXT,
    "tpaEmail" TEXT,
    "preAuthRequired" BOOLEAN NOT NULL DEFAULT false,
    "preAuthNumber" TEXT,
    "preAuthDate" TIMESTAMP(3),
    "preAuthAmount" DOUBLE PRECISION,
    "preAuthStatus" TEXT,
    "dentalCoverageIncluded" BOOLEAN NOT NULL DEFAULT false,
    "coveredProcedures" JSONB,
    "annualLimit" DOUBLE PRECISION,
    "utilizationAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lastVerifiedDate" TIMESTAMP(3),
    "verifiedBy" TEXT,
    "verificationNotes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "india_insurance_schemes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "india_gst_invoices" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "invoiceDate" TIMESTAMP(3) NOT NULL,
    "invoiceType" "InvoiceType" NOT NULL,
    "patientId" TEXT,
    "customerName" TEXT NOT NULL,
    "customerGSTIN" TEXT,
    "customerAddress" TEXT NOT NULL,
    "customerState" TEXT NOT NULL,
    "customerPAN" TEXT,
    "practiceGSTIN" TEXT NOT NULL,
    "practiceState" TEXT NOT NULL,
    "lineItems" JSONB NOT NULL,
    "taxableAmount" DOUBLE PRECISION NOT NULL,
    "cgstAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sgstAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "igstAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalTax" DOUBLE PRECISION NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "eInvoiceRequired" BOOLEAN NOT NULL DEFAULT false,
    "irn" TEXT,
    "ackNumber" TEXT,
    "ackDate" TIMESTAMP(3),
    "qrCode" TEXT,
    "gstr1Filed" BOOLEAN NOT NULL DEFAULT false,
    "gstr1Period" TEXT,
    "gstr1FileDate" TIMESTAMP(3),
    "paymentId" TEXT,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'pending',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "india_gst_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "india_tax_configurations" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "gstin" TEXT NOT NULL,
    "gstRegisteredDate" TIMESTAMP(3) NOT NULL,
    "gstStatus" TEXT NOT NULL DEFAULT 'active',
    "gstType" TEXT NOT NULL,
    "legalBusinessName" TEXT NOT NULL,
    "tradeName" TEXT,
    "businessAddress" TEXT NOT NULL,
    "stateCode" TEXT NOT NULL,
    "panNumber" TEXT NOT NULL,
    "hsnSacCodes" JSONB,
    "defaultGSTRate" DOUBLE PRECISION NOT NULL DEFAULT 18.0,
    "exemptedServices" JSONB,
    "itcEnabled" BOOLEAN NOT NULL DEFAULT true,
    "itcRules" JSONB,
    "eInvoicingEnabled" BOOLEAN NOT NULL DEFAULT false,
    "eInvoiceThreshold" DOUBLE PRECISION NOT NULL DEFAULT 10000000,
    "irpUsername" TEXT,
    "irpApiKey" TEXT,
    "eInvoiceProvider" TEXT,
    "gstr1FilingFrequency" TEXT NOT NULL DEFAULT 'monthly',
    "gstr3bFilingDay" INTEGER NOT NULL DEFAULT 20,
    "gstPortalUsername" TEXT,
    "gstPortalApiKey" TEXT,
    "tdsApplicable" BOOLEAN NOT NULL DEFAULT false,
    "tdsRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "tanNumber" TEXT,
    "professionalTaxApplicable" BOOLEAN NOT NULL DEFAULT false,
    "professionalTaxAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ptRegistrationNumber" TEXT,
    "lastGSTR1Filed" TIMESTAMP(3),
    "lastGSTR3BFiled" TIMESTAMP(3),
    "nextFilingDue" TIMESTAMP(3),
    "penalties" JSONB,
    "notices" JSONB,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "india_tax_configurations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "india_payment_integrations" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "paymentMethod" "IndiaPaymentMethod" NOT NULL,
    "providerName" TEXT NOT NULL,
    "merchantId" TEXT NOT NULL,
    "merchantKey" TEXT,
    "apiKey" TEXT,
    "apiSecret" TEXT,
    "webhookSecret" TEXT,
    "callbackUrl" TEXT,
    "webhookUrl" TEXT,
    "upiId" TEXT,
    "upiQRCode" TEXT,
    "emiEnabled" BOOLEAN NOT NULL DEFAULT false,
    "emiProviders" JSONB,
    "minEmiAmount" DOUBLE PRECISION,
    "emiTenures" JSONB,
    "interestRates" JSONB,
    "status" "PaymentGatewayStatus" NOT NULL DEFAULT 'active',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "minTransactionAmount" DOUBLE PRECISION,
    "maxTransactionAmount" DOUBLE PRECISION,
    "dailyLimit" DOUBLE PRECISION,
    "settlementCycle" TEXT,
    "bankAccountNumber" TEXT,
    "ifscCode" TEXT,
    "bankName" TEXT,
    "transactionFeePercentage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "transactionFeeFixed" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gstOnFees" DOUBLE PRECISION NOT NULL DEFAULT 18.0,
    "testMode" BOOLEAN NOT NULL DEFAULT true,
    "testMerchantId" TEXT,
    "testApiKey" TEXT,
    "totalTransactions" INTEGER NOT NULL DEFAULT 0,
    "totalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "successRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "india_payment_integrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "multi_currency_prices" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "procedureCode" TEXT NOT NULL,
    "procedureName" TEXT NOT NULL,
    "baseCurrency" TEXT NOT NULL,
    "basePrice" DOUBLE PRECISION NOT NULL,
    "regionalPrices" JSONB NOT NULL,
    "lastExchangeRateUpdate" TIMESTAMP(3),
    "exchangeRateSource" TEXT,
    "regionalAdjustments" JSONB,
    "marketSegment" TEXT,
    "competitorPricing" JSONB,
    "effectiveDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiryDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "multi_currency_prices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dental_images" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "imageType" "ImageType" NOT NULL,
    "imageDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "toothNumbers" JSONB,
    "storageProvider" "StorageProvider" NOT NULL,
    "storageUrl" TEXT NOT NULL,
    "storagePath" TEXT,
    "storageRegion" TEXT,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "thumbnailUrl" TEXT,
    "thumbnailGenerated" BOOLEAN NOT NULL DEFAULT false,
    "isDicom" BOOLEAN NOT NULL DEFAULT false,
    "dicomStudyId" TEXT,
    "dicomSeriesId" TEXT,
    "dicomSopId" TEXT,
    "dicomMetadata" JSONB,
    "isCompressed" BOOLEAN NOT NULL DEFAULT false,
    "compressionFormat" TEXT,
    "originalFileSize" INTEGER,
    "annotations" JSONB,
    "capturedBy" TEXT NOT NULL,
    "orderedBy" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dental_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_image_predictions" (
    "id" TEXT NOT NULL,
    "dentalImageId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "aiModelId" TEXT NOT NULL,
    "modelVersion" TEXT NOT NULL,
    "predictionType" "PredictionType" NOT NULL,
    "predictions" JSONB NOT NULL,
    "overallConfidence" DOUBLE PRECISION NOT NULL,
    "providerReviewed" BOOLEAN NOT NULL DEFAULT false,
    "providerAction" "ProviderAction" NOT NULL DEFAULT 'pending_review',
    "reviewedBy" TEXT,
    "reviewDate" TIMESTAMP(3),
    "reviewNotes" TEXT,
    "feedbackProvided" BOOLEAN NOT NULL DEFAULT false,
    "feedbackData" JSONB,
    "inferenceTime" DOUBLE PRECISION,
    "inferenceDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_image_predictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_treatment_recommendations" (
    "id" TEXT NOT NULL,
    "treatmentPlanId" TEXT,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "aiModelId" TEXT NOT NULL,
    "modelVersion" TEXT NOT NULL,
    "diagnosis" TEXT NOT NULL,
    "clinicalFindings" JSONB NOT NULL,
    "recommendations" JSONB NOT NULL,
    "reasoning" TEXT NOT NULL,
    "evidenceReferences" JSONB,
    "providerAction" "ProviderAction" NOT NULL DEFAULT 'pending_review',
    "reviewedBy" TEXT,
    "reviewDate" TIMESTAMP(3),
    "selectedOption" INTEGER,
    "modifications" TEXT,
    "treatmentCompleted" BOOLEAN NOT NULL DEFAULT false,
    "completionDate" TIMESTAMP(3),
    "outcomeNotes" TEXT,
    "inferenceTime" DOUBLE PRECISION,
    "inferenceDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_treatment_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_models" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT,
    "modelName" TEXT NOT NULL,
    "modelType" "AIModelType" NOT NULL,
    "modelVersion" TEXT NOT NULL,
    "description" TEXT,
    "framework" TEXT,
    "architecture" TEXT,
    "trainingDate" TIMESTAMP(3),
    "datasetSize" INTEGER,
    "accuracy" DOUBLE PRECISION,
    "precision" DOUBLE PRECISION,
    "recall" DOUBLE PRECISION,
    "f1Score" DOUBLE PRECISION,
    "auc" DOUBLE PRECISION,
    "isExperimental" BOOLEAN NOT NULL DEFAULT false,
    "abTestGroup" TEXT,
    "abTestStartDate" TIMESTAMP(3),
    "abTestEndDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "deploymentUrl" TEXT,
    "apiKey" TEXT,
    "totalInferences" INTEGER NOT NULL DEFAULT 0,
    "successfulInferences" INTEGER NOT NULL DEFAULT 0,
    "averageInferenceTime" DOUBLE PRECISION,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_feedback_loops" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "predictionId" TEXT NOT NULL,
    "predictionType" TEXT NOT NULL,
    "aiModelId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "feedbackDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "feedbackAction" "ProviderAction" NOT NULL,
    "corrections" JSONB,
    "actualOutcome" TEXT,
    "outcomeDate" TIMESTAMP(3),
    "usedForRetraining" BOOLEAN NOT NULL DEFAULT false,
    "retrainingDate" TIMESTAMP(3),
    "improvedModelVersion" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_feedback_loops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinical_embeddings" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "patientId" TEXT,
    "content" TEXT NOT NULL,
    "embeddingModel" TEXT NOT NULL,
    "embeddingDimension" INTEGER NOT NULL,
    "embedding" TEXT NOT NULL,
    "vectorDBProvider" "VectorDBProvider",
    "vectorDBId" TEXT,
    "vectorDBIndex" TEXT,
    "metadata" JSONB,
    "searchCount" INTEGER NOT NULL DEFAULT 0,
    "lastSearched" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinical_embeddings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_portal_access" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "passwordSalt" TEXT NOT NULL,
    "lastPasswordChange" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
    "twoFactorMethod" "TwoFactorMethod" NOT NULL DEFAULT 'none',
    "twoFactorSecret" TEXT,
    "backupCodes" JSONB,
    "canViewRecords" BOOLEAN NOT NULL DEFAULT true,
    "canDownloadRecords" BOOLEAN NOT NULL DEFAULT true,
    "canShareRecords" BOOLEAN NOT NULL DEFAULT true,
    "canBookAppointments" BOOLEAN NOT NULL DEFAULT true,
    "canCancelAppointments" BOOLEAN NOT NULL DEFAULT true,
    "canViewBilling" BOOLEAN NOT NULL DEFAULT true,
    "canMakePayments" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginDate" TIMESTAMP(3),
    "lastLoginIP" TEXT,
    "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
    "accountLocked" BOOLEAN NOT NULL DEFAULT false,
    "lockoutUntil" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "activationDate" TIMESTAMP(3),
    "deactivationDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_portal_access_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_record_shares" (
    "id" TEXT NOT NULL,
    "patientPortalAccessId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "recipientName" TEXT NOT NULL,
    "recipientEmail" TEXT,
    "recipientFax" TEXT,
    "shareMethod" "ShareMethod" NOT NULL,
    "sharedRecords" JSONB NOT NULL,
    "secureToken" TEXT,
    "linkExpiry" TIMESTAMP(3),
    "linkPassword" TEXT,
    "maxDownloads" INTEGER,
    "downloadCount" INTEGER NOT NULL DEFAULT 0,
    "downloads" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "revokedDate" TIMESTAMP(3),
    "revokedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_record_shares_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_portal_activity" (
    "id" TEXT NOT NULL,
    "patientPortalAccessId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "activityType" "ActivityType" NOT NULL,
    "activityDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "description" TEXT,
    "entityType" TEXT,
    "entityId" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "location" TEXT,
    "isSuspicious" BOOLEAN NOT NULL DEFAULT false,
    "suspicionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "patient_portal_activity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_education_content" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "contentFormat" "EducationContentFormat" NOT NULL,
    "language" TEXT NOT NULL,
    "translations" JSONB,
    "contentUrl" TEXT NOT NULL,
    "thumbnailUrl" TEXT,
    "duration" INTEGER,
    "readingLevel" "ReadingLevel" NOT NULL,
    "readabilityScore" DOUBLE PRECISION,
    "category" TEXT NOT NULL,
    "tags" JSONB,
    "procedureCodes" JSONB,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "averageRating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "completionRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "publishDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_education_content_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_education_assignments" (
    "id" TEXT NOT NULL,
    "patientEducationContentId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "assignedBy" TEXT NOT NULL,
    "assignedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueDate" TIMESTAMP(3),
    "reason" TEXT,
    "viewed" BOOLEAN NOT NULL DEFAULT false,
    "viewedDate" TIMESTAMP(3),
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "completionDate" TIMESTAMP(3),
    "timeSpent" INTEGER,
    "quizTaken" BOOLEAN NOT NULL DEFAULT false,
    "quizScore" DOUBLE PRECISION,
    "quizAttempts" INTEGER NOT NULL DEFAULT 0,
    "comprehensionLevel" TEXT,
    "rating" INTEGER,
    "feedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_education_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treatment_visualizations" (
    "id" TEXT NOT NULL,
    "treatmentPlanId" TEXT,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "visualizationType" "VisualizationType" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "beforeImageUrl" TEXT,
    "afterImageUrl" TEXT,
    "simulationUrl" TEXT,
    "arModelUrl" TEXT,
    "model3DUrl" TEXT,
    "aiGenerated" BOOLEAN NOT NULL DEFAULT false,
    "aiModelId" TEXT,
    "generationDate" TIMESTAMP(3),
    "generationTime" DOUBLE PRECISION,
    "viewed" BOOLEAN NOT NULL DEFAULT false,
    "viewedDate" TIMESTAMP(3),
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "timeSpent" INTEGER,
    "patientReaction" TEXT,
    "patientQuestions" TEXT,
    "patientFeedback" TEXT,
    "influencedDecision" BOOLEAN NOT NULL DEFAULT false,
    "decisionOutcome" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "treatment_visualizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_logs" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "communicationType" "CommunicationType" NOT NULL,
    "purpose" "CommunicationPurpose" NOT NULL,
    "channel" TEXT NOT NULL,
    "subject" TEXT,
    "message" TEXT NOT NULL,
    "templateId" TEXT,
    "recipientPhone" TEXT,
    "recipientEmail" TEXT,
    "recipientWhatsApp" TEXT,
    "sentBy" TEXT,
    "sentDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deliveryStatus" TEXT NOT NULL DEFAULT 'pending',
    "deliveredDate" TIMESTAMP(3),
    "readDate" TIMESTAMP(3),
    "failureReason" TEXT,
    "isAutomated" BOOLEAN NOT NULL DEFAULT false,
    "campaignId" TEXT,
    "campaignName" TEXT,
    "responseReceived" BOOLEAN NOT NULL DEFAULT false,
    "responseDate" TIMESTAMP(3),
    "responseContent" TEXT,
    "cost" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "communication_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_engagement_scores" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "totalPoints" INTEGER NOT NULL DEFAULT 0,
    "currentLevel" INTEGER NOT NULL DEFAULT 1,
    "nextLevelPoints" INTEGER NOT NULL DEFAULT 100,
    "achievements" JSONB,
    "appointmentAttendanceRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "educationCompletionRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "portalUsageFrequency" INTEGER NOT NULL DEFAULT 0,
    "treatmentComplianceRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rewardsEarned" JSONB,
    "rewardsRedeemed" JSONB,
    "availableRewards" INTEGER NOT NULL DEFAULT 0,
    "currentStreak" INTEGER NOT NULL DEFAULT 0,
    "longestStreak" INTEGER NOT NULL DEFAULT 0,
    "lastActivityDate" TIMESTAMP(3),
    "rank" INTEGER,
    "percentile" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_engagement_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_profiles" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "specialties" JSONB NOT NULL,
    "biography" TEXT,
    "yearsOfExperience" INTEGER,
    "education" JSONB,
    "certifications" JSONB,
    "languages" JSONB,
    "memberships" JSONB,
    "photoUrl" TEXT,
    "acceptingNewPatients" BOOLEAN NOT NULL DEFAULT true,
    "availableDays" JSONB,
    "availableHours" TEXT,
    "publicEmail" TEXT,
    "publicPhone" TEXT,
    "websiteUrl" TEXT,
    "linkedinUrl" TEXT,
    "facebookUrl" TEXT,
    "instagramUrl" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "provider_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_reviews" (
    "id" TEXT NOT NULL,
    "providerProfileId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "title" TEXT,
    "review" TEXT NOT NULL,
    "reviewDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isModerated" BOOLEAN NOT NULL DEFAULT false,
    "moderatedBy" TEXT,
    "moderatedDate" TIMESTAMP(3),
    "moderationStatus" TEXT NOT NULL DEFAULT 'pending',
    "rejectionReason" TEXT,
    "providerResponse" TEXT,
    "responseDate" TIMESTAMP(3),
    "isVerifiedPatient" BOOLEAN NOT NULL DEFAULT false,
    "appointmentId" TEXT,
    "helpfulCount" INTEGER NOT NULL DEFAULT 0,
    "unhelpfulCount" INTEGER NOT NULL DEFAULT 0,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_statistics" (
    "id" TEXT NOT NULL,
    "providerProfileId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "totalPatients" INTEGER NOT NULL DEFAULT 0,
    "totalAppointments" INTEGER NOT NULL DEFAULT 0,
    "totalProcedures" INTEGER NOT NULL DEFAULT 0,
    "successRates" JSONB,
    "averageRating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalReviews" INTEGER NOT NULL DEFAULT 0,
    "recommendationRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "averageWaitTime" INTEGER,
    "appointmentNoShowRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "onTimeRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "treatmentAcceptanceRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "treatmentCompletionRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "averageRevenuePerPatient" DOUBLE PRECISION,
    "collectionRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lastCalculated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "provider_statistics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_items" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    "itemCode" TEXT,
    "category" "InventoryCategory" NOT NULL,
    "subcategory" TEXT,
    "description" TEXT,
    "supplierName" TEXT,
    "supplierContact" TEXT,
    "supplierEmail" TEXT,
    "catalogNumber" TEXT,
    "currentQuantity" INTEGER NOT NULL,
    "unit" "InventoryUnit" NOT NULL,
    "minimumQuantity" INTEGER NOT NULL,
    "maximumQuantity" INTEGER,
    "unitCost" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "lastPurchasePrice" DOUBLE PRECISION,
    "lastPurchaseDate" TIMESTAMP(3),
    "reorderPoint" INTEGER NOT NULL,
    "reorderQuantity" INTEGER NOT NULL,
    "autoReorder" BOOLEAN NOT NULL DEFAULT false,
    "lastReorderDate" TIMESTAMP(3),
    "hasExpiry" BOOLEAN NOT NULL DEFAULT false,
    "expiryDate" TIMESTAMP(3),
    "daysBeforeExpiryAlert" INTEGER NOT NULL DEFAULT 30,
    "batchNumber" TEXT,
    "lotNumber" TEXT,
    "storageLocation" TEXT,
    "storageConditions" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "discontinuedDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inventory_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_usage" (
    "id" TEXT NOT NULL,
    "inventoryItemId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "usageDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "quantity" INTEGER NOT NULL,
    "usageType" TEXT NOT NULL,
    "procedureId" TEXT,
    "procedureCode" TEXT,
    "patientId" TEXT,
    "unitCost" DOUBLE PRECISION NOT NULL,
    "totalCost" DOUBLE PRECISION NOT NULL,
    "usedBy" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_usage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "practice_benchmarks" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "benchmarkType" TEXT NOT NULL,
    "metricName" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "practiceValue" DOUBLE PRECISION NOT NULL,
    "networkAverage" DOUBLE PRECISION NOT NULL,
    "networkMedian" DOUBLE PRECISION NOT NULL,
    "networkMin" DOUBLE PRECISION NOT NULL,
    "networkMax" DOUBLE PRECISION NOT NULL,
    "percentile" INTEGER NOT NULL,
    "peerGroupSize" INTEGER NOT NULL,
    "peerGroupCriteria" JSONB,
    "previousPeriodValue" DOUBLE PRECISION,
    "changePercentage" DOUBLE PRECISION,
    "trend" TEXT,
    "recommendations" JSONB,
    "calculatedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "practice_benchmarks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_lifetime_values" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "predictedLTV" DOUBLE PRECISION NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "historicalRevenue" DOUBLE PRECISION NOT NULL,
    "averageVisitValue" DOUBLE PRECISION NOT NULL,
    "visitFrequency" DOUBLE PRECISION NOT NULL,
    "churnRisk" DOUBLE PRECISION NOT NULL,
    "churnRiskFactors" JSONB,
    "retentionRecommendations" JSONB,
    "segment" TEXT,
    "lastVisitDate" TIMESTAMP(3),
    "daysSinceLastVisit" INTEGER,
    "missedAppointments" INTEGER NOT NULL DEFAULT 0,
    "cancelledAppointments" INTEGER NOT NULL DEFAULT 0,
    "treatmentAcceptanceRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "treatmentCompletionRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "outstandingBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "referralCount" INTEGER NOT NULL DEFAULT 0,
    "referralRevenue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lastCalculated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_lifetime_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treatment_outcomes" (
    "id" TEXT NOT NULL,
    "treatmentProcedureId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "procedureCode" TEXT NOT NULL,
    "procedureName" TEXT NOT NULL,
    "treatmentDate" TIMESTAMP(3) NOT NULL,
    "providerId" TEXT NOT NULL,
    "followUpDate" TIMESTAMP(3),
    "outcomeStatus" TEXT NOT NULL,
    "outcomeNotes" TEXT,
    "clinicalSuccess" BOOLEAN NOT NULL DEFAULT false,
    "patientSatisfaction" INTEGER,
    "functionalSuccess" BOOLEAN NOT NULL DEFAULT false,
    "aestheticSuccess" BOOLEAN NOT NULL DEFAULT false,
    "hasComplications" BOOLEAN NOT NULL DEFAULT false,
    "complications" JSONB,
    "expectedLongevity" INTEGER,
    "actualLongevity" INTEGER,
    "failureReason" TEXT,
    "materialUsed" TEXT,
    "materialBrand" TEXT,
    "materialPerformance" TEXT,
    "treatmentCost" DOUBLE PRECISION,
    "revisionRequired" BOOLEAN NOT NULL DEFAULT false,
    "revisionCost" DOUBLE PRECISION,
    "patientFeedback" TEXT,
    "wouldRecommend" BOOLEAN,
    "sharedForResearch" BOOLEAN NOT NULL DEFAULT false,
    "anonymizedData" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "treatment_outcomes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cross_practice_insights" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT,
    "insightType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "practiceCount" INTEGER NOT NULL,
    "patientCount" INTEGER NOT NULL,
    "procedureCount" INTEGER NOT NULL,
    "findings" JSONB NOT NULL,
    "recommendations" JSONB NOT NULL,
    "evidenceLevel" TEXT NOT NULL,
    "confidenceScore" DOUBLE PRECISION NOT NULL,
    "materialAnalysis" JSONB,
    "applicableSpecialties" JSONB,
    "applicableRegions" JSONB,
    "publishedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "implementationCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cross_practice_insights_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_training_progress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "onboardingStartDate" TIMESTAMP(3),
    "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false,
    "onboardingCompletionDate" TIMESTAMP(3),
    "onboardingProgress" INTEGER NOT NULL DEFAULT 0,
    "featureAdoption" JSONB,
    "skillLevels" JSONB,
    "trainingModules" JSONB,
    "certifications" JSONB,
    "averageTaskCompletionTime" DOUBLE PRECISION,
    "errorRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "helpRequestFrequency" INTEGER NOT NULL DEFAULT 0,
    "lastTrainingDate" TIMESTAMP(3),
    "lastAssessmentDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_training_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contextual_help" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT,
    "helpKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "helpType" TEXT NOT NULL,
    "pageUrl" TEXT,
    "elementId" TEXT,
    "triggerType" TEXT,
    "language" TEXT NOT NULL DEFAULT 'en',
    "translations" JSONB,
    "videoUrl" TEXT,
    "imageUrl" TEXT,
    "gifUrl" TEXT,
    "userRoles" JSONB,
    "skillLevel" TEXT,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "helpfulCount" INTEGER NOT NULL DEFAULT 0,
    "unhelpfulCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contextual_help_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_wizards" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT,
    "wizardName" TEXT NOT NULL,
    "description" TEXT,
    "workflowType" TEXT NOT NULL,
    "steps" JSONB NOT NULL,
    "requiredSteps" INTEGER NOT NULL,
    "optionalSteps" INTEGER NOT NULL,
    "applicableRoles" JSONB,
    "startedCount" INTEGER NOT NULL DEFAULT 0,
    "completedCount" INTEGER NOT NULL DEFAULT 0,
    "abandonedCount" INTEGER NOT NULL DEFAULT 0,
    "averageCompletionTime" DOUBLE PRECISION,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workflow_wizards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quick_actions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "actionName" TEXT NOT NULL,
    "actionType" TEXT NOT NULL,
    "description" TEXT,
    "actionUrl" TEXT,
    "actionData" JSONB,
    "keyboardShortcut" TEXT,
    "iconName" TEXT,
    "iconColor" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "lastUsed" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quick_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consent_forms" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "consentType" TEXT NOT NULL,
    "procedureCode" TEXT,
    "procedureName" TEXT,
    "formTitle" TEXT NOT NULL,
    "formContent" TEXT NOT NULL,
    "formVersion" TEXT NOT NULL DEFAULT '1.0',
    "patientSignature" TEXT,
    "signedDate" TIMESTAMP(3),
    "signedBy" TEXT,
    "witnessSignature" TEXT,
    "witnessName" TEXT,
    "witnessDate" TIMESTAMP(3),
    "providerId" TEXT NOT NULL,
    "explainedBy" TEXT,
    "status" "ConsentStatus" NOT NULL DEFAULT 'pending',
    "revokedDate" TIMESTAMP(3),
    "revocationReason" TEXT,
    "expiryDate" TIMESTAMP(3),
    "ipAddress" TEXT,
    "deviceInfo" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "consent_forms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "referrals" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "referralType" TEXT NOT NULL,
    "referralReason" TEXT NOT NULL,
    "urgency" TEXT NOT NULL DEFAULT 'routine',
    "referringProviderId" TEXT NOT NULL,
    "specialistName" TEXT NOT NULL,
    "specialistContact" TEXT,
    "specialistEmail" TEXT,
    "specialistFax" TEXT,
    "diagnosis" TEXT,
    "clinicalFindings" TEXT,
    "attachedImages" JSONB,
    "attachedDocuments" JSONB,
    "status" "ReferralStatus" NOT NULL DEFAULT 'pending',
    "sentDate" TIMESTAMP(3),
    "acknowledgedDate" TIMESTAMP(3),
    "appointmentDate" TIMESTAMP(3),
    "completedDate" TIMESTAMP(3),
    "specialistResponse" TEXT,
    "treatmentProvided" TEXT,
    "followUpRecommendations" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "referrals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescriptions" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "medicationName" TEXT NOT NULL,
    "genericName" TEXT,
    "dosage" TEXT NOT NULL,
    "form" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "quantity" TEXT NOT NULL,
    "refills" INTEGER NOT NULL DEFAULT 0,
    "instructions" TEXT NOT NULL,
    "warnings" TEXT,
    "prescribedBy" TEXT NOT NULL,
    "prescribedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ePrescriptionEnabled" BOOLEAN NOT NULL DEFAULT false,
    "ePrescriptionId" TEXT,
    "ePrescriptionStatus" TEXT,
    "pharmacyName" TEXT,
    "pharmacyContact" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "filledDate" TIMESTAMP(3),
    "cancelledDate" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sterilization_cycles" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "cycleNumber" TEXT NOT NULL,
    "cycleDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "method" "SterilizationMethod" NOT NULL,
    "equipmentId" TEXT NOT NULL,
    "equipmentName" TEXT NOT NULL,
    "temperature" DOUBLE PRECISION,
    "pressure" DOUBLE PRECISION,
    "duration" INTEGER,
    "chemicalIndicator" TEXT,
    "instruments" JSONB NOT NULL,
    "biologicalIndicatorUsed" BOOLEAN NOT NULL DEFAULT false,
    "biologicalIndicatorResult" TEXT,
    "biologicalIndicatorDate" TIMESTAMP(3),
    "status" "SterilizationStatus" NOT NULL DEFAULT 'pending',
    "operatorId" TEXT NOT NULL,
    "complianceChecklist" JSONB,
    "printoutAttached" BOOLEAN NOT NULL DEFAULT false,
    "printoutUrl" TEXT,
    "failureReason" TEXT,
    "correctiveAction" TEXT,
    "reprocessed" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sterilization_cycles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patient_health_wallets" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "walletAddress" TEXT NOT NULL,
    "blockchainNetwork" "BlockchainNetwork" NOT NULL,
    "publicKey" TEXT NOT NULL,
    "encryptedPrivateKey" TEXT,
    "patientControlled" BOOLEAN NOT NULL DEFAULT true,
    "recoveryPhrase" TEXT,
    "grantedPermissions" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_health_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "health_data_nfts" (
    "id" TEXT NOT NULL,
    "patientHealthWalletId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "nftType" "NFTType" NOT NULL,
    "tokenId" TEXT NOT NULL,
    "contractAddress" TEXT NOT NULL,
    "blockchainNetwork" "BlockchainNetwork" NOT NULL,
    "metadataUri" TEXT NOT NULL,
    "metadataHash" TEXT NOT NULL,
    "dataType" TEXT NOT NULL,
    "dataId" TEXT NOT NULL,
    "dataHash" TEXT NOT NULL,
    "mintedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mintedBy" TEXT NOT NULL,
    "transactionHash" TEXT NOT NULL,
    "transferHistory" JSONB,
    "accessGrants" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "burnedDate" TIMESTAMP(3),
    "burnTransactionHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "health_data_nfts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "smart_insurance_contracts" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "contractAddress" TEXT NOT NULL,
    "blockchainNetwork" "BlockchainNetwork" NOT NULL,
    "contractType" TEXT NOT NULL,
    "insuranceProvider" TEXT NOT NULL,
    "policyNumber" TEXT NOT NULL,
    "coverageAmount" DOUBLE PRECISION NOT NULL,
    "deductible" DOUBLE PRECISION NOT NULL,
    "contractCode" TEXT,
    "contractABI" JSONB,
    "automationRules" JSONB NOT NULL,
    "deployedDate" TIMESTAMP(3),
    "deployedBy" TEXT,
    "deploymentTransactionHash" TEXT,
    "status" "SmartContractStatus" NOT NULL DEFAULT 'pending',
    "executionHistory" JSONB,
    "escrowBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "terminatedDate" TIMESTAMP(3),
    "terminationReason" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "smart_insurance_contracts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "device_integrations" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "deviceType" "DeviceType" NOT NULL,
    "deviceName" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "modelNumber" TEXT NOT NULL,
    "serialNumber" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "pairingCode" TEXT,
    "pairedDate" TIMESTAMP(3),
    "lastSyncDate" TIMESTAMP(3),
    "status" "DeviceStatus" NOT NULL DEFAULT 'unpaired',
    "batteryLevel" INTEGER,
    "firmwareVersion" TEXT,
    "lastOnline" TIMESTAMP(3),
    "syncFrequency" TEXT,
    "dataRetentionDays" INTEGER NOT NULL DEFAULT 90,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "device_integrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "device_data_streams" (
    "id" TEXT NOT NULL,
    "deviceIntegrationId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "dataType" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "value" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "metadata" JSONB,
    "isAnomaly" BOOLEAN NOT NULL DEFAULT false,
    "anomalyScore" DOUBLE PRECISION,
    "anomalyReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "device_data_streams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "device_alerts" (
    "id" TEXT NOT NULL,
    "deviceIntegrationId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "alertType" TEXT NOT NULL,
    "severity" "AlertSeverity" NOT NULL,
    "message" TEXT NOT NULL,
    "alertDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "triggerData" JSONB,
    "providerNotified" BOOLEAN NOT NULL DEFAULT false,
    "notifiedProviderId" TEXT,
    "notificationDate" TIMESTAMP(3),
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolvedDate" TIMESTAMP(3),
    "resolvedBy" TEXT,
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "device_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "genomic_profiles" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "testType" "GeneticTestType" NOT NULL,
    "testProvider" TEXT NOT NULL,
    "testDate" TIMESTAMP(3) NOT NULL,
    "testId" TEXT,
    "rawDataUrl" TEXT,
    "rawDataHash" TEXT,
    "geneticMarkers" JSONB NOT NULL,
    "consentSigned" BOOLEAN NOT NULL DEFAULT false,
    "consentDate" TIMESTAMP(3),
    "consentFormId" TEXT,
    "allowResearchUse" BOOLEAN NOT NULL DEFAULT false,
    "allowFamilySharing" BOOLEAN NOT NULL DEFAULT false,
    "dataRetentionYears" INTEGER NOT NULL DEFAULT 10,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "genomic_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "genetic_risk_factors" (
    "id" TEXT NOT NULL,
    "genomicProfileId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "condition" TEXT NOT NULL,
    "gene" TEXT NOT NULL,
    "variant" TEXT NOT NULL,
    "riskLevel" TEXT NOT NULL,
    "riskScore" DOUBLE PRECISION,
    "clinicalSignificance" TEXT,
    "evidenceLevel" TEXT,
    "recommendations" JSONB,
    "preventiveMeasures" JSONB,
    "monitoringRequired" BOOLEAN NOT NULL DEFAULT false,
    "monitoringFrequency" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "genetic_risk_factors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pharmacogenomic_profiles" (
    "id" TEXT NOT NULL,
    "genomicProfileId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "drugMetabolism" JSONB NOT NULL,
    "anesthesiaConsiderations" JSONB,
    "adverseReactionRisks" JSONB,
    "doseAdjustments" JSONB,
    "alternativeMedications" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pharmacogenomic_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "immersive_treatment_visualizations" (
    "id" TEXT NOT NULL,
    "treatmentPlanId" TEXT,
    "patientId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "deviceType" "ImmersiveDeviceType" NOT NULL,
    "experienceType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "contentUrl" TEXT NOT NULL,
    "model3DUrl" TEXT,
    "simulationUrl" TEXT,
    "sessionDuration" INTEGER,
    "interactionCount" INTEGER NOT NULL DEFAULT 0,
    "viewAngles" JSONB,
    "immersionRating" INTEGER,
    "understandingImproved" BOOLEAN,
    "feedback" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "immersive_treatment_visualizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quantum_encryption_keys" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "keyId" TEXT NOT NULL,
    "algorithm" TEXT NOT NULL,
    "keyLength" INTEGER NOT NULL,
    "publicKey" TEXT NOT NULL,
    "encryptedPrivateKey" TEXT NOT NULL,
    "quantumResistant" BOOLEAN NOT NULL DEFAULT true,
    "securityLevel" INTEGER NOT NULL,
    "createdDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiryDate" TIMESTAMP(3) NOT NULL,
    "rotationSchedule" TEXT NOT NULL,
    "lastRotated" TIMESTAMP(3),
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "lastUsed" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "revokedDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quantum_encryption_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quantum_optimization_jobs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "jobType" TEXT NOT NULL,
    "algorithm" "QuantumAlgorithm" NOT NULL,
    "description" TEXT,
    "inputData" JSONB NOT NULL,
    "constraints" JSONB,
    "provider" TEXT NOT NULL,
    "qubitsUsed" INTEGER,
    "circuitDepth" INTEGER,
    "submittedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedDate" TIMESTAMP(3),
    "completedDate" TIMESTAMP(3),
    "executionTime" DOUBLE PRECISION,
    "status" "QuantumJobStatus" NOT NULL DEFAULT 'queued',
    "results" JSONB,
    "classicalComparison" JSONB,
    "improvementPercentage" DOUBLE PRECISION,
    "cost" DOUBLE PRECISION,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "errorMessage" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quantum_optimization_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "changedFields" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "isSuspicious" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tenant_config_tenantId_key" ON "tenant_config"("tenantId");

-- CreateIndex
CREATE INDEX "tenant_config_tenantId_idx" ON "tenant_config"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_tenantId_idx" ON "users"("tenantId");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_isActive_idx" ON "users"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_sessionToken_key" ON "user_sessions"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_refreshToken_key" ON "user_sessions"("refreshToken");

-- CreateIndex
CREATE INDEX "user_sessions_tenantId_idx" ON "user_sessions"("tenantId");

-- CreateIndex
CREATE INDEX "user_sessions_userId_idx" ON "user_sessions"("userId");

-- CreateIndex
CREATE INDEX "user_sessions_sessionToken_idx" ON "user_sessions"("sessionToken");

-- CreateIndex
CREATE INDEX "user_sessions_refreshToken_idx" ON "user_sessions"("refreshToken");

-- CreateIndex
CREATE INDEX "user_sessions_isActive_idx" ON "user_sessions"("isActive");

-- CreateIndex
CREATE INDEX "user_sessions_expiresAt_idx" ON "user_sessions"("expiresAt");

-- CreateIndex
CREATE INDEX "regional_compliance_tenantId_idx" ON "regional_compliance"("tenantId");

-- CreateIndex
CREATE INDEX "regional_compliance_region_idx" ON "regional_compliance"("region");

-- CreateIndex
CREATE INDEX "regional_compliance_country_idx" ON "regional_compliance"("country");

-- CreateIndex
CREATE INDEX "regional_compliance_complianceStatus_idx" ON "regional_compliance"("complianceStatus");

-- CreateIndex
CREATE INDEX "localization_content_tenantId_language_idx" ON "localization_content"("tenantId", "language");

-- CreateIndex
CREATE INDEX "localization_content_contentKey_idx" ON "localization_content"("contentKey");

-- CreateIndex
CREATE INDEX "localization_content_contentType_idx" ON "localization_content"("contentType");

-- CreateIndex
CREATE INDEX "localization_content_isActive_idx" ON "localization_content"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "localization_content_tenantId_language_contentKey_key" ON "localization_content"("tenantId", "language", "contentKey");

-- CreateIndex
CREATE INDEX "patients_tenantId_idx" ON "patients"("tenantId");

-- CreateIndex
CREATE INDEX "patients_tenantId_lastName_firstName_idx" ON "patients"("tenantId", "lastName", "firstName");

-- CreateIndex
CREATE INDEX "patients_phone_idx" ON "patients"("phone");

-- CreateIndex
CREATE INDEX "patients_email_idx" ON "patients"("email");

-- CreateIndex
CREATE INDEX "patients_status_idx" ON "patients"("status");

-- CreateIndex
CREATE UNIQUE INDEX "medical_histories_patientId_key" ON "medical_histories"("patientId");

-- CreateIndex
CREATE INDEX "medical_histories_tenantId_idx" ON "medical_histories"("tenantId");

-- CreateIndex
CREATE INDEX "medical_histories_patientId_idx" ON "medical_histories"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "patient_comfort_preferences_patientId_key" ON "patient_comfort_preferences"("patientId");

-- CreateIndex
CREATE INDEX "patient_comfort_preferences_tenantId_idx" ON "patient_comfort_preferences"("tenantId");

-- CreateIndex
CREATE INDEX "patient_comfort_preferences_patientId_idx" ON "patient_comfort_preferences"("patientId");

-- CreateIndex
CREATE INDEX "tooth_charts_tenantId_idx" ON "tooth_charts"("tenantId");

-- CreateIndex
CREATE INDEX "tooth_charts_patientId_idx" ON "tooth_charts"("patientId");

-- CreateIndex
CREATE INDEX "tooth_charts_patientId_chartDate_idx" ON "tooth_charts"("patientId", "chartDate" DESC);

-- CreateIndex
CREATE INDEX "tooth_charts_tenantId_chartDate_idx" ON "tooth_charts"("tenantId", "chartDate" DESC);

-- CreateIndex
CREATE INDEX "tooth_statuses_tenantId_idx" ON "tooth_statuses"("tenantId");

-- CreateIndex
CREATE INDEX "tooth_statuses_toothChartId_idx" ON "tooth_statuses"("toothChartId");

-- CreateIndex
CREATE INDEX "tooth_statuses_toothNumber_idx" ON "tooth_statuses"("toothNumber");

-- CreateIndex
CREATE INDEX "tooth_statuses_toothStatus_idx" ON "tooth_statuses"("toothStatus");

-- CreateIndex
CREATE UNIQUE INDEX "tooth_statuses_toothChartId_toothNumber_key" ON "tooth_statuses"("toothChartId", "toothNumber");

-- CreateIndex
CREATE INDEX "periodontal_charts_tenantId_idx" ON "periodontal_charts"("tenantId");

-- CreateIndex
CREATE INDEX "periodontal_charts_patientId_idx" ON "periodontal_charts"("patientId");

-- CreateIndex
CREATE INDEX "periodontal_charts_patientId_examDate_idx" ON "periodontal_charts"("patientId", "examDate" DESC);

-- CreateIndex
CREATE INDEX "periodontal_charts_tenantId_examDate_idx" ON "periodontal_charts"("tenantId", "examDate" DESC);

-- CreateIndex
CREATE INDEX "periodontal_measurements_tenantId_idx" ON "periodontal_measurements"("tenantId");

-- CreateIndex
CREATE INDEX "periodontal_measurements_periodontalChartId_idx" ON "periodontal_measurements"("periodontalChartId");

-- CreateIndex
CREATE INDEX "periodontal_measurements_toothNumber_idx" ON "periodontal_measurements"("toothNumber");

-- CreateIndex
CREATE UNIQUE INDEX "periodontal_measurements_periodontalChartId_toothNumber_key" ON "periodontal_measurements"("periodontalChartId", "toothNumber");

-- CreateIndex
CREATE UNIQUE INDEX "periodontal_disease_staging_periodontalChartId_key" ON "periodontal_disease_staging"("periodontalChartId");

-- CreateIndex
CREATE INDEX "periodontal_disease_staging_tenantId_idx" ON "periodontal_disease_staging"("tenantId");

-- CreateIndex
CREATE INDEX "periodontal_disease_staging_periodontalChartId_idx" ON "periodontal_disease_staging"("periodontalChartId");

-- CreateIndex
CREATE INDEX "periodontal_disease_staging_stage_idx" ON "periodontal_disease_staging"("stage");

-- CreateIndex
CREATE INDEX "periodontal_disease_staging_grade_idx" ON "periodontal_disease_staging"("grade");

-- CreateIndex
CREATE INDEX "periodontal_disease_staging_diagnosedDate_idx" ON "periodontal_disease_staging"("diagnosedDate" DESC);

-- CreateIndex
CREATE INDEX "endodontic_treatments_tenantId_idx" ON "endodontic_treatments"("tenantId");

-- CreateIndex
CREATE INDEX "endodontic_treatments_patientId_idx" ON "endodontic_treatments"("patientId");

-- CreateIndex
CREATE INDEX "endodontic_treatments_toothNumber_idx" ON "endodontic_treatments"("toothNumber");

-- CreateIndex
CREATE INDEX "endodontic_treatments_patientId_toothNumber_treatmentDate_idx" ON "endodontic_treatments"("patientId", "toothNumber", "treatmentDate" DESC);

-- CreateIndex
CREATE INDEX "endodontic_treatments_tenantId_treatmentDate_idx" ON "endodontic_treatments"("tenantId", "treatmentDate" DESC);

-- CreateIndex
CREATE INDEX "endodontic_treatments_completedBy_idx" ON "endodontic_treatments"("completedBy");

-- CreateIndex
CREATE INDEX "endodontic_treatments_followUpDate_idx" ON "endodontic_treatments"("followUpDate");

-- CreateIndex
CREATE INDEX "orthodontic_treatments_tenantId_idx" ON "orthodontic_treatments"("tenantId");

-- CreateIndex
CREATE INDEX "orthodontic_treatments_patientId_idx" ON "orthodontic_treatments"("patientId");

-- CreateIndex
CREATE INDEX "orthodontic_treatments_status_idx" ON "orthodontic_treatments"("status");

-- CreateIndex
CREATE INDEX "orthodontic_treatments_patientId_startDate_idx" ON "orthodontic_treatments"("patientId", "startDate" DESC);

-- CreateIndex
CREATE INDEX "orthodontic_treatments_tenantId_startDate_idx" ON "orthodontic_treatments"("tenantId", "startDate" DESC);

-- CreateIndex
CREATE INDEX "orthodontic_treatments_treatingOrthodontist_idx" ON "orthodontic_treatments"("treatingOrthodontist");

-- CreateIndex
CREATE INDEX "orthodontic_appointments_tenantId_idx" ON "orthodontic_appointments"("tenantId");

-- CreateIndex
CREATE INDEX "orthodontic_appointments_orthodonticTreatmentId_idx" ON "orthodontic_appointments"("orthodonticTreatmentId");

-- CreateIndex
CREATE INDEX "orthodontic_appointments_orthodonticTreatmentId_visitDate_idx" ON "orthodontic_appointments"("orthodonticTreatmentId", "visitDate" DESC);

-- CreateIndex
CREATE INDEX "orthodontic_appointments_visitDate_idx" ON "orthodontic_appointments"("visitDate");

-- CreateIndex
CREATE INDEX "orthodontic_appointments_performedBy_idx" ON "orthodontic_appointments"("performedBy");

-- CreateIndex
CREATE INDEX "cephalometric_analyses_tenantId_idx" ON "cephalometric_analyses"("tenantId");

-- CreateIndex
CREATE INDEX "cephalometric_analyses_orthodonticTreatmentId_idx" ON "cephalometric_analyses"("orthodonticTreatmentId");

-- CreateIndex
CREATE INDEX "cephalometric_analyses_orthodonticTreatmentId_analysisDate_idx" ON "cephalometric_analyses"("orthodonticTreatmentId", "analysisDate" DESC);

-- CreateIndex
CREATE INDEX "cephalometric_analyses_analysisDate_idx" ON "cephalometric_analyses"("analysisDate");

-- CreateIndex
CREATE INDEX "cephalometric_analyses_analyzedBy_idx" ON "cephalometric_analyses"("analyzedBy");

-- CreateIndex
CREATE INDEX "cephalometric_analyses_aiAssisted_idx" ON "cephalometric_analyses"("aiAssisted");

-- CreateIndex
CREATE INDEX "treatment_plans_tenantId_idx" ON "treatment_plans"("tenantId");

-- CreateIndex
CREATE INDEX "treatment_plans_patientId_idx" ON "treatment_plans"("patientId");

-- CreateIndex
CREATE INDEX "treatment_plans_patientId_createdAt_idx" ON "treatment_plans"("patientId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "treatment_plans_status_idx" ON "treatment_plans"("status");

-- CreateIndex
CREATE INDEX "treatment_plans_createdBy_idx" ON "treatment_plans"("createdBy");

-- CreateIndex
CREATE INDEX "treatment_plans_isAiGenerated_idx" ON "treatment_plans"("isAiGenerated");

-- CreateIndex
CREATE INDEX "treatment_phases_tenantId_idx" ON "treatment_phases"("tenantId");

-- CreateIndex
CREATE INDEX "treatment_phases_treatmentPlanId_idx" ON "treatment_phases"("treatmentPlanId");

-- CreateIndex
CREATE INDEX "treatment_phases_status_idx" ON "treatment_phases"("status");

-- CreateIndex
CREATE UNIQUE INDEX "treatment_phases_treatmentPlanId_phaseNumber_key" ON "treatment_phases"("treatmentPlanId", "phaseNumber");

-- CreateIndex
CREATE INDEX "treatment_procedures_tenantId_idx" ON "treatment_procedures"("tenantId");

-- CreateIndex
CREATE INDEX "treatment_procedures_treatmentPlanId_idx" ON "treatment_procedures"("treatmentPlanId");

-- CreateIndex
CREATE INDEX "treatment_procedures_treatmentPhaseId_idx" ON "treatment_procedures"("treatmentPhaseId");

-- CreateIndex
CREATE INDEX "treatment_procedures_status_idx" ON "treatment_procedures"("status");

-- CreateIndex
CREATE INDEX "treatment_procedures_toothNumber_idx" ON "treatment_procedures"("toothNumber");

-- CreateIndex
CREATE INDEX "treatment_procedures_procedureCode_idx" ON "treatment_procedures"("procedureCode");

-- CreateIndex
CREATE INDEX "treatment_procedures_scheduledDate_idx" ON "treatment_procedures"("scheduledDate");

-- CreateIndex
CREATE INDEX "treatment_procedures_assignedProvider_idx" ON "treatment_procedures"("assignedProvider");

-- CreateIndex
CREATE UNIQUE INDEX "smart_treatment_plans_treatmentPlanId_key" ON "smart_treatment_plans"("treatmentPlanId");

-- CreateIndex
CREATE INDEX "smart_treatment_plans_tenantId_idx" ON "smart_treatment_plans"("tenantId");

-- CreateIndex
CREATE INDEX "smart_treatment_plans_treatmentPlanId_idx" ON "smart_treatment_plans"("treatmentPlanId");

-- CreateIndex
CREATE INDEX "smart_treatment_plans_providerAction_idx" ON "smart_treatment_plans"("providerAction");

-- CreateIndex
CREATE INDEX "smart_treatment_plans_generatedDate_idx" ON "smart_treatment_plans"("generatedDate" DESC);

-- CreateIndex
CREATE INDEX "clinical_notes_tenantId_idx" ON "clinical_notes"("tenantId");

-- CreateIndex
CREATE INDEX "clinical_notes_patientId_idx" ON "clinical_notes"("patientId");

-- CreateIndex
CREATE INDEX "clinical_notes_patientId_noteDate_idx" ON "clinical_notes"("patientId", "noteDate" DESC);

-- CreateIndex
CREATE INDEX "clinical_notes_noteType_idx" ON "clinical_notes"("noteType");

-- CreateIndex
CREATE INDEX "clinical_notes_createdBy_idx" ON "clinical_notes"("createdBy");

-- CreateIndex
CREATE INDEX "clinical_notes_signedBy_idx" ON "clinical_notes"("signedBy");

-- CreateIndex
CREATE INDEX "clinical_notes_appointmentId_idx" ON "clinical_notes"("appointmentId");

-- CreateIndex
CREATE INDEX "procedure_notes_tenantId_idx" ON "procedure_notes"("tenantId");

-- CreateIndex
CREATE INDEX "procedure_notes_patientId_idx" ON "procedure_notes"("patientId");

-- CreateIndex
CREATE INDEX "procedure_notes_patientId_procedureDate_idx" ON "procedure_notes"("patientId", "procedureDate" DESC);

-- CreateIndex
CREATE INDEX "procedure_notes_procedureCode_idx" ON "procedure_notes"("procedureCode");

-- CreateIndex
CREATE INDEX "procedure_notes_toothNumber_idx" ON "procedure_notes"("toothNumber");

-- CreateIndex
CREATE INDEX "procedure_notes_performedBy_idx" ON "procedure_notes"("performedBy");

-- CreateIndex
CREATE INDEX "procedure_notes_signedBy_idx" ON "procedure_notes"("signedBy");

-- CreateIndex
CREATE INDEX "voice_notes_tenantId_idx" ON "voice_notes"("tenantId");

-- CreateIndex
CREATE INDEX "voice_notes_patientId_idx" ON "voice_notes"("patientId");

-- CreateIndex
CREATE INDEX "voice_notes_patientId_recordedAt_idx" ON "voice_notes"("patientId", "recordedAt" DESC);

-- CreateIndex
CREATE INDEX "voice_notes_transcriptionStatus_idx" ON "voice_notes"("transcriptionStatus");

-- CreateIndex
CREATE INDEX "voice_notes_reviewStatus_idx" ON "voice_notes"("reviewStatus");

-- CreateIndex
CREATE INDEX "voice_notes_recordedBy_idx" ON "voice_notes"("recordedBy");

-- CreateIndex
CREATE INDEX "voice_notes_reviewedBy_idx" ON "voice_notes"("reviewedBy");

-- CreateIndex
CREATE INDEX "voice_notes_appointmentId_idx" ON "voice_notes"("appointmentId");

-- CreateIndex
CREATE INDEX "dental_lab_orders_tenantId_idx" ON "dental_lab_orders"("tenantId");

-- CreateIndex
CREATE INDEX "dental_lab_orders_patientId_idx" ON "dental_lab_orders"("patientId");

-- CreateIndex
CREATE INDEX "dental_lab_orders_laboratoryId_idx" ON "dental_lab_orders"("laboratoryId");

-- CreateIndex
CREATE INDEX "dental_lab_orders_status_idx" ON "dental_lab_orders"("status");

-- CreateIndex
CREATE INDEX "dental_lab_orders_orderDate_idx" ON "dental_lab_orders"("orderDate" DESC);

-- CreateIndex
CREATE INDEX "dental_lab_orders_expectedDelivery_idx" ON "dental_lab_orders"("expectedDelivery");

-- CreateIndex
CREATE INDEX "dental_lab_orders_tryInDate_idx" ON "dental_lab_orders"("tryInDate");

-- CreateIndex
CREATE INDEX "dental_lab_orders_orderedBy_idx" ON "dental_lab_orders"("orderedBy");

-- CreateIndex
CREATE UNIQUE INDEX "dental_lab_orders_tenantId_orderNumber_key" ON "dental_lab_orders"("tenantId", "orderNumber");

-- CreateIndex
CREATE INDEX "dental_laboratories_tenantId_idx" ON "dental_laboratories"("tenantId");

-- CreateIndex
CREATE INDEX "dental_laboratories_tenantId_labName_idx" ON "dental_laboratories"("tenantId", "labName");

-- CreateIndex
CREATE INDEX "dental_laboratories_isActive_idx" ON "dental_laboratories"("isActive");

-- CreateIndex
CREATE INDEX "dental_laboratories_isPreferred_idx" ON "dental_laboratories"("isPreferred");

-- CreateIndex
CREATE INDEX "appointments_tenantId_idx" ON "appointments"("tenantId");

-- CreateIndex
CREATE INDEX "appointments_patientId_idx" ON "appointments"("patientId");

-- CreateIndex
CREATE INDEX "appointments_providerId_idx" ON "appointments"("providerId");

-- CreateIndex
CREATE INDEX "appointments_operatoryId_idx" ON "appointments"("operatoryId");

-- CreateIndex
CREATE INDEX "appointments_appointmentDate_idx" ON "appointments"("appointmentDate");

-- CreateIndex
CREATE INDEX "appointments_status_idx" ON "appointments"("status");

-- CreateIndex
CREATE INDEX "appointments_tenantId_appointmentDate_status_idx" ON "appointments"("tenantId", "appointmentDate", "status");

-- CreateIndex
CREATE INDEX "appointments_patientId_appointmentDate_idx" ON "appointments"("patientId", "appointmentDate" DESC);

-- CreateIndex
CREATE INDEX "appointment_waitlist_tenantId_idx" ON "appointment_waitlist"("tenantId");

-- CreateIndex
CREATE INDEX "appointment_waitlist_patientId_idx" ON "appointment_waitlist"("patientId");

-- CreateIndex
CREATE INDEX "appointment_waitlist_status_idx" ON "appointment_waitlist"("status");

-- CreateIndex
CREATE INDEX "appointment_waitlist_priority_idx" ON "appointment_waitlist"("priority");

-- CreateIndex
CREATE INDEX "appointment_waitlist_tenantId_status_priority_idx" ON "appointment_waitlist"("tenantId", "status", "priority");

-- CreateIndex
CREATE INDEX "appointment_waitlist_requestedDate_idx" ON "appointment_waitlist"("requestedDate");

-- CreateIndex
CREATE INDEX "appointment_confirmations_tenantId_idx" ON "appointment_confirmations"("tenantId");

-- CreateIndex
CREATE INDEX "appointment_confirmations_appointmentId_idx" ON "appointment_confirmations"("appointmentId");

-- CreateIndex
CREATE INDEX "appointment_confirmations_attemptDate_idx" ON "appointment_confirmations"("attemptDate");

-- CreateIndex
CREATE INDEX "appointment_confirmations_responseReceived_idx" ON "appointment_confirmations"("responseReceived");

-- CreateIndex
CREATE INDEX "emergency_slot_pool_tenantId_idx" ON "emergency_slot_pool"("tenantId");

-- CreateIndex
CREATE INDEX "emergency_slot_pool_providerId_idx" ON "emergency_slot_pool"("providerId");

-- CreateIndex
CREATE INDEX "emergency_slot_pool_slotDate_idx" ON "emergency_slot_pool"("slotDate");

-- CreateIndex
CREATE INDEX "emergency_slot_pool_status_idx" ON "emergency_slot_pool"("status");

-- CreateIndex
CREATE INDEX "emergency_slot_pool_tenantId_slotDate_status_idx" ON "emergency_slot_pool"("tenantId", "slotDate", "status");

-- CreateIndex
CREATE INDEX "emergency_slot_pool_autoReleaseAt_idx" ON "emergency_slot_pool"("autoReleaseAt");

-- CreateIndex
CREATE UNIQUE INDEX "patient_appointment_preferences_patientId_key" ON "patient_appointment_preferences"("patientId");

-- CreateIndex
CREATE INDEX "patient_appointment_preferences_tenantId_idx" ON "patient_appointment_preferences"("tenantId");

-- CreateIndex
CREATE INDEX "patient_appointment_preferences_patientId_idx" ON "patient_appointment_preferences"("patientId");

-- CreateIndex
CREATE INDEX "patient_appointment_preferences_preferredProviderId_idx" ON "patient_appointment_preferences"("preferredProviderId");

-- CreateIndex
CREATE UNIQUE INDEX "patient_self_scheduling_patientId_key" ON "patient_self_scheduling"("patientId");

-- CreateIndex
CREATE INDEX "patient_self_scheduling_tenantId_idx" ON "patient_self_scheduling"("tenantId");

-- CreateIndex
CREATE INDEX "patient_self_scheduling_patientId_idx" ON "patient_self_scheduling"("patientId");

-- CreateIndex
CREATE INDEX "patient_self_scheduling_isRestricted_idx" ON "patient_self_scheduling"("isRestricted");

-- CreateIndex
CREATE INDEX "recall_schedules_tenantId_idx" ON "recall_schedules"("tenantId");

-- CreateIndex
CREATE INDEX "recall_schedules_patientId_idx" ON "recall_schedules"("patientId");

-- CreateIndex
CREATE INDEX "recall_schedules_status_idx" ON "recall_schedules"("status");

-- CreateIndex
CREATE INDEX "recall_schedules_nextDueDate_idx" ON "recall_schedules"("nextDueDate");

-- CreateIndex
CREATE INDEX "recall_schedules_tenantId_status_nextDueDate_idx" ON "recall_schedules"("tenantId", "status", "nextDueDate");

-- CreateIndex
CREATE INDEX "recall_schedules_riskLevel_idx" ON "recall_schedules"("riskLevel");

-- CreateIndex
CREATE INDEX "operatories_tenantId_idx" ON "operatories"("tenantId");

-- CreateIndex
CREATE INDEX "operatories_status_idx" ON "operatories"("status");

-- CreateIndex
CREATE INDEX "operatories_isActive_idx" ON "operatories"("isActive");

-- CreateIndex
CREATE INDEX "operatories_tenantId_status_isActive_idx" ON "operatories"("tenantId", "status", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "operatories_tenantId_operatoryNumber_key" ON "operatories"("tenantId", "operatoryNumber");

-- CreateIndex
CREATE INDEX "dental_insurance_tenantId_idx" ON "dental_insurance"("tenantId");

-- CreateIndex
CREATE INDEX "dental_insurance_patientId_idx" ON "dental_insurance"("patientId");

-- CreateIndex
CREATE INDEX "dental_insurance_policyNumber_idx" ON "dental_insurance"("policyNumber");

-- CreateIndex
CREATE INDEX "dental_insurance_verificationStatus_idx" ON "dental_insurance"("verificationStatus");

-- CreateIndex
CREATE INDEX "dental_insurance_isActive_idx" ON "dental_insurance"("isActive");

-- CreateIndex
CREATE INDEX "insurance_verification_logs_tenantId_idx" ON "insurance_verification_logs"("tenantId");

-- CreateIndex
CREATE INDEX "insurance_verification_logs_dentalInsuranceId_idx" ON "insurance_verification_logs"("dentalInsuranceId");

-- CreateIndex
CREATE INDEX "insurance_verification_logs_verificationDate_idx" ON "insurance_verification_logs"("verificationDate" DESC);

-- CreateIndex
CREATE INDEX "insurance_verification_logs_verificationStatus_idx" ON "insurance_verification_logs"("verificationStatus");

-- CreateIndex
CREATE INDEX "patient_insurance_estimates_tenantId_idx" ON "patient_insurance_estimates"("tenantId");

-- CreateIndex
CREATE INDEX "patient_insurance_estimates_patientId_idx" ON "patient_insurance_estimates"("patientId");

-- CreateIndex
CREATE INDEX "patient_insurance_estimates_dentalInsuranceId_idx" ON "patient_insurance_estimates"("dentalInsuranceId");

-- CreateIndex
CREATE INDEX "patient_insurance_estimates_treatmentProcedureId_idx" ON "patient_insurance_estimates"("treatmentProcedureId");

-- CreateIndex
CREATE INDEX "patient_insurance_estimates_estimateDate_idx" ON "patient_insurance_estimates"("estimateDate" DESC);

-- CreateIndex
CREATE INDEX "patient_cost_comparisons_tenantId_idx" ON "patient_cost_comparisons"("tenantId");

-- CreateIndex
CREATE INDEX "patient_cost_comparisons_patientId_idx" ON "patient_cost_comparisons"("patientId");

-- CreateIndex
CREATE INDEX "patient_cost_comparisons_procedureCode_idx" ON "patient_cost_comparisons"("procedureCode");

-- CreateIndex
CREATE INDEX "patient_cost_comparisons_comparisonDate_idx" ON "patient_cost_comparisons"("comparisonDate" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "insurance_claims_claimNumber_key" ON "insurance_claims"("claimNumber");

-- CreateIndex
CREATE INDEX "insurance_claims_tenantId_idx" ON "insurance_claims"("tenantId");

-- CreateIndex
CREATE INDEX "insurance_claims_patientId_idx" ON "insurance_claims"("patientId");

-- CreateIndex
CREATE INDEX "insurance_claims_dentalInsuranceId_idx" ON "insurance_claims"("dentalInsuranceId");

-- CreateIndex
CREATE INDEX "insurance_claims_status_idx" ON "insurance_claims"("status");

-- CreateIndex
CREATE INDEX "insurance_claims_claimDate_idx" ON "insurance_claims"("claimDate" DESC);

-- CreateIndex
CREATE INDEX "insurance_claims_providerId_idx" ON "insurance_claims"("providerId");

-- CreateIndex
CREATE INDEX "claim_line_items_tenantId_idx" ON "claim_line_items"("tenantId");

-- CreateIndex
CREATE INDEX "claim_line_items_insuranceClaimId_idx" ON "claim_line_items"("insuranceClaimId");

-- CreateIndex
CREATE INDEX "claim_line_items_procedureCode_idx" ON "claim_line_items"("procedureCode");

-- CreateIndex
CREATE INDEX "payments_tenantId_idx" ON "payments"("tenantId");

-- CreateIndex
CREATE INDEX "payments_patientId_idx" ON "payments"("patientId");

-- CreateIndex
CREATE INDEX "payments_paymentDate_idx" ON "payments"("paymentDate" DESC);

-- CreateIndex
CREATE INDEX "payments_status_idx" ON "payments"("status");

-- CreateIndex
CREATE INDEX "payments_paymentPlanId_idx" ON "payments"("paymentPlanId");

-- CreateIndex
CREATE INDEX "payment_plans_tenantId_idx" ON "payment_plans"("tenantId");

-- CreateIndex
CREATE INDEX "payment_plans_patientId_idx" ON "payment_plans"("patientId");

-- CreateIndex
CREATE INDEX "payment_plans_status_idx" ON "payment_plans"("status");

-- CreateIndex
CREATE INDEX "payment_plans_nextPaymentDate_idx" ON "payment_plans"("nextPaymentDate");

-- CreateIndex
CREATE INDEX "payment_plan_schedules_tenantId_idx" ON "payment_plan_schedules"("tenantId");

-- CreateIndex
CREATE INDEX "payment_plan_schedules_paymentPlanId_idx" ON "payment_plan_schedules"("paymentPlanId");

-- CreateIndex
CREATE INDEX "payment_plan_schedules_dueDate_idx" ON "payment_plan_schedules"("dueDate");

-- CreateIndex
CREATE INDEX "payment_plan_schedules_isPaid_idx" ON "payment_plan_schedules"("isPaid");

-- CreateIndex
CREATE INDEX "collection_actions_tenantId_idx" ON "collection_actions"("tenantId");

-- CreateIndex
CREATE INDEX "collection_actions_patientId_idx" ON "collection_actions"("patientId");

-- CreateIndex
CREATE INDEX "collection_actions_paymentPlanId_idx" ON "collection_actions"("paymentPlanId");

-- CreateIndex
CREATE INDEX "collection_actions_actionDate_idx" ON "collection_actions"("actionDate" DESC);

-- CreateIndex
CREATE INDEX "collection_actions_escalationLevel_idx" ON "collection_actions"("escalationLevel");

-- CreateIndex
CREATE UNIQUE INDEX "patient_financial_profiles_patientId_key" ON "patient_financial_profiles"("patientId");

-- CreateIndex
CREATE INDEX "patient_financial_profiles_tenantId_idx" ON "patient_financial_profiles"("tenantId");

-- CreateIndex
CREATE INDEX "patient_financial_profiles_patientId_idx" ON "patient_financial_profiles"("patientId");

-- CreateIndex
CREATE INDEX "patient_financial_profiles_collectionStatus_idx" ON "patient_financial_profiles"("collectionStatus");

-- CreateIndex
CREATE INDEX "patient_financial_profiles_creditScore_idx" ON "patient_financial_profiles"("creditScore");

-- CreateIndex
CREATE INDEX "india_insurance_schemes_tenantId_idx" ON "india_insurance_schemes"("tenantId");

-- CreateIndex
CREATE INDEX "india_insurance_schemes_patientId_idx" ON "india_insurance_schemes"("patientId");

-- CreateIndex
CREATE INDEX "india_insurance_schemes_schemeType_idx" ON "india_insurance_schemes"("schemeType");

-- CreateIndex
CREATE INDEX "india_insurance_schemes_ayushmanBharatCardNumber_idx" ON "india_insurance_schemes"("ayushmanBharatCardNumber");

-- CreateIndex
CREATE INDEX "india_insurance_schemes_cghsBeneficiaryId_idx" ON "india_insurance_schemes"("cghsBeneficiaryId");

-- CreateIndex
CREATE INDEX "india_insurance_schemes_esicNumber_idx" ON "india_insurance_schemes"("esicNumber");

-- CreateIndex
CREATE INDEX "india_insurance_schemes_isActive_idx" ON "india_insurance_schemes"("isActive");

-- CreateIndex
CREATE INDEX "india_gst_invoices_tenantId_idx" ON "india_gst_invoices"("tenantId");

-- CreateIndex
CREATE INDEX "india_gst_invoices_patientId_idx" ON "india_gst_invoices"("patientId");

-- CreateIndex
CREATE INDEX "india_gst_invoices_invoiceDate_idx" ON "india_gst_invoices"("invoiceDate");

-- CreateIndex
CREATE INDEX "india_gst_invoices_invoiceType_idx" ON "india_gst_invoices"("invoiceType");

-- CreateIndex
CREATE INDEX "india_gst_invoices_gstr1Filed_idx" ON "india_gst_invoices"("gstr1Filed");

-- CreateIndex
CREATE INDEX "india_gst_invoices_eInvoiceRequired_idx" ON "india_gst_invoices"("eInvoiceRequired");

-- CreateIndex
CREATE UNIQUE INDEX "india_gst_invoices_tenantId_invoiceNumber_key" ON "india_gst_invoices"("tenantId", "invoiceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "india_tax_configurations_tenantId_key" ON "india_tax_configurations"("tenantId");

-- CreateIndex
CREATE INDEX "india_tax_configurations_tenantId_idx" ON "india_tax_configurations"("tenantId");

-- CreateIndex
CREATE INDEX "india_tax_configurations_gstin_idx" ON "india_tax_configurations"("gstin");

-- CreateIndex
CREATE INDEX "india_tax_configurations_gstStatus_idx" ON "india_tax_configurations"("gstStatus");

-- CreateIndex
CREATE INDEX "india_payment_integrations_tenantId_idx" ON "india_payment_integrations"("tenantId");

-- CreateIndex
CREATE INDEX "india_payment_integrations_paymentMethod_idx" ON "india_payment_integrations"("paymentMethod");

-- CreateIndex
CREATE INDEX "india_payment_integrations_status_idx" ON "india_payment_integrations"("status");

-- CreateIndex
CREATE INDEX "india_payment_integrations_isDefault_idx" ON "india_payment_integrations"("isDefault");

-- CreateIndex
CREATE INDEX "multi_currency_prices_tenantId_idx" ON "multi_currency_prices"("tenantId");

-- CreateIndex
CREATE INDEX "multi_currency_prices_procedureCode_idx" ON "multi_currency_prices"("procedureCode");

-- CreateIndex
CREATE INDEX "multi_currency_prices_baseCurrency_idx" ON "multi_currency_prices"("baseCurrency");

-- CreateIndex
CREATE INDEX "multi_currency_prices_isActive_idx" ON "multi_currency_prices"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "multi_currency_prices_tenantId_procedureCode_baseCurrency_key" ON "multi_currency_prices"("tenantId", "procedureCode", "baseCurrency");

-- CreateIndex
CREATE INDEX "dental_images_tenantId_idx" ON "dental_images"("tenantId");

-- CreateIndex
CREATE INDEX "dental_images_patientId_idx" ON "dental_images"("patientId");

-- CreateIndex
CREATE INDEX "dental_images_imageType_idx" ON "dental_images"("imageType");

-- CreateIndex
CREATE INDEX "dental_images_imageDate_idx" ON "dental_images"("imageDate");

-- CreateIndex
CREATE INDEX "dental_images_capturedBy_idx" ON "dental_images"("capturedBy");

-- CreateIndex
CREATE INDEX "ai_image_predictions_tenantId_idx" ON "ai_image_predictions"("tenantId");

-- CreateIndex
CREATE INDEX "ai_image_predictions_dentalImageId_idx" ON "ai_image_predictions"("dentalImageId");

-- CreateIndex
CREATE INDEX "ai_image_predictions_aiModelId_idx" ON "ai_image_predictions"("aiModelId");

-- CreateIndex
CREATE INDEX "ai_image_predictions_predictionType_idx" ON "ai_image_predictions"("predictionType");

-- CreateIndex
CREATE INDEX "ai_image_predictions_providerReviewed_idx" ON "ai_image_predictions"("providerReviewed");

-- CreateIndex
CREATE INDEX "ai_treatment_recommendations_tenantId_idx" ON "ai_treatment_recommendations"("tenantId");

-- CreateIndex
CREATE INDEX "ai_treatment_recommendations_patientId_idx" ON "ai_treatment_recommendations"("patientId");

-- CreateIndex
CREATE INDEX "ai_treatment_recommendations_treatmentPlanId_idx" ON "ai_treatment_recommendations"("treatmentPlanId");

-- CreateIndex
CREATE INDEX "ai_treatment_recommendations_aiModelId_idx" ON "ai_treatment_recommendations"("aiModelId");

-- CreateIndex
CREATE INDEX "ai_treatment_recommendations_providerAction_idx" ON "ai_treatment_recommendations"("providerAction");

-- CreateIndex
CREATE INDEX "ai_models_tenantId_idx" ON "ai_models"("tenantId");

-- CreateIndex
CREATE INDEX "ai_models_modelType_idx" ON "ai_models"("modelType");

-- CreateIndex
CREATE INDEX "ai_models_isActive_idx" ON "ai_models"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ai_models_modelName_modelVersion_key" ON "ai_models"("modelName", "modelVersion");

-- CreateIndex
CREATE INDEX "ai_feedback_loops_tenantId_idx" ON "ai_feedback_loops"("tenantId");

-- CreateIndex
CREATE INDEX "ai_feedback_loops_predictionId_idx" ON "ai_feedback_loops"("predictionId");

-- CreateIndex
CREATE INDEX "ai_feedback_loops_aiModelId_idx" ON "ai_feedback_loops"("aiModelId");

-- CreateIndex
CREATE INDEX "ai_feedback_loops_providerId_idx" ON "ai_feedback_loops"("providerId");

-- CreateIndex
CREATE INDEX "ai_feedback_loops_feedbackDate_idx" ON "ai_feedback_loops"("feedbackDate");

-- CreateIndex
CREATE INDEX "clinical_embeddings_tenantId_idx" ON "clinical_embeddings"("tenantId");

-- CreateIndex
CREATE INDEX "clinical_embeddings_sourceType_sourceId_idx" ON "clinical_embeddings"("sourceType", "sourceId");

-- CreateIndex
CREATE INDEX "clinical_embeddings_patientId_idx" ON "clinical_embeddings"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "patient_portal_access_patientId_key" ON "patient_portal_access"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "patient_portal_access_username_key" ON "patient_portal_access"("username");

-- CreateIndex
CREATE INDEX "patient_portal_access_tenantId_idx" ON "patient_portal_access"("tenantId");

-- CreateIndex
CREATE INDEX "patient_portal_access_patientId_idx" ON "patient_portal_access"("patientId");

-- CreateIndex
CREATE INDEX "patient_portal_access_username_idx" ON "patient_portal_access"("username");

-- CreateIndex
CREATE UNIQUE INDEX "patient_record_shares_secureToken_key" ON "patient_record_shares"("secureToken");

-- CreateIndex
CREATE INDEX "patient_record_shares_tenantId_idx" ON "patient_record_shares"("tenantId");

-- CreateIndex
CREATE INDEX "patient_record_shares_patientId_idx" ON "patient_record_shares"("patientId");

-- CreateIndex
CREATE INDEX "patient_record_shares_patientPortalAccessId_idx" ON "patient_record_shares"("patientPortalAccessId");

-- CreateIndex
CREATE INDEX "patient_record_shares_secureToken_idx" ON "patient_record_shares"("secureToken");

-- CreateIndex
CREATE INDEX "patient_portal_activity_tenantId_idx" ON "patient_portal_activity"("tenantId");

-- CreateIndex
CREATE INDEX "patient_portal_activity_patientId_idx" ON "patient_portal_activity"("patientId");

-- CreateIndex
CREATE INDEX "patient_portal_activity_patientPortalAccessId_idx" ON "patient_portal_activity"("patientPortalAccessId");

-- CreateIndex
CREATE INDEX "patient_portal_activity_activityType_idx" ON "patient_portal_activity"("activityType");

-- CreateIndex
CREATE INDEX "patient_portal_activity_activityDate_idx" ON "patient_portal_activity"("activityDate");

-- CreateIndex
CREATE INDEX "patient_portal_activity_isSuspicious_idx" ON "patient_portal_activity"("isSuspicious");

-- CreateIndex
CREATE INDEX "patient_education_content_tenantId_idx" ON "patient_education_content"("tenantId");

-- CreateIndex
CREATE INDEX "patient_education_content_language_idx" ON "patient_education_content"("language");

-- CreateIndex
CREATE INDEX "patient_education_content_category_idx" ON "patient_education_content"("category");

-- CreateIndex
CREATE INDEX "patient_education_content_isActive_idx" ON "patient_education_content"("isActive");

-- CreateIndex
CREATE INDEX "patient_education_assignments_tenantId_idx" ON "patient_education_assignments"("tenantId");

-- CreateIndex
CREATE INDEX "patient_education_assignments_patientId_idx" ON "patient_education_assignments"("patientId");

-- CreateIndex
CREATE INDEX "patient_education_assignments_patientEducationContentId_idx" ON "patient_education_assignments"("patientEducationContentId");

-- CreateIndex
CREATE INDEX "patient_education_assignments_assignedDate_idx" ON "patient_education_assignments"("assignedDate");

-- CreateIndex
CREATE INDEX "patient_education_assignments_completed_idx" ON "patient_education_assignments"("completed");

-- CreateIndex
CREATE INDEX "treatment_visualizations_tenantId_idx" ON "treatment_visualizations"("tenantId");

-- CreateIndex
CREATE INDEX "treatment_visualizations_patientId_idx" ON "treatment_visualizations"("patientId");

-- CreateIndex
CREATE INDEX "treatment_visualizations_treatmentPlanId_idx" ON "treatment_visualizations"("treatmentPlanId");

-- CreateIndex
CREATE INDEX "treatment_visualizations_visualizationType_idx" ON "treatment_visualizations"("visualizationType");

-- CreateIndex
CREATE INDEX "communication_logs_tenantId_idx" ON "communication_logs"("tenantId");

-- CreateIndex
CREATE INDEX "communication_logs_patientId_idx" ON "communication_logs"("patientId");

-- CreateIndex
CREATE INDEX "communication_logs_communicationType_idx" ON "communication_logs"("communicationType");

-- CreateIndex
CREATE INDEX "communication_logs_purpose_idx" ON "communication_logs"("purpose");

-- CreateIndex
CREATE INDEX "communication_logs_sentDate_idx" ON "communication_logs"("sentDate");

-- CreateIndex
CREATE INDEX "communication_logs_deliveryStatus_idx" ON "communication_logs"("deliveryStatus");

-- CreateIndex
CREATE UNIQUE INDEX "patient_engagement_scores_patientId_key" ON "patient_engagement_scores"("patientId");

-- CreateIndex
CREATE INDEX "patient_engagement_scores_tenantId_idx" ON "patient_engagement_scores"("tenantId");

-- CreateIndex
CREATE INDEX "patient_engagement_scores_patientId_idx" ON "patient_engagement_scores"("patientId");

-- CreateIndex
CREATE INDEX "patient_engagement_scores_totalPoints_idx" ON "patient_engagement_scores"("totalPoints");

-- CreateIndex
CREATE INDEX "patient_engagement_scores_currentLevel_idx" ON "patient_engagement_scores"("currentLevel");

-- CreateIndex
CREATE UNIQUE INDEX "provider_profiles_providerId_key" ON "provider_profiles"("providerId");

-- CreateIndex
CREATE INDEX "provider_profiles_tenantId_idx" ON "provider_profiles"("tenantId");

-- CreateIndex
CREATE INDEX "provider_profiles_providerId_idx" ON "provider_profiles"("providerId");

-- CreateIndex
CREATE INDEX "provider_profiles_isPublic_idx" ON "provider_profiles"("isPublic");

-- CreateIndex
CREATE INDEX "patient_reviews_tenantId_idx" ON "patient_reviews"("tenantId");

-- CreateIndex
CREATE INDEX "patient_reviews_providerProfileId_idx" ON "patient_reviews"("providerProfileId");

-- CreateIndex
CREATE INDEX "patient_reviews_patientId_idx" ON "patient_reviews"("patientId");

-- CreateIndex
CREATE INDEX "patient_reviews_moderationStatus_idx" ON "patient_reviews"("moderationStatus");

-- CreateIndex
CREATE INDEX "patient_reviews_isPublic_idx" ON "patient_reviews"("isPublic");

-- CreateIndex
CREATE UNIQUE INDEX "provider_statistics_providerProfileId_key" ON "provider_statistics"("providerProfileId");

-- CreateIndex
CREATE INDEX "provider_statistics_tenantId_idx" ON "provider_statistics"("tenantId");

-- CreateIndex
CREATE INDEX "provider_statistics_providerProfileId_idx" ON "provider_statistics"("providerProfileId");

-- CreateIndex
CREATE INDEX "inventory_items_tenantId_idx" ON "inventory_items"("tenantId");

-- CreateIndex
CREATE INDEX "inventory_items_category_idx" ON "inventory_items"("category");

-- CreateIndex
CREATE INDEX "inventory_items_currentQuantity_idx" ON "inventory_items"("currentQuantity");

-- CreateIndex
CREATE INDEX "inventory_items_expiryDate_idx" ON "inventory_items"("expiryDate");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_items_tenantId_itemCode_key" ON "inventory_items"("tenantId", "itemCode");

-- CreateIndex
CREATE INDEX "inventory_usage_tenantId_idx" ON "inventory_usage"("tenantId");

-- CreateIndex
CREATE INDEX "inventory_usage_inventoryItemId_idx" ON "inventory_usage"("inventoryItemId");

-- CreateIndex
CREATE INDEX "inventory_usage_procedureId_idx" ON "inventory_usage"("procedureId");

-- CreateIndex
CREATE INDEX "inventory_usage_patientId_idx" ON "inventory_usage"("patientId");

-- CreateIndex
CREATE INDEX "inventory_usage_usageDate_idx" ON "inventory_usage"("usageDate");

-- CreateIndex
CREATE INDEX "practice_benchmarks_tenantId_idx" ON "practice_benchmarks"("tenantId");

-- CreateIndex
CREATE INDEX "practice_benchmarks_benchmarkType_idx" ON "practice_benchmarks"("benchmarkType");

-- CreateIndex
CREATE INDEX "practice_benchmarks_period_idx" ON "practice_benchmarks"("period");

-- CreateIndex
CREATE UNIQUE INDEX "practice_benchmarks_tenantId_benchmarkType_metricName_perio_key" ON "practice_benchmarks"("tenantId", "benchmarkType", "metricName", "period");

-- CreateIndex
CREATE UNIQUE INDEX "patient_lifetime_values_patientId_key" ON "patient_lifetime_values"("patientId");

-- CreateIndex
CREATE INDEX "patient_lifetime_values_tenantId_idx" ON "patient_lifetime_values"("tenantId");

-- CreateIndex
CREATE INDEX "patient_lifetime_values_patientId_idx" ON "patient_lifetime_values"("patientId");

-- CreateIndex
CREATE INDEX "patient_lifetime_values_churnRisk_idx" ON "patient_lifetime_values"("churnRisk");

-- CreateIndex
CREATE INDEX "patient_lifetime_values_segment_idx" ON "patient_lifetime_values"("segment");

-- CreateIndex
CREATE INDEX "treatment_outcomes_tenantId_idx" ON "treatment_outcomes"("tenantId");

-- CreateIndex
CREATE INDEX "treatment_outcomes_patientId_idx" ON "treatment_outcomes"("patientId");

-- CreateIndex
CREATE INDEX "treatment_outcomes_treatmentProcedureId_idx" ON "treatment_outcomes"("treatmentProcedureId");

-- CreateIndex
CREATE INDEX "treatment_outcomes_procedureCode_idx" ON "treatment_outcomes"("procedureCode");

-- CreateIndex
CREATE INDEX "treatment_outcomes_outcomeStatus_idx" ON "treatment_outcomes"("outcomeStatus");

-- CreateIndex
CREATE INDEX "treatment_outcomes_treatmentDate_idx" ON "treatment_outcomes"("treatmentDate");

-- CreateIndex
CREATE INDEX "cross_practice_insights_tenantId_idx" ON "cross_practice_insights"("tenantId");

-- CreateIndex
CREATE INDEX "cross_practice_insights_insightType_idx" ON "cross_practice_insights"("insightType");

-- CreateIndex
CREATE INDEX "cross_practice_insights_publishedDate_idx" ON "cross_practice_insights"("publishedDate");

-- CreateIndex
CREATE INDEX "cross_practice_insights_isPublic_idx" ON "cross_practice_insights"("isPublic");

-- CreateIndex
CREATE INDEX "user_training_progress_tenantId_idx" ON "user_training_progress"("tenantId");

-- CreateIndex
CREATE INDEX "user_training_progress_userId_idx" ON "user_training_progress"("userId");

-- CreateIndex
CREATE INDEX "user_training_progress_onboardingCompleted_idx" ON "user_training_progress"("onboardingCompleted");

-- CreateIndex
CREATE UNIQUE INDEX "user_training_progress_tenantId_userId_key" ON "user_training_progress"("tenantId", "userId");

-- CreateIndex
CREATE INDEX "contextual_help_tenantId_idx" ON "contextual_help"("tenantId");

-- CreateIndex
CREATE INDEX "contextual_help_helpKey_idx" ON "contextual_help"("helpKey");

-- CreateIndex
CREATE INDEX "contextual_help_isActive_idx" ON "contextual_help"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "contextual_help_tenantId_helpKey_language_key" ON "contextual_help"("tenantId", "helpKey", "language");

-- CreateIndex
CREATE INDEX "workflow_wizards_tenantId_idx" ON "workflow_wizards"("tenantId");

-- CreateIndex
CREATE INDEX "workflow_wizards_workflowType_idx" ON "workflow_wizards"("workflowType");

-- CreateIndex
CREATE INDEX "workflow_wizards_isActive_idx" ON "workflow_wizards"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_wizards_tenantId_wizardName_key" ON "workflow_wizards"("tenantId", "wizardName");

-- CreateIndex
CREATE INDEX "quick_actions_tenantId_idx" ON "quick_actions"("tenantId");

-- CreateIndex
CREATE INDEX "quick_actions_userId_idx" ON "quick_actions"("userId");

-- CreateIndex
CREATE INDEX "quick_actions_isActive_idx" ON "quick_actions"("isActive");

-- CreateIndex
CREATE INDEX "consent_forms_tenantId_idx" ON "consent_forms"("tenantId");

-- CreateIndex
CREATE INDEX "consent_forms_patientId_idx" ON "consent_forms"("patientId");

-- CreateIndex
CREATE INDEX "consent_forms_consentType_idx" ON "consent_forms"("consentType");

-- CreateIndex
CREATE INDEX "consent_forms_status_idx" ON "consent_forms"("status");

-- CreateIndex
CREATE INDEX "referrals_tenantId_idx" ON "referrals"("tenantId");

-- CreateIndex
CREATE INDEX "referrals_patientId_idx" ON "referrals"("patientId");

-- CreateIndex
CREATE INDEX "referrals_referralType_idx" ON "referrals"("referralType");

-- CreateIndex
CREATE INDEX "referrals_status_idx" ON "referrals"("status");

-- CreateIndex
CREATE INDEX "referrals_referringProviderId_idx" ON "referrals"("referringProviderId");

-- CreateIndex
CREATE INDEX "prescriptions_tenantId_idx" ON "prescriptions"("tenantId");

-- CreateIndex
CREATE INDEX "prescriptions_patientId_idx" ON "prescriptions"("patientId");

-- CreateIndex
CREATE INDEX "prescriptions_prescribedBy_idx" ON "prescriptions"("prescribedBy");

-- CreateIndex
CREATE INDEX "prescriptions_prescribedDate_idx" ON "prescriptions"("prescribedDate");

-- CreateIndex
CREATE INDEX "prescriptions_status_idx" ON "prescriptions"("status");

-- CreateIndex
CREATE INDEX "sterilization_cycles_tenantId_idx" ON "sterilization_cycles"("tenantId");

-- CreateIndex
CREATE INDEX "sterilization_cycles_cycleDate_idx" ON "sterilization_cycles"("cycleDate");

-- CreateIndex
CREATE INDEX "sterilization_cycles_status_idx" ON "sterilization_cycles"("status");

-- CreateIndex
CREATE INDEX "sterilization_cycles_operatorId_idx" ON "sterilization_cycles"("operatorId");

-- CreateIndex
CREATE UNIQUE INDEX "sterilization_cycles_tenantId_cycleNumber_key" ON "sterilization_cycles"("tenantId", "cycleNumber");

-- CreateIndex
CREATE UNIQUE INDEX "patient_health_wallets_patientId_key" ON "patient_health_wallets"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "patient_health_wallets_walletAddress_key" ON "patient_health_wallets"("walletAddress");

-- CreateIndex
CREATE INDEX "patient_health_wallets_tenantId_idx" ON "patient_health_wallets"("tenantId");

-- CreateIndex
CREATE INDEX "patient_health_wallets_patientId_idx" ON "patient_health_wallets"("patientId");

-- CreateIndex
CREATE INDEX "patient_health_wallets_walletAddress_idx" ON "patient_health_wallets"("walletAddress");

-- CreateIndex
CREATE UNIQUE INDEX "health_data_nfts_tokenId_key" ON "health_data_nfts"("tokenId");

-- CreateIndex
CREATE INDEX "health_data_nfts_tenantId_idx" ON "health_data_nfts"("tenantId");

-- CreateIndex
CREATE INDEX "health_data_nfts_patientId_idx" ON "health_data_nfts"("patientId");

-- CreateIndex
CREATE INDEX "health_data_nfts_patientHealthWalletId_idx" ON "health_data_nfts"("patientHealthWalletId");

-- CreateIndex
CREATE INDEX "health_data_nfts_tokenId_idx" ON "health_data_nfts"("tokenId");

-- CreateIndex
CREATE UNIQUE INDEX "smart_insurance_contracts_contractAddress_key" ON "smart_insurance_contracts"("contractAddress");

-- CreateIndex
CREATE INDEX "smart_insurance_contracts_tenantId_idx" ON "smart_insurance_contracts"("tenantId");

-- CreateIndex
CREATE INDEX "smart_insurance_contracts_patientId_idx" ON "smart_insurance_contracts"("patientId");

-- CreateIndex
CREATE INDEX "smart_insurance_contracts_contractAddress_idx" ON "smart_insurance_contracts"("contractAddress");

-- CreateIndex
CREATE INDEX "smart_insurance_contracts_status_idx" ON "smart_insurance_contracts"("status");

-- CreateIndex
CREATE UNIQUE INDEX "device_integrations_serialNumber_key" ON "device_integrations"("serialNumber");

-- CreateIndex
CREATE UNIQUE INDEX "device_integrations_deviceId_key" ON "device_integrations"("deviceId");

-- CreateIndex
CREATE INDEX "device_integrations_tenantId_idx" ON "device_integrations"("tenantId");

-- CreateIndex
CREATE INDEX "device_integrations_patientId_idx" ON "device_integrations"("patientId");

-- CreateIndex
CREATE INDEX "device_integrations_deviceId_idx" ON "device_integrations"("deviceId");

-- CreateIndex
CREATE INDEX "device_integrations_status_idx" ON "device_integrations"("status");

-- CreateIndex
CREATE INDEX "device_data_streams_tenantId_idx" ON "device_data_streams"("tenantId");

-- CreateIndex
CREATE INDEX "device_data_streams_patientId_idx" ON "device_data_streams"("patientId");

-- CreateIndex
CREATE INDEX "device_data_streams_deviceIntegrationId_idx" ON "device_data_streams"("deviceIntegrationId");

-- CreateIndex
CREATE INDEX "device_data_streams_dataType_idx" ON "device_data_streams"("dataType");

-- CreateIndex
CREATE INDEX "device_data_streams_timestamp_idx" ON "device_data_streams"("timestamp");

-- CreateIndex
CREATE INDEX "device_data_streams_isAnomaly_idx" ON "device_data_streams"("isAnomaly");

-- CreateIndex
CREATE INDEX "device_alerts_tenantId_idx" ON "device_alerts"("tenantId");

-- CreateIndex
CREATE INDEX "device_alerts_patientId_idx" ON "device_alerts"("patientId");

-- CreateIndex
CREATE INDEX "device_alerts_deviceIntegrationId_idx" ON "device_alerts"("deviceIntegrationId");

-- CreateIndex
CREATE INDEX "device_alerts_severity_idx" ON "device_alerts"("severity");

-- CreateIndex
CREATE INDEX "device_alerts_resolved_idx" ON "device_alerts"("resolved");

-- CreateIndex
CREATE UNIQUE INDEX "genomic_profiles_patientId_key" ON "genomic_profiles"("patientId");

-- CreateIndex
CREATE INDEX "genomic_profiles_tenantId_idx" ON "genomic_profiles"("tenantId");

-- CreateIndex
CREATE INDEX "genomic_profiles_patientId_idx" ON "genomic_profiles"("patientId");

-- CreateIndex
CREATE INDEX "genetic_risk_factors_tenantId_idx" ON "genetic_risk_factors"("tenantId");

-- CreateIndex
CREATE INDEX "genetic_risk_factors_patientId_idx" ON "genetic_risk_factors"("patientId");

-- CreateIndex
CREATE INDEX "genetic_risk_factors_genomicProfileId_idx" ON "genetic_risk_factors"("genomicProfileId");

-- CreateIndex
CREATE INDEX "genetic_risk_factors_condition_idx" ON "genetic_risk_factors"("condition");

-- CreateIndex
CREATE INDEX "genetic_risk_factors_riskLevel_idx" ON "genetic_risk_factors"("riskLevel");

-- CreateIndex
CREATE UNIQUE INDEX "pharmacogenomic_profiles_genomicProfileId_key" ON "pharmacogenomic_profiles"("genomicProfileId");

-- CreateIndex
CREATE INDEX "pharmacogenomic_profiles_tenantId_idx" ON "pharmacogenomic_profiles"("tenantId");

-- CreateIndex
CREATE INDEX "pharmacogenomic_profiles_patientId_idx" ON "pharmacogenomic_profiles"("patientId");

-- CreateIndex
CREATE INDEX "pharmacogenomic_profiles_genomicProfileId_idx" ON "pharmacogenomic_profiles"("genomicProfileId");

-- CreateIndex
CREATE INDEX "immersive_treatment_visualizations_tenantId_idx" ON "immersive_treatment_visualizations"("tenantId");

-- CreateIndex
CREATE INDEX "immersive_treatment_visualizations_patientId_idx" ON "immersive_treatment_visualizations"("patientId");

-- CreateIndex
CREATE INDEX "immersive_treatment_visualizations_treatmentPlanId_idx" ON "immersive_treatment_visualizations"("treatmentPlanId");

-- CreateIndex
CREATE UNIQUE INDEX "quantum_encryption_keys_keyId_key" ON "quantum_encryption_keys"("keyId");

-- CreateIndex
CREATE INDEX "quantum_encryption_keys_tenantId_idx" ON "quantum_encryption_keys"("tenantId");

-- CreateIndex
CREATE INDEX "quantum_encryption_keys_keyId_idx" ON "quantum_encryption_keys"("keyId");

-- CreateIndex
CREATE INDEX "quantum_encryption_keys_isActive_idx" ON "quantum_encryption_keys"("isActive");

-- CreateIndex
CREATE INDEX "quantum_optimization_jobs_tenantId_idx" ON "quantum_optimization_jobs"("tenantId");

-- CreateIndex
CREATE INDEX "quantum_optimization_jobs_jobType_idx" ON "quantum_optimization_jobs"("jobType");

-- CreateIndex
CREATE INDEX "quantum_optimization_jobs_status_idx" ON "quantum_optimization_jobs"("status");

-- CreateIndex
CREATE INDEX "quantum_optimization_jobs_submittedDate_idx" ON "quantum_optimization_jobs"("submittedDate");

-- CreateIndex
CREATE INDEX "audit_logs_tenantId_idx" ON "audit_logs"("tenantId");

-- CreateIndex
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "audit_logs_userId_idx" ON "audit_logs"("userId");

-- CreateIndex
CREATE INDEX "audit_logs_timestamp_idx" ON "audit_logs"("timestamp");

-- AddForeignKey
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_histories" ADD CONSTRAINT "medical_histories_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_comfort_preferences" ADD CONSTRAINT "patient_comfort_preferences_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tooth_charts" ADD CONSTRAINT "tooth_charts_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tooth_statuses" ADD CONSTRAINT "tooth_statuses_toothChartId_fkey" FOREIGN KEY ("toothChartId") REFERENCES "tooth_charts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "periodontal_charts" ADD CONSTRAINT "periodontal_charts_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "periodontal_measurements" ADD CONSTRAINT "periodontal_measurements_periodontalChartId_fkey" FOREIGN KEY ("periodontalChartId") REFERENCES "periodontal_charts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "periodontal_disease_staging" ADD CONSTRAINT "periodontal_disease_staging_periodontalChartId_fkey" FOREIGN KEY ("periodontalChartId") REFERENCES "periodontal_charts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "endodontic_treatments" ADD CONSTRAINT "endodontic_treatments_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orthodontic_treatments" ADD CONSTRAINT "orthodontic_treatments_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orthodontic_appointments" ADD CONSTRAINT "orthodontic_appointments_orthodonticTreatmentId_fkey" FOREIGN KEY ("orthodonticTreatmentId") REFERENCES "orthodontic_treatments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cephalometric_analyses" ADD CONSTRAINT "cephalometric_analyses_orthodonticTreatmentId_fkey" FOREIGN KEY ("orthodonticTreatmentId") REFERENCES "orthodontic_treatments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_phases" ADD CONSTRAINT "treatment_phases_treatmentPlanId_fkey" FOREIGN KEY ("treatmentPlanId") REFERENCES "treatment_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_procedures" ADD CONSTRAINT "treatment_procedures_treatmentPlanId_fkey" FOREIGN KEY ("treatmentPlanId") REFERENCES "treatment_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_procedures" ADD CONSTRAINT "treatment_procedures_treatmentPhaseId_fkey" FOREIGN KEY ("treatmentPhaseId") REFERENCES "treatment_phases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "smart_treatment_plans" ADD CONSTRAINT "smart_treatment_plans_treatmentPlanId_fkey" FOREIGN KEY ("treatmentPlanId") REFERENCES "treatment_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_waitlist" ADD CONSTRAINT "appointment_waitlist_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_confirmations" ADD CONSTRAINT "appointment_confirmations_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_appointment_preferences" ADD CONSTRAINT "patient_appointment_preferences_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_self_scheduling" ADD CONSTRAINT "patient_self_scheduling_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recall_schedules" ADD CONSTRAINT "recall_schedules_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dental_insurance" ADD CONSTRAINT "dental_insurance_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurance_verification_logs" ADD CONSTRAINT "insurance_verification_logs_dentalInsuranceId_fkey" FOREIGN KEY ("dentalInsuranceId") REFERENCES "dental_insurance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_insurance_estimates" ADD CONSTRAINT "patient_insurance_estimates_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_insurance_estimates" ADD CONSTRAINT "patient_insurance_estimates_dentalInsuranceId_fkey" FOREIGN KEY ("dentalInsuranceId") REFERENCES "dental_insurance"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_cost_comparisons" ADD CONSTRAINT "patient_cost_comparisons_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurance_claims" ADD CONSTRAINT "insurance_claims_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insurance_claims" ADD CONSTRAINT "insurance_claims_dentalInsuranceId_fkey" FOREIGN KEY ("dentalInsuranceId") REFERENCES "dental_insurance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claim_line_items" ADD CONSTRAINT "claim_line_items_insuranceClaimId_fkey" FOREIGN KEY ("insuranceClaimId") REFERENCES "insurance_claims"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_plans" ADD CONSTRAINT "payment_plans_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_plan_schedules" ADD CONSTRAINT "payment_plan_schedules_paymentPlanId_fkey" FOREIGN KEY ("paymentPlanId") REFERENCES "payment_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_actions" ADD CONSTRAINT "collection_actions_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_actions" ADD CONSTRAINT "collection_actions_paymentPlanId_fkey" FOREIGN KEY ("paymentPlanId") REFERENCES "payment_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_financial_profiles" ADD CONSTRAINT "patient_financial_profiles_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_image_predictions" ADD CONSTRAINT "ai_image_predictions_dentalImageId_fkey" FOREIGN KEY ("dentalImageId") REFERENCES "dental_images"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_record_shares" ADD CONSTRAINT "patient_record_shares_patientPortalAccessId_fkey" FOREIGN KEY ("patientPortalAccessId") REFERENCES "patient_portal_access"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_portal_activity" ADD CONSTRAINT "patient_portal_activity_patientPortalAccessId_fkey" FOREIGN KEY ("patientPortalAccessId") REFERENCES "patient_portal_access"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_education_assignments" ADD CONSTRAINT "patient_education_assignments_patientEducationContentId_fkey" FOREIGN KEY ("patientEducationContentId") REFERENCES "patient_education_content"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patient_reviews" ADD CONSTRAINT "patient_reviews_providerProfileId_fkey" FOREIGN KEY ("providerProfileId") REFERENCES "provider_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_statistics" ADD CONSTRAINT "provider_statistics_providerProfileId_fkey" FOREIGN KEY ("providerProfileId") REFERENCES "provider_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_usage" ADD CONSTRAINT "inventory_usage_inventoryItemId_fkey" FOREIGN KEY ("inventoryItemId") REFERENCES "inventory_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_data_nfts" ADD CONSTRAINT "health_data_nfts_patientHealthWalletId_fkey" FOREIGN KEY ("patientHealthWalletId") REFERENCES "patient_health_wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device_data_streams" ADD CONSTRAINT "device_data_streams_deviceIntegrationId_fkey" FOREIGN KEY ("deviceIntegrationId") REFERENCES "device_integrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device_alerts" ADD CONSTRAINT "device_alerts_deviceIntegrationId_fkey" FOREIGN KEY ("deviceIntegrationId") REFERENCES "device_integrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "genetic_risk_factors" ADD CONSTRAINT "genetic_risk_factors_genomicProfileId_fkey" FOREIGN KEY ("genomicProfileId") REFERENCES "genomic_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacogenomic_profiles" ADD CONSTRAINT "pharmacogenomic_profiles_genomicProfileId_fkey" FOREIGN KEY ("genomicProfileId") REFERENCES "genomic_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
