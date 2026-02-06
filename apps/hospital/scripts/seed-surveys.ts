#!/usr/bin/env npx tsx
/**
 * Hospital Portal Survey Template Seed Script
 *
 * Seeds sample survey templates for all 8 survey types with varied
 * question types, conditional logic, auto-trigger configuration,
 * delivery channels, and incentive examples.
 *
 * All templates are created in "draft" status so admins can review
 * before activating.
 *
 * Usage:
 *   npx tsx scripts/seed-surveys.ts <tenantId>
 *
 * Example:
 *   npx tsx scripts/seed-surveys.ts clxyz123abc
 */

import { getHospitalTenantContext, HospitalTypes } from "@healthai/database";

// =============================================================================
// CONSTANTS
// =============================================================================

const CREATED_BY = "seed-script";

const DEFAULT_SURVEY_FIELDS = {
  status: "draft",
  isActive: false,
  createdBy: CREATED_BY,
  updatedBy: CREATED_BY,
} as const;

// =============================================================================
// TYPES
// =============================================================================

interface SurveyQuestionSeed {
  questionText: string;
  questionType: string;
  displayOrder: number;
  isRequired: boolean;
  options?: string[];
  ratingMin?: number;
  ratingMax?: number;
  ratingStep?: number;
  ratingLabels?: Record<string, string>;
  scaleMin?: number;
  scaleMax?: number;
  scaleStep?: number;
  scaleLabels?: Record<string, string>;
  dependsOn?: string;
  showIfCondition?: Record<string, unknown>;
  helpText?: string;
  placeholder?: string;
}

interface SurveySeed {
  name: string;
  code: string;
  title: string;
  description: string;
  surveyType: string;
  targetAudience?: string;
  autoTrigger?: boolean;
  triggerEvent?: string;
  triggerDelayHours?: number;
  estimatedMinutes?: number;
  completionMessage?: string;
  hasIncentive?: boolean;
  incentiveType?: string;
  incentiveValue?: number;
  incentiveDescription?: string;
  isAnonymous?: boolean;
  metadata?: Record<string, unknown>;
  questions: SurveyQuestionSeed[];
}

// =============================================================================
// SURVEY TEMPLATE DEFINITIONS
// =============================================================================

