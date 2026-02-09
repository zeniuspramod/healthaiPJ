#!/usr/bin/env npx tsx
/**
 * Hospital Portal Consent Form Template Seed Script
 *
 * Seeds standard consent form templates for DPDP Act 2023 compliance.
 * Covers treatment, procedure, data sharing, research, and insurance consents.
 *
 * Usage:
 *   npx tsx scripts/seed-consent-templates.ts <tenantId>
 */

import { getHospitalTenantContext } from "@healthai/database";

// =============================================================================
// CONSTANTS
// =============================================================================

const CREATED_BY = "seed-script";

// =============================================================================
// TYPES
// =============================================================================

type ConsentType =
  | "TREATMENT"
  | "DATA_SHARING"
  | "TELEMEDICINE"
  | "RESEARCH"
  | "INSURANCE"
  | "MARKETING"
  | "SENSITIVE"
  | "SURGERY"
  | "ANESTHESIA"
  | "BLOOD_TRANSFUSION"
  | "PROCEDURE";

interface ConsentTemplateSeed {
  code: string;
  name: string;
  version: string;
  consentType: ConsentType;
  category?: string;
  triggerEvent: string;
  isRequired: boolean;
  departments: string[];
  defaultDurationDays?: number;
  isRenewable: boolean;
  allowedSignatories: string[];
  witnessRequired: boolean;
  signatureMethods: string[];
  dataScope: string[];
  content: Record<string, { title: string; body: string }>;
}

// =============================================================================
// CONSENT TEMPLATE DEFINITIONS
// =============================================================================

const CONSENT_TEMPLATES: ConsentTemplateSeed[] = [
  {
    code: "CONSENT_TREATMENT_GENERAL",
    name: "General Treatment Consent",
    version: "1.0",
    consentType: "TREATMENT",
    category: "general",
    triggerEvent: "registration",
    isRequired: true,
    departments: ["all"],
    isRenewable: true,
    allowedSignatories: ["patient", "guardian"],
    witnessRequired: false,
    signatureMethods: ["digital", "physical"],
    dataScope: ["medical_records", "prescriptions"],
    content: {
      en: {
        title: "General Treatment Consent",
        body: "I hereby consent to receive medical treatment, examination, and diagnostic procedures as recommended by the attending physician. I understand that the nature and purpose of the treatment will be explained to me, and I have the right to ask questions and receive answers before any procedure is performed.",
      },
      hi: {
        title: "सामान्य उपचार सहमति",
        body: "मैं एतद्द्वारा उपस्थित चिकित्सक द्वारा अनुशंसित चिकित्सा उपचार, परीक्षण और नैदानिक प्रक्रियाओं को प्राप्त करने के लिए सहमति देता/देती हूं।",
      },
    },
  },
  {
    code: "CONSENT_DATA_SHARING",
    name: "Data Sharing Consent (DPDP)",
    version: "1.0",
    consentType: "DATA_SHARING",
    category: "general",
    triggerEvent: "registration",
    isRequired: true,
    departments: ["all"],
    defaultDurationDays: 365,
    isRenewable: true,
    allowedSignatories: ["patient", "guardian", "legal_rep"],
    witnessRequired: false,
    signatureMethods: ["digital", "aadhaar_esign"],
    dataScope: [
      "medical_records",
      "lab_results",
      "prescriptions",
      "demographics",
    ],
    content: {
      en: {
        title: "Data Processing & Sharing Consent",
        body: "Under the Digital Personal Data Protection Act 2023, I consent to the collection, storage, and processing of my personal health data for the purpose of medical treatment, billing, and insurance claims. I understand my data will be stored securely and I have the right to withdraw this consent at any time.",
      },
    },
  },
  {
    code: "CONSENT_SURGERY_GENERAL",
    name: "General Surgical Consent",
    version: "1.0",
    consentType: "SURGERY",
    category: "surgical",
    triggerEvent: "pre_surgery",
    isRequired: true,
    departments: ["all"],
    isRenewable: false,
    allowedSignatories: ["patient", "guardian"],
    witnessRequired: true,
    signatureMethods: ["digital", "physical"],
    dataScope: ["medical_records", "imaging"],
    content: {
      en: {
        title: "Surgical Procedure Consent",
        body: "I consent to the surgical procedure as explained to me by the surgeon. I understand the risks, benefits, and alternatives. I have been informed about the anesthesia to be administered and its potential side effects. I authorize the surgical team to perform additional procedures if deemed necessary during the operation.",
      },
    },
  },
  {
    code: "CONSENT_ANESTHESIA",
    name: "Anesthesia Consent",
    version: "1.0",
    consentType: "ANESTHESIA",
    category: "surgical",
    triggerEvent: "pre_surgery",
    isRequired: true,
    departments: ["all"],
    isRenewable: false,
    allowedSignatories: ["patient", "guardian"],
    witnessRequired: true,
    signatureMethods: ["digital", "physical"],
    dataScope: ["medical_records"],
    content: {
      en: {
        title: "Anesthesia Administration Consent",
        body: "I consent to the administration of anesthesia as deemed appropriate by the anesthesiologist. I have disclosed my complete medical history, allergies, and current medications. I understand the risks associated with anesthesia including but not limited to allergic reactions, nausea, and in rare cases, serious complications.",
      },
    },
  },
  {
    code: "CONSENT_BLOOD_TRANSFUSION",
    name: "Blood Transfusion Consent",
    version: "1.0",
    consentType: "BLOOD_TRANSFUSION",
    category: "general",
    triggerEvent: "pre_procedure",
    isRequired: true,
    departments: ["all"],
    isRenewable: false,
    allowedSignatories: ["patient", "guardian"],
    witnessRequired: true,
    signatureMethods: ["digital", "physical"],
    dataScope: ["medical_records", "lab_results"],
    content: {
      en: {
        title: "Blood Transfusion Consent",
        body: "I consent to receive blood or blood products as deemed medically necessary. I understand the risks of transfusion including allergic reactions, fever, and transmission of infections despite screening. I have been informed of alternatives to blood transfusion where applicable.",
      },
    },
  },
  {
    code: "CONSENT_RESEARCH",
    name: "Clinical Research Participation",
    version: "1.0",
    consentType: "RESEARCH",
    category: "general",
    triggerEvent: "on_demand",
    isRequired: false,
    departments: ["all"],
    defaultDurationDays: 730,
    isRenewable: true,
    allowedSignatories: ["patient"],
    witnessRequired: true,
    signatureMethods: ["digital", "physical", "aadhaar_esign"],
    dataScope: ["medical_records", "lab_results", "demographics"],
    content: {
      en: {
        title: "Clinical Research Participation Consent",
        body: "I voluntarily consent to participate in the clinical research study as described to me. I understand the purpose, procedures, risks, and benefits. I may withdraw from the study at any time without affecting my medical care. My data will be anonymized for research purposes.",
      },
    },
  },
  {
    code: "CONSENT_INSURANCE",
    name: "Insurance Data Sharing",
    version: "1.0",
    consentType: "INSURANCE",
    category: "general",
    triggerEvent: "admission",
    isRequired: false,
    departments: ["all"],
    defaultDurationDays: 365,
    isRenewable: true,
    allowedSignatories: ["patient", "guardian", "legal_rep"],
    witnessRequired: false,
    signatureMethods: ["digital", "aadhaar_esign"],
    dataScope: [
      "medical_records",
      "lab_results",
      "billing",
      "insurance_claims",
    ],
    content: {
      en: {
        title: "Insurance Data Sharing Consent",
        body: "I authorize the hospital to share my medical records, treatment details, and billing information with my insurance provider for the purpose of claim processing and settlement. This consent is valid for the duration of my treatment and subsequent claim processing.",
      },
    },
  },
  {
    code: "CONSENT_TELEMEDICINE",
    name: "Telemedicine Consultation Consent",
    version: "1.0",
    consentType: "TELEMEDICINE",
    category: "general",
    triggerEvent: "on_demand",
    isRequired: true,
    departments: ["all"],
    isRenewable: true,
    allowedSignatories: ["patient"],
    witnessRequired: false,
    signatureMethods: ["digital"],
    dataScope: ["medical_records", "prescriptions"],
    content: {
      en: {
        title: "Telemedicine Consultation Consent",
        body: "I consent to receive medical consultation via telemedicine (video/audio). I understand that telemedicine has limitations compared to in-person visits. I agree to provide accurate health information and understand that the doctor may recommend an in-person visit if necessary.",
      },
    },
  },
];

