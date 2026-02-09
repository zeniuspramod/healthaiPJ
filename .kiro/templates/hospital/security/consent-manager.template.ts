/**
 * Hospital Portal - Consent Manager Template
 *
 * PURPOSE: Manage patient consent per DPDP Act 2023
 * Track consent for data processing, sharing, and retention
 *
 * PRINCIPLES:
 * - Explicit Consent: Must be freely given, specific, informed
 * - Granular: Separate consent for different purposes
 * - Revocable: Easy withdrawal at any time
 * - Auditable: Full history of consent changes
 *
 * FILE NAMING: consent-manager.ts
 * LOCATION: packages/services/src/hospital/infrastructure/consent-manager.ts
 */

import { getHospitalTenantContext } from '@healthai/database'
import { AuditLogger, AuditCategory } from './audit-logger.template'

// ============================================================================
// SECTION 1: CONSENT TYPES (DPDP Act 2023 Compliant)
// ============================================================================

/**
 * Consent purposes as per DPDP Act 2023
 */
export enum ConsentPurpose {
  // Core Healthcare
  TREATMENT = 'treatment',                    // Medical treatment
  DIAGNOSIS = 'diagnosis',                    // Diagnostic services
  EMERGENCY_CARE = 'emergency_care',          // Emergency treatment

  // Data Processing
  MEDICAL_RECORDS = 'medical_records',        // Store medical records
  LAB_RESULTS = 'lab_results',                // Store lab results
  PRESCRIPTION_HISTORY = 'prescription_history', // Store prescriptions

  // Communication
  SMS_NOTIFICATIONS = 'sms_notifications',    // SMS reminders
  EMAIL_NOTIFICATIONS = 'email_notifications', // Email communications
  WHATSAPP_NOTIFICATIONS = 'whatsapp',        // WhatsApp messages

  // Data Sharing
  SHARE_WITH_DOCTORS = 'share_doctors',       // Share with treating doctors
  SHARE_WITH_LABS = 'share_labs',             // Share with diagnostic labs
  SHARE_WITH_PHARMACY = 'share_pharmacy',     // Share with pharmacy
  SHARE_WITH_INSURANCE = 'share_insurance',   // Share with insurance
  SHARE_WITH_GOVERNMENT = 'share_government', // Share with govt schemes

  // Research & Analytics
  ANONYMIZED_RESEARCH = 'anonymized_research', // Anonymized data for research
  QUALITY_IMPROVEMENT = 'quality_improvement', // Quality improvement programs

  // Marketing (requires explicit opt-in)
  MARKETING = 'marketing',                    // Marketing communications
  THIRD_PARTY_OFFERS = 'third_party_offers',  // Third-party offers
}

/**
 * Consent status
 */
export enum ConsentStatus {
  GRANTED = 'granted',
  DENIED = 'denied',
  WITHDRAWN = 'withdrawn',
  EXPIRED = 'expired',
  PENDING = 'pending',
}

/**
 * Consent record structure
 */
export interface ConsentRecord {
  id: string
  tenantId: string
  patientId: string
  purpose: ConsentPurpose
  status: ConsentStatus
  version: number

  // Consent details
  grantedAt?: Date
  withdrawnAt?: Date
  expiresAt?: Date

  // Collection context
  collectedBy: string           // Staff ID who collected consent
  collectionMethod: 'digital' | 'paper' | 'verbal'
  ipAddress?: string
  userAgent?: string

  // Legal
  consentText: string           // Exact text shown to patient
  languageCode: string          // Language of consent (en-IN, hi-IN, etc.)

  // Audit
  createdAt: Date
  updatedAt: Date
}

// ============================================================================
// SECTION 2: CONSENT TEMPLATES
// ============================================================================

/**
 * Consent text templates (multi-language support)
 */