const SURVEY_TEMPLATES: SurveySeed[] = [
  // 1. Post Discharge — auto-trigger + delivery channels
  {
    name: "Post Discharge Feedback",
    code: "POST_DISCHARGE_V1",
    title: "How was your hospital stay?",
    description:
      "Collects feedback from patients after discharge to improve inpatient care quality.",
    surveyType: "post_discharge",
    targetAudience: "ipd_patients",
    autoTrigger: true,
    triggerEvent: "discharge",
    triggerDelayHours: 24,
    estimatedMinutes: 5,
    completionMessage:
      "Thank you for your feedback! Your responses help us improve patient care.",
    metadata: { deliveryChannels: ["sms", "email", "whatsapp"] },
    questions: [
      {
        questionText: "How would you rate your overall hospital experience?",
        questionType: "rating",
        displayOrder: 0,
        isRequired: true,
        ratingMin: 1,
        ratingMax: 5,
        ratingStep: 1,
        ratingLabels: { "1": "Poor", "3": "Average", "5": "Excellent" },
      },
      {
        questionText: "Were the nursing staff responsive to your needs?",
        questionType: "yes_no",
        displayOrder: 1,
        isRequired: true,
      },
      {
        // Conditional: only shown if nursing staff was NOT responsive
        questionText: "Please describe the issue with nursing responsiveness.",
        questionType: "textarea",
        displayOrder: 2,
        isRequired: false,
        placeholder: "Please share details so we can improve...",
        // dependsOn and showIfCondition are set after question creation (needs question ID)
      },
      {
        questionText: "How clean was your room and the hospital facilities?",
        questionType: "single_choice",
        displayOrder: 3,
        isRequired: true,
        options: ["Very Clean", "Clean", "Average", "Dirty", "Very Dirty"],
      },
      {
        questionText: "Any additional comments or suggestions?",
        questionType: "text",
        displayOrder: 4,
        isRequired: false,
        placeholder: "Share your thoughts...",
      },
    ],
  },

  // 2. Post OPD — auto-trigger + incentive
  {
    name: "Post OPD Visit Feedback",
    code: "POST_OPD_V1",
    title: "Rate your OPD visit",
    description: "Quick feedback survey sent after outpatient appointments.",
    surveyType: "post_opd",
    targetAudience: "opd_patients",
    autoTrigger: true,
    triggerEvent: "appointment_complete",
    triggerDelayHours: 2,
    estimatedMinutes: 3,
    completionMessage: "Thank you! Enjoy your 10% discount on your next visit.",
    hasIncentive: true,
    incentiveType: "discount",
    incentiveValue: 10,
    incentiveDescription: "10% discount on next OPD consultation",
    metadata: { deliveryChannels: ["sms", "whatsapp"] },
    questions: [
      {
        questionText: "How long did you wait before seeing the doctor?",
        questionType: "single_choice",
        displayOrder: 0,
        isRequired: true,
        options: [
          "Less than 15 min",
          "15-30 min",
          "30-60 min",
          "More than 1 hour",
        ],
      },
      {
        questionText: "Rate the doctor's consultation quality.",
        questionType: "rating",
        displayOrder: 1,
        isRequired: true,
        ratingMin: 1,
        ratingMax: 5,
        ratingStep: 1,
        ratingLabels: { "1": "Very Poor", "5": "Excellent" },
      },
      {
        questionText:
          "Did the doctor explain your diagnosis and treatment clearly?",
        questionType: "yes_no",
        displayOrder: 2,
        isRequired: true,
      },
    ],
  },

  // 3. General Satisfaction
  {
    name: "General Patient Satisfaction",
    code: "GENERAL_SAT_V1",
    title: "Patient Satisfaction Survey",
    description: "Comprehensive satisfaction survey for all patients.",
    surveyType: "general",
    targetAudience: "all_patients",
    estimatedMinutes: 7,
    completionMessage: "We appreciate your time and feedback!",
    metadata: { deliveryChannels: ["email", "in_app"] },
    questions: [
      {
        questionText: "How satisfied are you with the registration process?",
        questionType: "scale",
        displayOrder: 0,
        isRequired: true,
        scaleMin: 0,
        scaleMax: 10,
        scaleStep: 1,
        scaleLabels: { min: "Not satisfied", max: "Very satisfied" },
      },
      {
        questionText: "Which departments did you visit?",
        questionType: "multiple_choice",
        displayOrder: 1,
        isRequired: true,
        options: [
          "OPD",
          "Emergency",
          "Radiology",
          "Laboratory",
          "Pharmacy",
          "Billing",
        ],
      },
      {
        questionText: "How would you rate the billing transparency?",
        questionType: "rating",
        displayOrder: 2,
        isRequired: false,
        ratingMin: 1,
        ratingMax: 5,
        ratingStep: 1,
        ratingLabels: { "1": "Not transparent", "5": "Fully transparent" },
      },
      {
        questionText: "Would you recommend this hospital to others?",
        questionType: "yes_no",
        displayOrder: 3,
        isRequired: true,
      },
    ],
  },

  // 4. NPS Survey — anonymous
  {
    name: "Net Promoter Score",
    code: "NPS_QUARTERLY_V1",
    title: "How likely are you to recommend us?",
    description: "Quarterly NPS survey to measure patient loyalty.",
    surveyType: "nps",
    targetAudience: "all_patients",
    isAnonymous: true,
    estimatedMinutes: 2,
    completionMessage: "Thank you for your response!",
    metadata: { deliveryChannels: ["sms", "email"] },
    questions: [
      {
        questionText:
          "On a scale of 0-10, how likely are you to recommend our hospital to a friend or family member?",
        questionType: "nps",
        displayOrder: 0,
        isRequired: true,
        helpText: "0 = Not at all likely, 10 = Extremely likely",
      },
      {
        questionText: "What is the primary reason for your score?",
        questionType: "textarea",
        displayOrder: 1,
        isRequired: false,
        placeholder: "Tell us more about your experience...",
      },
      {
        questionText: "Which area could we improve the most?",
        questionType: "single_choice",
        displayOrder: 2,
        isRequired: false,
        options: [
          "Wait Times",
          "Staff Friendliness",
          "Cleanliness",
          "Communication",
          "Billing",
          "Parking",
        ],
      },
    ],
  },

  // 5. Doctor Rating
  {
    name: "Doctor Consultation Rating",
    code: "DOCTOR_RATING_V1",
    title: "Rate your doctor",
    description: "Feedback on doctor consultation quality and bedside manner.",
    surveyType: "doctor_rating",
    targetAudience: "all_patients",
    autoTrigger: true,
    triggerEvent: "appointment_complete",
    triggerDelayHours: 4,
    estimatedMinutes: 3,
    completionMessage: "Your feedback helps our doctors provide better care.",
    metadata: { deliveryChannels: ["sms", "in_app"] },
    questions: [
      {
        questionText: "How would you rate the doctor's communication?",
        questionType: "rating",
        displayOrder: 0,
        isRequired: true,
        ratingMin: 1,
        ratingMax: 5,
        ratingStep: 1,
        ratingLabels: { "1": "Poor", "3": "Good", "5": "Excellent" },
      },
      {
        questionText: "Did the doctor spend adequate time with you?",
        questionType: "yes_no",
        displayOrder: 1,
        isRequired: true,
      },
      {
        questionText: "Rate the doctor's professionalism.",
        questionType: "rating",
        displayOrder: 2,
        isRequired: true,
        ratingMin: 1,
        ratingMax: 5,
        ratingStep: 1,
        ratingLabels: { "1": "Unprofessional", "5": "Very Professional" },
      },
    ],
  },

  // 6. Service Quality
  {
    name: "Service Quality Assessment",
    code: "SERVICE_QUALITY_V1",
    title: "Help us improve our services",
    description: "Evaluates quality of hospital services across departments.",
    surveyType: "service_quality",
    targetAudience: "all_patients",
    estimatedMinutes: 5,
    completionMessage: "Thank you for helping us improve!",
    metadata: { deliveryChannels: ["email", "qr_code"] },
    questions: [
      {
        questionText: "Rate the ease of appointment booking.",
        questionType: "scale",
        displayOrder: 0,
        isRequired: true,
        scaleMin: 1,
        scaleMax: 10,
        scaleStep: 1,
        scaleLabels: { min: "Very difficult", max: "Very easy" },
      },
      {
        questionText: "How would you rate the pharmacy service?",
        questionType: "rating",
        displayOrder: 1,
        isRequired: false,
        ratingMin: 1,
        ratingMax: 5,
        ratingStep: 1,
        ratingLabels: { "1": "Poor", "5": "Excellent" },
      },
      {
        questionText:
          "Were you informed about the cost of services beforehand?",
        questionType: "yes_no",
        displayOrder: 2,
        isRequired: true,
      },
      {
        questionText: "What services need the most improvement?",
        questionType: "multiple_choice",
        displayOrder: 3,
        isRequired: false,
        options: [
          "Reception",
          "Nursing",
          "Pharmacy",
          "Lab",
          "Radiology",
          "Billing",
          "Housekeeping",
        ],
      },
    ],
  },

  // 7. Facility Survey
  {
    name: "Facility Condition Survey",
    code: "FACILITY_V1",
    title: "Rate our facilities",
    description:
      "Assesses hospital infrastructure, cleanliness, and amenities.",
    surveyType: "facility",
    targetAudience: "ipd_patients",
    estimatedMinutes: 4,
    completionMessage:
      "Your feedback helps us maintain high facility standards.",
    metadata: { deliveryChannels: ["email"] },
    questions: [
      {
        questionText: "Rate the cleanliness of the hospital.",
        questionType: "rating",
        displayOrder: 0,
        isRequired: true,
        ratingMin: 1,
        ratingMax: 5,
        ratingStep: 1,
        ratingLabels: { "1": "Very Dirty", "3": "Acceptable", "5": "Spotless" },
      },
      {
        questionText: "Were the restrooms well-maintained?",
        questionType: "yes_no",
        displayOrder: 1,
        isRequired: true,
      },
      {
        questionText: "Rate the parking and accessibility.",
        questionType: "scale",
        displayOrder: 2,
        isRequired: false,
        scaleMin: 1,
        scaleMax: 5,
        scaleStep: 1,
        scaleLabels: { min: "Very poor", max: "Excellent" },
      },
    ],
  },

  // 8. Food Quality — incentive example
  {
    name: "Food Quality Survey",
    code: "FOOD_QUALITY_V1",
    title: "Rate the hospital food",
    description:
      "Feedback on food quality, taste, and dietary accommodation for inpatients.",
    surveyType: "food",
    targetAudience: "ipd_patients",
    estimatedMinutes: 3,
    completionMessage:
      "Thank you! Enjoy a complimentary dessert with your next meal.",
    hasIncentive: true,
    incentiveType: "gift",
    incentiveValue: 1,
    incentiveDescription: "Complimentary dessert with next meal",
    metadata: { deliveryChannels: ["in_app"] },
    questions: [
      {
        questionText: "How would you rate the taste of the food?",
        questionType: "rating",
        displayOrder: 0,
        isRequired: true,
        ratingMin: 1,
        ratingMax: 5,
        ratingStep: 1,
        ratingLabels: { "1": "Very Bad", "3": "Average", "5": "Delicious" },
      },
      {
        questionText: "Was the food served at the right temperature?",
        questionType: "yes_no",
        displayOrder: 1,
        isRequired: true,
      },
      {
        questionText: "Were your dietary requirements accommodated?",
        questionType: "single_choice",
        displayOrder: 2,
        isRequired: true,
        options: ["Yes, fully", "Partially", "No", "Not applicable"],
      },
      {
        questionText: "Any suggestions to improve the food service?",
        questionType: "text",
        displayOrder: 3,
        isRequired: false,
        placeholder: "Share your suggestions...",
      },
    ],
  },
];