// =============================================================================
// SEED FUNCTION
// =============================================================================

async function seedConsentTemplates(tenantId: string): Promise<void> {
  console.log(`[Consent Template Seed] Starting for tenant: ${tenantId}`);
  const { db } = await getHospitalTenantContext(tenantId);

  let created = 0;
  let skipped = 0;

  for (const tpl of CONSENT_TEMPLATES) {
    const existing = await db.consentFormTemplate.findUnique({
      where: {
        tenantId_code_version: {
          tenantId,
          code: tpl.code,
          version: tpl.version,
        },
      },
    });

    if (existing) {
      console.log(`   ⏭️  ${tpl.code} v${tpl.version} — already exists`);
      skipped++;
      continue;
    }

    await db.consentFormTemplate.create({
      data: {
        tenantId,
        code: tpl.code,
        name: tpl.name,
        version: tpl.version,
        consentType: tpl.consentType,
        category: tpl.category,
        triggerEvent: tpl.triggerEvent,
        isRequired: tpl.isRequired,
        departments: tpl.departments,
        defaultDurationDays: tpl.defaultDurationDays,
        isRenewable: tpl.isRenewable,
        allowedSignatories: tpl.allowedSignatories,
        witnessRequired: tpl.witnessRequired,
        signatureMethods: tpl.signatureMethods,
        dataScope: tpl.dataScope,
        content: tpl.content,
        isActive: true,
        createdBy: CREATED_BY,
      },
    });

    console.log(`   ✅ ${tpl.name} (${tpl.code} v${tpl.version})`);
    created++;
  }

  console.log(
    `\n[Consent Template Seed] Done — ${created} created, ${skipped} skipped`,
  );
}

// =============================================================================
// CLI ENTRY POINT
// =============================================================================

async function main(): Promise<void> {
  const tenantId = process.argv[2];
  if (!tenantId) {
    console.error(
      "Usage: npx tsx scripts/seed-consent-templates.ts <tenantId>",
    );
    process.exit(1);
  }

  try {
    await seedConsentTemplates(tenantId);
  } catch (error) {
    console.error("[Consent Template Seed] ❌ Failed:", error);
    process.exit(1);
  }
}

main();