const CONSENT_TEMPLATES: Record<ConsentPurpose, Record<string, string>> = {
  [ConsentPurpose.TREATMENT]: {
    'en-IN': 'I consent to receive medical treatment at this hospital. I understand that my health information will be used for diagnosis and treatment purposes.',
    'hi-IN': 'मैं इस अस्पताल में चिकित्सा उपचार प्राप्त करने के लिए सहमति देता/देती हूं। मैं समझता/समझती हूं कि मेरी स्वास्थ्य जानकारी का उपयोग निदान और उपचार के उद्देश्यों के लिए किया जाएगा।',
  },
  [ConsentPurpose.MEDICAL_RECORDS]: {
    'en-IN': 'I consent to the storage and processing of my medical records in electronic format. I understand I can request access to or deletion of my records at any time.',
    'hi-IN': 'मैं अपने मेडिकल रिकॉर्ड को इलेक्ट्रॉनिक प्रारूप में संग्रहीत और संसाधित करने के लिए सहमति देता/देती हूं।',
  },
  [ConsentPurpose.SMS_NOTIFICATIONS]: {
    'en-IN': 'I consent to receive SMS notifications regarding my appointments, test results, and health reminders.',
    'hi-IN': 'मैं अपनी अपॉइंटमेंट, टेस्ट रिजल्ट और स्वास्थ्य रिमाइंडर के बारे में SMS नोटिफिकेशन प्राप्त करने के लिए सहमति देता/देती हूं।',
  },
  [ConsentPurpose.SHARE_WITH_INSURANCE]: {
    'en-IN': 'I consent to share my medical records with my insurance provider for claim processing. I understand I can withdraw this consent at any time.',
    'hi-IN': 'मैं क्लेम प्रोसेसिंग के लिए अपने बीमा प्रदाता के साथ अपने मेडिकल रिकॉर्ड साझा करने के लिए सहमति देता/देती हूं।',
  },
  [ConsentPurpose.ANONYMIZED_RESEARCH]: {
    'en-IN': 'I consent to the use of my anonymized health data for medical research. My identity will not be disclosed in any research publications.',
    'hi-IN': 'मैं चिकित्सा अनुसंधान के लिए अपने अनाम स्वास्थ्य डेटा के उपयोग के लिए सहमति देता/देती हूं।',
  },
  // Add more templates as needed
  [ConsentPurpose.DIAGNOSIS]: { 'en-IN': 'I consent to diagnostic procedures.', 'hi-IN': '' },
  [ConsentPurpose.EMERGENCY_CARE]: { 'en-IN': 'I consent to emergency care.', 'hi-IN': '' },
  [ConsentPurpose.LAB_RESULTS]: { 'en-IN': 'I consent to storage of lab results.', 'hi-IN': '' },
  [ConsentPurpose.PRESCRIPTION_HISTORY]: { 'en-IN': 'I consent to storage of prescription history.', 'hi-IN': '' },
  [ConsentPurpose.EMAIL_NOTIFICATIONS]: { 'en-IN': 'I consent to email notifications.', 'hi-IN': '' },
  [ConsentPurpose.WHATSAPP_NOTIFICATIONS]: { 'en-IN': 'I consent to WhatsApp notifications.', 'hi-IN': '' },
  [ConsentPurpose.SHARE_WITH_DOCTORS]: { 'en-IN': 'I consent to share with treating doctors.', 'hi-IN': '' },
  [ConsentPurpose.SHARE_WITH_LABS]: { 'en-IN': 'I consent to share with diagnostic labs.', 'hi-IN': '' },
  [ConsentPurpose.SHARE_WITH_PHARMACY]: { 'en-IN': 'I consent to share with pharmacy.', 'hi-IN': '' },
  [ConsentPurpose.SHARE_WITH_GOVERNMENT]: { 'en-IN': 'I consent to share with government schemes.', 'hi-IN': '' },
  [ConsentPurpose.QUALITY_IMPROVEMENT]: { 'en-IN': 'I consent to quality improvement programs.', 'hi-IN': '' },
  [ConsentPurpose.MARKETING]: { 'en-IN': 'I consent to marketing communications.', 'hi-IN': '' },
  [ConsentPurpose.THIRD_PARTY_OFFERS]: { 'en-IN': 'I consent to third-party offers.', 'hi-IN': '' },
}

// ============================================================================
// SECTION 3: CONSENT MANAGER SERVICE
// ============================================================================

/**
 * Consent Manager Service
 * Handles all consent operations per DPDP Act 2023
 */