// =============================================================================
// CONDITIONAL LOGIC DEFINITION
// =============================================================================

/**
 * Defines conditional logic to apply after questions are created.
 * Key: survey code, Value: array of { dependentOrder, dependsOnOrder, condition }
 */
const CONDITIONAL_LOGIC_MAP: Record<
  string,
  Array<{
    dependentOrder: number;
    dependsOnOrder: number;
    condition: { operator: string; value: string | number | boolean };
  }>
> = {
  POST_DISCHARGE_V1: [
    {
      dependentOrder: 2,
      dependsOnOrder: 1,
      condition: { operator: "equals", value: "No" },
    },
  ],
};

// =============================================================================
// SEED FUNCTIONS
// =============================================================================

async function createSurveyWithQuestions(
  db: Awaited<ReturnType<typeof getHospitalTenantContext>>["db"],
  tenantId: string,
  template: SurveySeed,
): Promise<void> {
  // Create the survey template
  const survey = await db.survey.create({
    data: {
      tenantId,
      name: template.name,
      code: template.code,
      title: template.title,
      description: template.description,
      surveyType: template.surveyType,
      targetAudience: template.targetAudience,
      autoTrigger: template.autoTrigger ?? false,
      triggerEvent: template.triggerEvent,
      triggerDelayHours: template.triggerDelayHours,
      estimatedMinutes: template.estimatedMinutes,
      completionMessage: template.completionMessage,
      isAnonymous: template.isAnonymous ?? false,
      hasIncentive: template.hasIncentive ?? false,
      incentiveType: template.incentiveType,
      incentiveValue: template.incentiveValue,
      incentiveDescription: template.incentiveDescription,
      metadata: template.metadata as
        | HospitalTypes.Prisma.InputJsonValue
        | undefined,
      ...DEFAULT_SURVEY_FIELDS,
    },
  });

  // Create questions
  const createdQuestions = await createQuestions(
    db,
    tenantId,
    survey.id,
    template.questions,
  );

  // Apply conditional logic if defined for this survey
  await applyConditionalLogic(db, template.code, createdQuestions);

  const questionCount = createdQuestions.length;
  console.log(
    `   ✅ ${template.name} (${template.code}) — ${questionCount} questions`,
  );
}

