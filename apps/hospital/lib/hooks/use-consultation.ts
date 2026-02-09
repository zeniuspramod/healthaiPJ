/**
 * OPD Consultation SWR Hooks
 * Location: apps/hospital/lib/hooks/use-consultation.ts
 *
 * Custom hooks for OPD consultation data fetching and mutations with SWR.
 * Provides hooks for loading consultation notes, auto-save updates,
 * diagnosis management, consultation finalization, IPD admission initiation,
 * and active consultations listing.
 *
 * For ICD-10 search and clinical template hooks, see use-clinical-templates.ts.
 *
 * @module useConsultation
 */

"use client";

import useSWR, { type SWRConfiguration } from "swr";
import useSWRMutation from "swr/mutation";
import type {
  ConsultationResponse,
  UpdateConsultation,
  AddDiagnosis,
  DiagnosisResponse,
  InitiateAdmission,
} from "@/services/opd/consultation";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base URL for OPD consultation API endpoints */
const CONSULTATIONS_API_BASE = "/api/v1/opd/consultations";

// =============================================================================
// TYPES
// =============================================================================

/** Standard API response envelope */
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

// =============================================================================
// FETCHERS
// =============================================================================

/** Generic GET fetcher that unwraps the API response envelope */
async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url, { credentials: "include" });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(data.error?.message || "Fetch failed") as Error & {
      status: number;
    };
    error.status = response.status;
    throw error;
  }
  const result: ApiResponse<T> = await response.json();
  if (!result.success)
    throw new Error(result.error?.message || "Request failed");
  return result.data as T;
}

/** Generic mutation fetcher for POST/PUT operations */
async function mutationFetcher<T, A>(
  url: string,
  { arg }: { arg: { method: string; body?: A } },
): Promise<T> {
  const response = await fetch(url, {
    method: arg.method,
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: arg.body ? JSON.stringify(arg.body) : undefined,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error?.message || "Request failed");
  }
  const result: ApiResponse<T> = await response.json();
  return result.data as T;
}

// =============================================================================
// HELPERS
// =============================================================================

/** Builds the consultation detail API URL for a specific appointment */
function buildConsultationUrl(appointmentId: string): string {
  return `${CONSULTATIONS_API_BASE}/${appointmentId}`;
}

/** Builds the diagnoses API URL for a specific appointment */
function buildDiagnosesUrl(appointmentId: string): string {
  return `${CONSULTATIONS_API_BASE}/${appointmentId}/diagnoses`;
}

/** Builds the active consultations list API URL with optional filters */
function buildActiveConsultationsUrl(filters?: {
  providerId?: string;
  date?: string;
}): string {
  const params = new URLSearchParams();
  if (filters?.providerId) params.set("providerId", filters.providerId);
  if (filters?.date) params.set("date", filters.date);
  const query = params.toString();
  return query ? `${CONSULTATIONS_API_BASE}?${query}` : CONSULTATIONS_API_BASE;
}

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Fetches a consultation note for a specific appointment
 *
 * Loads the existing ConsultationNote pre-populated with patient history,
 * vitals, and linked diagnoses. Uses conditional fetching — returns null
 * data when appointmentId is falsy, preventing unnecessary API calls.
 *
 * @param appointmentId - Appointment ID to fetch consultation for (falsy skips fetch)
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with ConsultationResponse data
 *
 * @example
 * ```typescript
 * const { data, isLoading } = useConsultation('apt_123')
 * console.log(data?.chiefComplaint, data?.diagnoses)
 * ```
 */
