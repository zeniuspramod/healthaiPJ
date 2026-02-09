/**
 * Patient SWR Hooks
 * Location: apps/hospital/lib/hooks/use-patients.ts
 *
 * Custom hooks for patient data fetching with SWR.
 * Provides type-safe CRUD operations, search, and profile aggregation.
 *
 * @module usePatients
 */

import useSWR, { type SWRConfiguration } from "swr";
import useSWRMutation from "swr/mutation";
import type {
  PatientResponse,
  PatientListResponse,
  CreatePatientRequest,
  UpdatePatientRequest,
  WhatsAppConsentRequest,
} from "@/services/patients";
import type {
  SocialHistoryResponse,
  UpsertSocialHistoryRequest,
} from "@/services/social-history/social-history.contract";
import type { TimelineResponse } from "@/services/timeline/timeline.contract";
import type { ProfileSummary } from "@/services/patient-profile/profile.contract";

// =============================================================================
// TYPES
// =============================================================================

/** Standard API response envelope */
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

/** Patient list query parameters */
interface PatientQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  phone?: string;
  patientType?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

/** Timeline query parameters */
interface TimelineQueryParams {
  type?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

// =============================================================================
// FETCHERS
// =============================================================================

/**
 * Generic GET fetcher that unwraps the API response envelope
 *
 * @param url - API endpoint URL
 * @returns Unwrapped data from the response
 * @throws {Error} On non-OK response or unsuccessful result
 */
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
  if (!result.success) {
    throw new Error(result.error?.message || "Request failed");
  }

  return result.data as T;
}

/**
 * Generic mutation fetcher for POST/PUT/DELETE operations
 *
 * @param url - API endpoint URL
 * @param options - Method and optional body
 * @returns Unwrapped data from the response
 * @throws {Error} On non-OK response
 */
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

/**
 * Builds a URL query string from a params object, filtering out undefined values
 *
 * @param params - Key-value pairs for query parameters
 * @returns Encoded query string (without leading '?')
 */
function buildQueryString(params: object): string {
  return Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join("&");
}

// =============================================================================
// PATIENT HOOKS
// =============================================================================

/**
 * Fetches a single patient by ID
 *
 * @param id - Patient ID (pass undefined to skip fetching)
 * @param config - Optional SWR configuration
 * @returns SWR response with PatientResponse data
 *
 * @example
 * ```typescript
 * const { data, error, isLoading } = usePatient('patient_123')
 * ```
 */
