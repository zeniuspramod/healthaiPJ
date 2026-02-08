/**
 * OPD Follow-Up SWR Hooks
 * Location: apps/hospital/lib/hooks/use-followups.ts
 *
 * Custom hooks for follow-up data fetching and mutations with SWR.
 * Provides a GET hook for querying follow-up lists and a POST mutation
 * hook for scheduling new follow-up appointments.
 *
 * @module useFollowUps
 */

import useSWR, { type SWRConfiguration } from "swr";
import useSWRMutation from "swr/mutation";
import type {
  QueryFollowUps,
  FollowUpListResponse,
  FollowUpResponse,
  ScheduleFollowUp,
} from "@/services/opd/followup";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base URL for follow-up list API endpoint */
const FOLLOWUPS_API_BASE = "/api/v1/opd/followups";

/** URL for scheduling a follow-up appointment */
const SCHEDULE_API_URL = "/api/v1/opd/followups/schedule";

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
 * Generic POST mutation fetcher that unwraps the API response envelope
 *
 * @param url - API endpoint URL
 * @param options - SWR mutation arg containing the request body
 * @returns Unwrapped data from the response
 * @throws {Error} On non-OK response or unsuccessful result
 */
async function mutationFetcher<T, A>(
  url: string,
  { arg }: { arg: A },
): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(arg),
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

/**
 * Builds the follow-ups API URL with optional query parameters
 *
 * @param query - Optional follow-up query filters
 * @returns Full API URL with query string
 */
function buildFollowUpsUrl(query?: QueryFollowUps): string {
  const params = new URLSearchParams();

  if (query?.fromDate) params.set("fromDate", query.fromDate.toISOString());
  if (query?.toDate) params.set("toDate", query.toDate.toISOString());
  if (query?.status) params.set("status", query.status);
  if (query?.providerId) params.set("providerId", query.providerId);
  if (query?.page) params.set("page", String(query.page));
  if (query?.pageSize) params.set("pageSize", String(query.pageSize));

  const qs = params.toString();
  return qs ? `${FOLLOWUPS_API_BASE}?${qs}` : FOLLOWUPS_API_BASE;
}

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Fetches a paginated list of follow-up appointments with optional filters
 *
 * Returns follow-up items with pagination metadata. Supports filtering
 * by date range, status, and provider. Defaults to current date + 7 days
 * on the server when no date range is specified.
 *
 * @param query - Optional filter criteria (fromDate, toDate, status, providerId, page, pageSize)
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with FollowUpListResponse data
 *
 * @example
 * ```typescript
 * const { data, isLoading } = useFollowUps({ status: 'SCHEDULED', page: 1 })
 * console.log(data?.items.length, data?.total)
 * ```
 */
export function useFollowUps(
  query?: QueryFollowUps,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<FollowUpListResponse>> {
  const url = buildFollowUpsUrl(query);

  return useSWR<FollowUpListResponse>(url, fetcher<FollowUpListResponse>, {
    revalidateOnFocus: true,
    ...config,
  });
}

/**
 * Schedules a follow-up appointment via POST mutation
 *
 * Creates a new Appointment with isFollowUp=true linked to the originating
 * appointment. Returns the created follow-up appointment details.
 *
 * @returns SWR mutation hook for scheduling follow-ups
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useScheduleFollowUp()
 * const followUp = await trigger({
 *   appointmentId: 'apt_123',
 *   followUpDate: new Date('2026-02-15'),
 *   followUpReason: 'Review blood sugar levels',
 * })
 * ```
 */
export function useScheduleFollowUp(): ReturnType<
  typeof useSWRMutation<FollowUpResponse, Error, string, ScheduleFollowUp>
> {
  return useSWRMutation(
    SCHEDULE_API_URL,
    (url: string, { arg }: { arg: ScheduleFollowUp }) =>
      mutationFetcher<FollowUpResponse, ScheduleFollowUp>(url, { arg }),
  );
}