export function useConsultation(
  appointmentId: string | undefined | null,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<ConsultationResponse>> {
  const key = appointmentId ? buildConsultationUrl(appointmentId) : null;

  return useSWR<ConsultationResponse>(key, fetcher<ConsultationResponse>, {
    revalidateOnFocus: false,
    ...config,
  });
}

/**
 * Auto-save consultation note sections via PUT mutation
 *
 * Sends partial consultation updates to the API for incremental saving.
 * Only the fields included in the request are updated — unchanged fields
 * are preserved. The debouncing should be handled in the UI component,
 * not in this hook.
 *
 * @param appointmentId - Appointment ID for the consultation to update
 * @returns SWR mutation hook for consultation auto-save
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useUpdateConsultation('apt_123')
 * await trigger({ chiefComplaint: 'Fever for 3 days', subjective: 'High fever with chills' })
 * ```
 */
export function useUpdateConsultation(
  appointmentId: string | undefined | null,
): ReturnType<
  typeof useSWRMutation<
    ConsultationResponse,
    Error,
    string | null,
    UpdateConsultation
  >
> {
  const key = appointmentId ? buildConsultationUrl(appointmentId) : null;

  return useSWRMutation(
    key,
    (url: string, { arg }: { arg: UpdateConsultation }) =>
      mutationFetcher<ConsultationResponse, UpdateConsultation>(url, {
        arg: { method: "PUT", body: arg },
      }),
  );
}

/**
 * Adds a diagnosis to a consultation via POST mutation
 *
 * Creates a Diagnosis record linked to the patient and medical record
 * with the selected ICD-10 code, diagnosis type, and severity.
 *
 * @param appointmentId - Appointment ID for the consultation
 * @returns SWR mutation hook for adding a diagnosis
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useAddDiagnosis('apt_123')
 * const diagnosis = await trigger({
 *   icd10Code: 'E11.9',
 *   diagnosisName: 'Type 2 diabetes mellitus',
 *   diagnosisType: 'primary',
 *   severity: 'moderate',
 * })
 * ```
 */
export function useAddDiagnosis(
  appointmentId: string | undefined | null,
): ReturnType<
  typeof useSWRMutation<DiagnosisResponse, Error, string | null, AddDiagnosis>
> {
  const key = appointmentId ? buildDiagnosesUrl(appointmentId) : null;

  return useSWRMutation(key, (url: string, { arg }: { arg: AddDiagnosis }) =>
    mutationFetcher<DiagnosisResponse, AddDiagnosis>(url, {
      arg: { method: "POST", body: arg },
    }),
  );
}

/**
 * Finalizes a consultation via POST mutation
 *
 * Marks the ConsultationNote as finalized, updates the appointment
 * status to COMPLETED, and marks the queue token as completed.
 * Validates that a chief complaint and at least one diagnosis exist.
 *
 * @param appointmentId - Appointment ID for the consultation to finalize
 * @returns SWR mutation hook for finalization
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useFinalizeConsultation('apt_123')
 * const finalized = await trigger()
 * console.log(finalized.isFinalized, finalized.finalizedAt)
 * ```
 */
export function useFinalizeConsultation(
  appointmentId: string | undefined | null,
): ReturnType<
  typeof useSWRMutation<ConsultationResponse, Error, string | null, void>
> {
  const key = appointmentId
    ? `${buildConsultationUrl(appointmentId)}/finalize`
    : null;

  return useSWRMutation(key, (url: string) =>
    mutationFetcher<ConsultationResponse, undefined>(url, {
      arg: { method: "POST" },
    }),
  );
}

/**
 * Initiates an IPD admission from the OPD consultation via POST mutation
 *
 * Creates an admission request pre-populated with the current consultation's
 * diagnosis, treatment plan, and clinical notes. Only ward preference and
 * bed type selection are required from the doctor.
 *
 * @param appointmentId - Appointment ID for the consultation
 * @returns SWR mutation hook for admission initiation
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useInitiateAdmission('apt_123')
 * const admission = await trigger({
 *   bedType: 'semi_private',
 *   admissionReason: 'Uncontrolled blood sugar requiring IV insulin',
 * })
 * ```
 */
export function useInitiateAdmission(
  appointmentId: string | undefined | null,
): ReturnType<
  typeof useSWRMutation<unknown, Error, string | null, InitiateAdmission>
> {
  const key = appointmentId
    ? `${buildConsultationUrl(appointmentId)}/admit`
    : null;

  return useSWRMutation(
    key,
    (url: string, { arg }: { arg: InitiateAdmission }) =>
      mutationFetcher<unknown, InitiateAdmission>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Fetches the list of active consultations with optional filters
 *
 * Returns appointment records for consultations currently in progress
 * or awaiting the doctor. Supports filtering by provider and date.
 *
 * @param filters - Optional filter criteria (providerId, date)
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with active consultation records
 *
 * @example
 * ```typescript
 * const { data, isLoading } = useActiveConsultations({ providerId: 'doc_123' })
 * ```
 */
export function useActiveConsultations(
  filters?: { providerId?: string; date?: string },
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<unknown[]>> {
  const url = buildActiveConsultationsUrl(filters);

  return useSWR<unknown[]>(url, fetcher<unknown[]>, {
    revalidateOnFocus: true,
    ...config,
  });
}