export function usePatient(
  id: string | undefined,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<PatientResponse>> {
  return useSWR(
    id ? `/api/v1/patients/${id}` : null,
    fetcher<PatientResponse>,
    { revalidateOnFocus: false, ...config },
  );
}

/**
 * Fetches a paginated, filterable list of patients
 *
 * @param params - Query parameters (page, search, filters, sorting)
 * @param config - Optional SWR configuration
 * @returns SWR response with PatientListResponse data
 *
 * @example
 * ```typescript
 * const { data } = usePatients({ page: 1, search: 'John', patientType: 'vip' })
 * ```
 */
export function usePatients(
  params: PatientQueryParams = {},
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<PatientListResponse>> {
  const qs = buildQueryString(params);
  const url = `/api/v1/patients${qs ? `?${qs}` : ""}`;

  return useSWR(url, fetcher<PatientListResponse>, {
    revalidateOnFocus: false,
    ...config,
  });
}

/**
 * Creates a new patient record
 *
 * @returns SWR mutation hook for patient creation
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useCreatePatient()
 * await trigger(patientData)
 * ```
 */
export function useCreatePatient(): ReturnType<
  typeof useSWRMutation<PatientResponse, Error, string, CreatePatientRequest>
> {
  return useSWRMutation(
    "/api/v1/patients",
    (url: string, { arg }: { arg: CreatePatientRequest }) =>
      mutationFetcher<PatientResponse, CreatePatientRequest>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Updates an existing patient record
 *
 * @param id - Patient ID to update
 * @returns SWR mutation hook for patient update
 *
 * @example
 * ```typescript
 * const { trigger } = useUpdatePatient('patient_123')
 * await trigger({ firstName: 'Updated' })
 * ```
 */
export function useUpdatePatient(
  id: string,
): ReturnType<
  typeof useSWRMutation<PatientResponse, Error, string, UpdatePatientRequest>
> {
  return useSWRMutation(
    `/api/v1/patients/${id}`,
    (url: string, { arg }: { arg: UpdatePatientRequest }) =>
      mutationFetcher<PatientResponse, UpdatePatientRequest>(url, {
        arg: { method: "PUT", body: arg },
      }),
  );
}

/**
 * Updates WhatsApp consent for a patient
 *
 * @param id - Patient ID
 * @returns SWR mutation hook for consent update
 *
 * @example
 * ```typescript
 * const { trigger } = useUpdateWhatsAppConsent('patient_123')
 * await trigger({ allowWhatsApp: true })
 * ```
 */
export function useUpdateWhatsAppConsent(
  id: string,
): ReturnType<
  typeof useSWRMutation<PatientResponse, Error, string, WhatsAppConsentRequest>
> {
  return useSWRMutation(
    `/api/v1/patients/${id}/whatsapp-consent`,
    (url: string, { arg }: { arg: WhatsAppConsentRequest }) =>
      mutationFetcher<PatientResponse, WhatsAppConsentRequest>(url, {
        arg: { method: "PUT", body: arg },
      }),
  );
}

// =============================================================================
// TIMELINE HOOK
// =============================================================================

/**
 * Fetches the clinical timeline for a patient
 *
 * @param patientId - Patient ID (pass undefined to skip)
 * @param params - Optional timeline filters (type, keyword, pagination)
 * @param config - Optional SWR configuration
 * @returns SWR response with TimelineResponse data
 *
 * @example
 * ```typescript
 * const { data } = usePatientTimeline('patient_123', { type: 'opd' })
 * ```
 */
export function usePatientTimeline(
  patientId: string | undefined,
  params: TimelineQueryParams = {},
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<TimelineResponse>> {
  const qs = buildQueryString(params);
  const url = patientId
    ? `/api/v1/patients/${patientId}/timeline${qs ? `?${qs}` : ""}`
    : null;

  return useSWR(url, fetcher<TimelineResponse>, {
    revalidateOnFocus: false,
    ...config,
  });
}

// =============================================================================
// SOCIAL HISTORY HOOK
// =============================================================================

/**
 * Fetches the current social history snapshot for a patient
 *
 * @param patientId - Patient ID (pass undefined to skip)
 * @param config - Optional SWR configuration
 * @returns SWR response with SocialHistoryResponse data
 *
 * @example
 * ```typescript
 * const { data } = useSocialHistory('patient_123')
 * ```
 */
export function useSocialHistory(
  patientId: string | undefined,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<SocialHistoryResponse>> {
  return useSWR(
    patientId ? `/api/v1/patients/${patientId}/social-history` : null,
    fetcher<SocialHistoryResponse>,
    { revalidateOnFocus: false, ...config },
  );
}

// =============================================================================
// SOCIAL HISTORY MUTATION HOOK
// =============================================================================

/**
 * Upserts social history for a patient (creates or updates)
 *
 * @param patientId - Patient ID to update social history for
 * @returns SWR mutation trigger and state
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useUpsertSocialHistory('patient_123')
 * await trigger({ method: 'PUT', body: { smokingStatus: 'never' } })
 * ```
 */
export function useUpsertSocialHistory(
  patientId: string,
): ReturnType<
  typeof useSWRMutation<
    SocialHistoryResponse,
    Error,
    string,
    UpsertSocialHistoryRequest
  >
> {
  return useSWRMutation(
    `/api/v1/patients/${patientId}/social-history`,
    (url: string, { arg }: { arg: UpsertSocialHistoryRequest }) =>
      mutationFetcher<SocialHistoryResponse, UpsertSocialHistoryRequest>(url, {
        arg: { method: "PUT", body: arg },
      }),
  );
}

// =============================================================================
// PROFILE SUMMARY HOOK
// =============================================================================

/**
 * Fetches the 360-degree profile summary for a patient
 *
 * @param patientId - Patient ID (pass undefined to skip)
 * @param config - Optional SWR configuration
 * @returns SWR response with ProfileSummary data
 *
 * @example
 * ```typescript
 * const { data } = usePatientProfile('patient_123')
 * ```
 */
export function usePatientProfile(
  patientId: string | undefined,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<ProfileSummary>> {
  return useSWR(
    patientId ? `/api/v1/patients/${patientId}/profile-summary` : null,
    fetcher<ProfileSummary>,
    { revalidateOnFocus: false, ...config },
  );
}

/**
 * Searches patients by query string (for autocomplete/lookup)
 *
 * @param query - Search query (minimum 2 characters to trigger)
 * @param enabled - Whether to enable the search (default: true)
 * @returns SWR response with PatientListResponse data
 *
 * @example
 * ```typescript
 * const { data } = usePatientSearch('John', true)
 * ```
 */
export function usePatientSearch(
  query: string,
  enabled = true,
): ReturnType<typeof useSWR<PatientListResponse>> {
  return useSWR(
    enabled && query.length >= 2
      ? `/api/v1/patients?search=${encodeURIComponent(query)}&pageSize=10`
      : null,
    fetcher<PatientListResponse>,
    { revalidateOnFocus: false, dedupingInterval: 300 },
  );
}
