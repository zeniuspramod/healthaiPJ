/**
 * Patient Workflow Triggers
 * Location: apps/hospital/services/patients/patient.triggers.ts
 *
 * Handles consent and survey trigger integration for patient lifecycle events.
 * Triggers are fire-and-forget — failures are logged but do not block the
 * calling operation (registration, profile update, appointment completion).
 *
 * Requirements: 7.1-7.2, 9.1, 9.4, 9.5
 * @module PatientTriggers
 */

import { ConsentTemplateService } from "@/services/consent-template/consent-template.service";
import { AuditLogger, AuditResource } from "@/lib/security";
import type { PatientRecord } from "./patient.repository";
import { calculateCompleteness } from "./patient.helpers";

// =============================================================================
// TYPES
// =============================================================================

/** Result of a consent trigger operation */
export interface ConsentTriggerResult {
  triggered: boolean;
  templateIds: string[];
  triggerEvent: string;
}

/** Result of a survey trigger operation */
export interface SurveyTriggerResult {
  scheduled: boolean;
  scheduledAt: Date | null;
  channel: string | null;
  reason: string;
}

// =============================================================================
// CONSTANTS
// =============================================================================

/** Trigger event for patient registration */
const TRIGGER_REGISTRATION = "registration";

/** Trigger event for hospital admission (IPD) */
const TRIGGER_ADMISSION = "admission";

/** IPD completeness threshold to trigger admission consents */
const IPD_COMPLETENESS_THRESHOLD = 100;

/** Delay in hours before sending post-OPD survey */
const POST_OPD_SURVEY_DELAY_HOURS = 24;

/** Milliseconds per hour */
const MS_PER_HOUR = 3_600_000;

/** DND window start hour (10 PM IST) */
const DND_START_HOUR = 22;

/** DND window end hour (8 AM IST) */
const DND_END_HOUR = 8;

// =============================================================================
// CONSENT TRIGGERS
// =============================================================================

/**
 * Triggers general treatment consent forms after quick registration.
 * Queries active consent templates with triggerEvent='registration'
 * and logs the trigger for audit compliance.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param patient - Newly created patient record
 * @returns Consent trigger result with template IDs
 *
 * @example
 * ```typescript
 * const result = await triggerRegistrationConsent('t1', patient)
 * // { triggered: true, templateIds: ['tpl-1'], triggerEvent: 'registration' }
 * ```
 */
export async function triggerRegistrationConsent(
  tenantId: string,
  patient: PatientRecord,
): Promise<ConsentTriggerResult> {
  try {
    const templates = await ConsentTemplateService.getRequiredTemplates(
      tenantId,
      TRIGGER_REGISTRATION,
    );

    if (templates.length === 0) {
      return {
        triggered: false,
        templateIds: [],
        triggerEvent: TRIGGER_REGISTRATION,
      };
    }

    const templateIds = templates.map((t) => t.id);
    await logConsentTrigger(
      tenantId,
      patient.id,
      TRIGGER_REGISTRATION,
      templateIds,
    );

    return { triggered: true, templateIds, triggerEvent: TRIGGER_REGISTRATION };
  } catch (error) {
    console.error("Consent trigger (registration) failed:", error);
    return {
      triggered: false,
      templateIds: [],
      triggerEvent: TRIGGER_REGISTRATION,
    };
  }
}

/**
 * Triggers IPD-specific consent forms when a patient's IPD profile
 * completeness reaches 100%. Queries active consent templates with
 * triggerEvent='admission'.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param patient - Updated patient record to evaluate
 * @returns Consent trigger result with template IDs, or not triggered if below threshold
 *
 * @example
 * ```typescript
 * const result = await triggerAdmissionConsentIfComplete('t1', patient)
 * // { triggered: true, templateIds: ['tpl-2'], triggerEvent: 'admission' }
 * ```
 */
export async function triggerAdmissionConsentIfComplete(
  tenantId: string,
  patient: PatientRecord,
): Promise<ConsentTriggerResult> {
  const ipdCompleteness = calculateCompleteness(patient, "ipd");

  if (ipdCompleteness < IPD_COMPLETENESS_THRESHOLD) {
    return {
      triggered: false,
      templateIds: [],
      triggerEvent: TRIGGER_ADMISSION,
    };
  }

  try {
    const templates = await ConsentTemplateService.getRequiredTemplates(
      tenantId,
      TRIGGER_ADMISSION,
    );

    if (templates.length === 0) {
      return {
        triggered: false,
        templateIds: [],
        triggerEvent: TRIGGER_ADMISSION,
      };
    }

    const templateIds = templates.map((t) => t.id);
    await logConsentTrigger(
      tenantId,
      patient.id,
      TRIGGER_ADMISSION,
      templateIds,
    );

    return { triggered: true, templateIds, triggerEvent: TRIGGER_ADMISSION };
  } catch (error) {
    console.error("Consent trigger (admission) failed:", error);
    return {
      triggered: false,
      templateIds: [],
      triggerEvent: TRIGGER_ADMISSION,
    };
  }
}