async function createQuestions(
  db: Awaited<ReturnType<typeof getHospitalTenantContext>>["db"],
  tenantId: string,
  surveyId: string,
  questions: SurveyQuestionSeed[],
): Promise<Array<{ id: string; displayOrder: number }>> {
  const created: Array<{ id: string; displayOrder: number }> = [];

  for (const q of questions) {
    const question = await db.surveyQuestion.create({
      data: {
        tenantId,
        surveyId,
        questionText: q.questionText,
        questionType: q.questionType,
        displayOrder: q.displayOrder,
        isRequired: q.isRequired,
        options: q.options,
        ratingMin: q.ratingMin,
        ratingMax: q.ratingMax,
        ratingStep: q.ratingStep,
        ratingLabels: q.ratingLabels,
        scaleMin: q.scaleMin,
        scaleMax: q.scaleMax,
        scaleStep: q.scaleStep,
        scaleLabels: q.scaleLabels,
        helpText: q.helpText,
        placeholder: q.placeholder,
      },
    });

    created.push({ id: question.id, displayOrder: q.displayOrder });
  }

  return created;
}

async function applyConditionalLogic(
  db: Awaited<ReturnType<typeof getHospitalTenantContext>>["db"],
  surveyCode: string,
  createdQuestions: Array<{ id: string; displayOrder: number }>,
): Promise<void> {
  const logicEntries = CONDITIONAL_LOGIC_MAP[surveyCode];
  if (!logicEntries) return;

  for (const entry of logicEntries) {
    const dependentQuestion = createdQuestions.find(
      (q) => q.displayOrder === entry.dependentOrder,
    );
    const dependsOnQuestion = createdQuestions.find(
      (q) => q.displayOrder === entry.dependsOnOrder,
    );

    if (!dependentQuestion || !dependsOnQuestion) continue;

    await db.surveyQuestion.update({
      where: { id: dependentQuestion.id },
      data: {
        dependsOn: dependsOnQuestion.id,
        showIfCondition: {
          questionId: dependsOnQuestion.id,
          operator: entry.condition.operator,
          value: entry.condition.value,
        },
      },
    });
  }
}

