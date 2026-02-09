/**
 * OPD Vitals SWR Hooks
 * Location: apps/hospital/lib/hooks/use-vitals.ts
 *
 * Custom hooks for OPD vitals recording and history fetching with SWR.
 * Provides a POST mutation for recording vitals and a GET hook for
 * fetching patient vitals history.
 *
 * @module useVitals
 */

import useSWR, { type SWRConfiguration } from "swr";
import useSWRMutation from "swr/mutation";
import type { VitalsResponse, RecordVitals } from "@/services/opd/vitals";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base URL for OPD vitals API endpoints */
const VITALS_API_BASE = "/api/v1/opd/vitals";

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
 * Generic mutation fetcher for POST operations
 *
 * @param url - API endpoint URL
 * @param options - SWR mutation arg with method and optional body
 * @returns Unwrapped data from the response
 * @throws {Error} On non-OK response or unsuccessful result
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

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Records patient vitals via POST mutation
 *
 * Sends vitals data to the API, which runs triage evaluation,
 * auto-calculates BMI, updates the appointment, and auto-escalates
 * queue token priority if abnormal vitals are detected.
 *
 * @returns SWR mutation hook for vitals recording
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useRecordVitals()
 * const result = await trigger({
 *   patientId: 'p1',
 *   appointmentId: 'a1',
 *   bloodPressureSystolic: 120,
 *   bloodPressureDiastolic: 80,
 *   temperature: 98.6,
 *   temperatureUnit: 'F',
 * })
 * console.log(result.isAbnormal, result.alertFlags)
 * ```
 */
export function useRecordVitals(): ReturnType<
  typeof useSWRMutation<VitalsResponse, Error, string, RecordVitals>
> {
  return useSWRMutation(
    VITALS_API_BASE,
    (url: string, { arg }: { arg: RecordVitals }) =>
      mutationFetcher<VitalsResponse, RecordVitals>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Fetches vitals history for a patient (last N readings, most recent first)
 *
 * Uses conditional fetching — returns null data when patientId is undefined,
 * preventing unnecessary API calls before a patient is selected.
 *
 * @param patientId - Patient ID to fetch vitals for (undefined skips fetch)
 * @param limit - Maximum number of readings to return (default: 5)
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with VitalsResponse array
 *
 * @example
 * ```typescript
 * const { data, isLoading } = useVitalsHistory('patient_123', 5)
 * console.log(data?.[0]?.bloodPressureSystolic)
 * ```
 */
export function useVitalsHistory(
  patientId: string | undefined,
  limit?: number,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<VitalsResponse[]>> {
  const key = patientId ? buildHistoryUrl(patientId, limit) : null;

  return useSWR<VitalsResponse[]>(key, fetcher<VitalsResponse[]>, {
    revalidateOnFocus: false,
    ...config,
  });
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Builds the vitals history API URL with optional limit parameter
 *
 * @param patientId - Patient ID for the URL path
 * @param limit - Optional limit query parameter
 * @returns Full API URL string
 */
function buildHistoryUrl(patientId: string, limit?: number): string {
  const base = `${VITALS_API_BASE}/${patientId}`;
  if (limit === undefined) return base;
  return `${base}?limit=${limit}`;
}