// =============================================================================
// SURVEY TRIGGERS
// =============================================================================

/**
 * Schedules a post-OPD survey 24 hours after appointment completion.
 * Respects patient communication preferences and DND windows.
 * If the scheduled time falls within DND (10 PM – 8 AM IST),
 * it is pushed to 8 AM the next morning.
 *
 * @param tenantId - Tenant identifier for isolation
 * @param patient - Patient record with communication preferences
 * @param appointmentCompletedAt - Timestamp when the appointment was completed
 * @returns Survey trigger result with scheduled time and channel
 *
 * @example
 * ```typescript
 * const result = schedulePostOpdSurvey('t1', patient, new Date())
 * // { scheduled: true, scheduledAt: Date, channel: 'whatsapp', reason: 'Post-OPD survey' }
 * ```
 */
export function schedulePostOpdSurvey(
  tenantId: string,
  patient: PatientRecord,
  appointmentCompletedAt: Date,
): SurveyTriggerResult {
  const channel = resolvePreferredChannel(patient);
  const rawScheduledAt = new Date(
    appointmentCompletedAt.getTime() +
      POST_OPD_SURVEY_DELAY_HOURS * MS_PER_HOUR,
  );
  const scheduledAt = adjustForDnd(rawScheduledAt);

  logSurveySchedule(tenantId, patient.id, scheduledAt, channel);

  return {
    scheduled: true,
    scheduledAt,
    channel,
    reason: "Post-OPD survey scheduled",
  };
}

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/**
 * Resolves the preferred communication channel based on patient preferences
 *
 * @param patient - Patient record with communication flags
 * @returns Preferred channel string
 */
function resolvePreferredChannel(patient: PatientRecord): string {
  if (patient.allowWhatsApp) return "whatsapp";
  if (patient.allowSMS) return "sms";
  if (patient.allowEmail && patient.email) return "email";
  return "app_notification";
}

/**
 * Adjusts a scheduled time to respect DND windows (10 PM – 8 AM IST).
 * If the time falls within DND, pushes it to 8 AM the next day.
 *
 * @param scheduledAt - Original scheduled time
 * @returns Adjusted time outside DND window
 */
function adjustForDnd(scheduledAt: Date): Date {
  const istHour = getIstHour(scheduledAt);

  if (istHour >= DND_START_HOUR || istHour < DND_END_HOUR) {
    const adjusted = new Date(scheduledAt);
    // Push to 8 AM IST next day (IST = UTC+5:30)
    adjusted.setUTCHours(DND_END_HOUR - 5, 30, 0, 0);
    if (istHour >= DND_START_HOUR) {
      adjusted.setUTCDate(adjusted.getUTCDate() + 1);
    }
    return adjusted;
  }

  return scheduledAt;
}

/**
 * Gets the IST hour (UTC+5:30) from a Date object
 *
 * @param date - Date to convert
 * @returns Hour in IST (0-23)
 */
function getIstHour(date: Date): number {
  const istOffsetMs = 5.5 * MS_PER_HOUR;
  const istTime = new Date(date.getTime() + istOffsetMs);
  return istTime.getUTCHours();
}

/**
 * Logs a consent trigger event for audit compliance
 *
 * @param tenantId - Tenant identifier
 * @param patientId - Patient who triggered the consent
 * @param triggerEvent - Event type that triggered consent
 * @param templateIds - Consent template IDs that were triggered
 */
async function logConsentTrigger(
  tenantId: string,
  patientId: string,
  triggerEvent: string,
  templateIds: string[],
): Promise<void> {
  await AuditLogger.logPhiWrite({
    tenantId,
    resource: AuditResource.PATIENT,
    resourceId: patientId,
    operation: "create",
    endpoint: "internal",
    ipAddress: "server",
    newValues: {
      triggerEvent,
      templateIds,
      triggeredAt: new Date().toISOString(),
    },
  });
}

/**
 * Logs a survey schedule event (fire-and-forget, errors are swallowed)
 *
 * @param tenantId - Tenant identifier
 * @param patientId - Patient for whom survey is scheduled
 * @param scheduledAt - When the survey will be sent
 * @param channel - Communication channel
 */
function logSurveySchedule(
  tenantId: string,
  patientId: string,
  scheduledAt: Date,
  channel: string,
): void {
  AuditLogger.logPhiWrite({
    tenantId,
    resource: AuditResource.PATIENT,
    resourceId: patientId,
    operation: "create",
    endpoint: "internal",
    ipAddress: "server",
    newValues: {
      surveyType: "post_opd",
      scheduledAt: scheduledAt.toISOString(),
      channel,
    },
  }).catch((err) => console.error("Survey schedule audit log failed:", err));
}