async function seedSurveys(tenantId: string): Promise<void> {
  console.log(`[Survey Seed] Starting survey seed for tenant: ${tenantId}`);

  const { db } = await getHospitalTenantContext(tenantId);

  for (const template of SURVEY_TEMPLATES) {
    // Skip if survey code already exists for this tenant
    const existing = await db.survey.findUnique({
      where: { tenantId_code: { tenantId, code: template.code } },
    });

    if (existing) {
      console.log(`   ⏭️  Skipping ${template.code} — already exists`);
      continue;
    }

    await createSurveyWithQuestions(db, tenantId, template);
  }

  console.log("[Survey Seed] Survey seed completed successfully!");
}

// =============================================================================
// CLI ENTRY POINT
// =============================================================================

async function main(): Promise<void> {
  const tenantId = process.argv[2];

  if (!tenantId) {
    console.error("Error: Tenant ID is required.");
    console.error("Usage: npx tsx scripts/seed-surveys.ts <tenantId>");
    process.exit(1);
  }

  console.log("=".repeat(60));
  console.log("Hospital Portal Survey Template Seed Script");
  console.log("=".repeat(60));
  console.log(`Tenant ID: ${tenantId}\n`);

  try {
    await seedSurveys(tenantId);

    console.log("\n📊 Survey Seed Summary:");
    console.log(`   Templates: ${SURVEY_TEMPLATES.length}`);
    const totalQuestions = SURVEY_TEMPLATES.reduce(
      (sum, t) => sum + t.questions.length,
      0,
    );
    console.log(`   Total Questions: ${totalQuestions}`);
    console.log(`   Status: All templates created as "draft"`);

    console.log("\n" + "=".repeat(60));
    console.log("Seed completed successfully!");
    console.log("=".repeat(60));
  } catch (error) {
    console.error("[Survey Seed] ❌ Seed failed:", error);
    process.exit(1);
  }
}

main();