export class ConsentManager {
  /**
   * Record patient consent
   */
  static async grantConsent(params: {
    tenantId: string
    patientId: string
    purpose: ConsentPurpose
    collectedBy: string
    collectionMethod: 'digital' | 'paper' | 'verbal'
    languageCode?: string
    expiresAt?: Date
    ipAddress?: string
    userAgent?: string
  }): Promise<ConsentRecord> {
    const { db } = await getHospitalTenantContext(params.tenantId)
    const languageCode = params.languageCode || 'en-IN'

    // Get consent text in patient's language
    const consentText =
      CONSENT_TEMPLATES[params.purpose]?.[languageCode] ||
      CONSENT_TEMPLATES[params.purpose]?.['en-IN'] ||
      `Consent for ${params.purpose}`

    // Check for existing consent
    const existing = await this.getConsent(
      params.tenantId,
      params.patientId,
      params.purpose
    )

    const record: Partial<ConsentRecord> = {
      tenantId: params.tenantId,
      patientId: params.patientId,
      purpose: params.purpose,
      status: ConsentStatus.GRANTED,
      version: existing ? existing.version + 1 : 1,
      grantedAt: new Date(),
      expiresAt: params.expiresAt,
      collectedBy: params.collectedBy,
      collectionMethod: params.collectionMethod,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      consentText,
      languageCode,
      updatedAt: new Date(),
    }

    // Store consent (upsert)
    // const saved = await db.patientConsent.upsert({
    //   where: {
    //     tenantId_patientId_purpose: {
    //       tenantId: params.tenantId,
    //       patientId: params.patientId,
    //       purpose: params.purpose,
    //     },
    //   },
    //   create: { ...record, id: crypto.randomUUID(), createdAt: new Date() },
    //   update: record,
    // })

    // Audit log
    await AuditLogger.logPhiWrite({
      tenantId: params.tenantId,
      actorId: params.collectedBy,
      actorRole: 'staff',
      resourceType: 'consent',
      resourceId: params.patientId,
      operation: existing ? 'update' : 'create',
      changedFields: ['consent', params.purpose],
    })

    // Return mock for template
    return {
      ...record,
      id: crypto.randomUUID(),
      createdAt: new Date(),
    } as ConsentRecord
  }

  /**
   * Withdraw patient consent
   */
  static async withdrawConsent(params: {
    tenantId: string
    patientId: string
    purpose: ConsentPurpose
    withdrawnBy: string
    reason?: string
  }): Promise<ConsentRecord | null> {
    const { db } = await getHospitalTenantContext(params.tenantId)

    const existing = await this.getConsent(
      params.tenantId,
      params.patientId,
      params.purpose
    )

    if (!existing || existing.status !== ConsentStatus.GRANTED) {
      return null
    }

    // Update consent status
    // const updated = await db.patientConsent.update({
    //   where: { id: existing.id },
    //   data: {
    //     status: ConsentStatus.WITHDRAWN,
    //     withdrawnAt: new Date(),
    //     version: existing.version + 1,
    //     updatedAt: new Date(),
    //   },
    // })

    // Audit log
    await AuditLogger.logPhiWrite({
      tenantId: params.tenantId,
      actorId: params.withdrawnBy,
      actorRole: 'patient',
      resourceType: 'consent',
      resourceId: params.patientId,
      operation: 'update',
      changedFields: ['consent_withdrawn', params.purpose],
    })

    return {
      ...existing,
      status: ConsentStatus.WITHDRAWN,
      withdrawnAt: new Date(),
      version: existing.version + 1,
    }
  }

  /**
   * Get current consent status for a purpose
   */
  static async getConsent(
    tenantId: string,
    patientId: string,
    purpose: ConsentPurpose
  ): Promise<ConsentRecord | null> {
    const { db } = await getHospitalTenantContext(tenantId)

    // const consent = await db.patientConsent.findUnique({
    //   where: {
    //     tenantId_patientId_purpose: { tenantId, patientId, purpose },
    //   },
    // })

    // Check if expired
    // if (consent?.expiresAt && consent.expiresAt < new Date()) {
    //   return { ...consent, status: ConsentStatus.EXPIRED }
    // }

    return null // Placeholder
  }

  /**
   * Get all consents for a patient
   */
  static async getAllConsents(
    tenantId: string,
    patientId: string
  ): Promise<ConsentRecord[]> {
    const { db } = await getHospitalTenantContext(tenantId)

    // const consents = await db.patientConsent.findMany({
    //   where: { tenantId, patientId },
    //   orderBy: { purpose: 'asc' },
    // })

    return [] // Placeholder
  }

  /**
   * Check if patient has granted consent for a purpose
   */
  static async hasConsent(
    tenantId: string,
    patientId: string,
    purpose: ConsentPurpose
  ): Promise<boolean> {
    const consent = await this.getConsent(tenantId, patientId, purpose)

    if (!consent) return false
    if (consent.status !== ConsentStatus.GRANTED) return false
    if (consent.expiresAt && consent.expiresAt < new Date()) return false

    return true
  }

  /**
   * Check multiple consents at once
   */
  static async hasAllConsents(
    tenantId: string,
    patientId: string,
    purposes: ConsentPurpose[]
  ): Promise<{ hasAll: boolean; missing: ConsentPurpose[] }> {
    const missing: ConsentPurpose[] = []

    for (const purpose of purposes) {
      const hasIt = await this.hasConsent(tenantId, patientId, purpose)
      if (!hasIt) {
        missing.push(purpose)
      }
    }

    return {
      hasAll: missing.length === 0,
      missing,
    }
  }

  /**
   * Get consent text for display
   */
  static getConsentText(
    purpose: ConsentPurpose,
    languageCode: string = 'en-IN'
  ): string {
    return (
      CONSENT_TEMPLATES[purpose]?.[languageCode] ||
      CONSENT_TEMPLATES[purpose]?.['en-IN'] ||
      `Consent for ${purpose}`
    )
  }
}

// ============================================================================
// SECTION 4: CONSENT ENFORCEMENT MIDDLEWARE
// ============================================================================

/**
 * Require consent before processing
 */
export async function requireConsent(
  tenantId: string,
  patientId: string,
  purposes: ConsentPurpose[]
): Promise<{ allowed: boolean; missing: ConsentPurpose[] }> {
  const result = await ConsentManager.hasAllConsents(tenantId, patientId, purposes)

  if (!result.hasAll) {
    // Log consent check failure
    await AuditLogger.logSecurityAlert({
      tenantId,
      alertType: 'CONSENT_MISSING',
      description: `Missing consent for: ${result.missing.join(', ')}`,
      metadata: { patientId, missing: result.missing },
    })
  }

  return { allowed: result.hasAll, missing: result.missing }
}

/**
 * Consent check decorator for service methods
 */
export function RequireConsent(...purposes: ConsentPurpose[]) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value

    descriptor.value = async function (...args: any[]) {
      // Expect tenantId and patientId in first argument
      const { tenantId, patientId } = args[0] || {}

      if (!tenantId || !patientId) {
        throw new Error('tenantId and patientId required for consent check')
      }

      const { allowed, missing } = await requireConsent(
        tenantId,
        patientId,
        purposes
      )

      if (!allowed) {
        throw new Error(
          `Patient consent required for: ${missing.join(', ')}`
        )
      }

      return originalMethod.apply(this, args)
    }

    return descriptor
  }
}

// ============================================================================
// SECTION 5: CONSENT FORM HELPERS
// ============================================================================

/**
 * Get consent form data for UI
 */
export function getConsentFormData(languageCode: string = 'en-IN') {
  return Object.values(ConsentPurpose).map((purpose) => ({
    purpose,
    text: ConsentManager.getConsentText(purpose, languageCode),
    required: isRequiredConsent(purpose),
    category: getConsentCategory(purpose),
  }))
}

/**
 * Check if consent is required (cannot proceed without)
 */
function isRequiredConsent(purpose: ConsentPurpose): boolean {
  const required = [
    ConsentPurpose.TREATMENT,
    ConsentPurpose.MEDICAL_RECORDS,
  ]
  return required.includes(purpose)
}

/**
 * Get consent category for grouping in UI
 */
function getConsentCategory(purpose: ConsentPurpose): string {
  const categories: Record<string, ConsentPurpose[]> = {
    'Healthcare': [
      ConsentPurpose.TREATMENT,
      ConsentPurpose.DIAGNOSIS,
      ConsentPurpose.EMERGENCY_CARE,
    ],
    'Data Storage': [
      ConsentPurpose.MEDICAL_RECORDS,
      ConsentPurpose.LAB_RESULTS,
      ConsentPurpose.PRESCRIPTION_HISTORY,
    ],
    'Communications': [
      ConsentPurpose.SMS_NOTIFICATIONS,
      ConsentPurpose.EMAIL_NOTIFICATIONS,
      ConsentPurpose.WHATSAPP_NOTIFICATIONS,
    ],
    'Data Sharing': [
      ConsentPurpose.SHARE_WITH_DOCTORS,
      ConsentPurpose.SHARE_WITH_LABS,
      ConsentPurpose.SHARE_WITH_PHARMACY,
      ConsentPurpose.SHARE_WITH_INSURANCE,
      ConsentPurpose.SHARE_WITH_GOVERNMENT,
    ],
    'Research': [
      ConsentPurpose.ANONYMIZED_RESEARCH,
      ConsentPurpose.QUALITY_IMPROVEMENT,
    ],
    'Marketing': [
      ConsentPurpose.MARKETING,
      ConsentPurpose.THIRD_PARTY_OFFERS,
    ],
  }

  for (const [category, purposes] of Object.entries(categories)) {
    if (purposes.includes(purpose)) {
      return category
    }
  }

  return 'Other'
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Create PatientConsent table in hospital schema
[ ] Implement consent collection during patient registration
[ ] Check consent before sharing data with third parties
[ ] Provide consent withdrawal UI for patients
[ ] Add consent audit trail to patient profile
[ ] Implement consent expiry notifications
[ ] Support multiple languages for consent text
[ ] Track consent version history
*/
