/**
 * OPD Referral SWR Hooks
 * Location: apps/hospital/lib/hooks/use-referrals.ts
 *
 * Custom hooks for referral data fetching and mutations with SWR.
 * Provides a GET hook for querying pending referrals and a POST
 * mutation hook for creating new referrals.
 *
 * @module useReferrals
 */

import useSWR, { type SWRConfiguration } from "swr";
import useSWRMutation from "swr/mutation";
import type {
  QueryReferrals,
  ReferralListResponse,
  ReferralResponse,
  CreateReferral,
} from "@/services/opd/referral";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base URL for referral list API endpoint */
const REFERRALS_API_BASE = "/api/v1/opd/referrals";

/** URL for creating a referral */
const CREATE_API_URL = "/api/v1/opd/referrals/create";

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
 * Builds the referrals API URL with optional query parameters
 *
 * @param query - Optional referral query filters
 * @returns Full API URL with query string
 */
function buildReferralsUrl(query?: QueryReferrals): string {
  const params = new URLSearchParams();

  if (query?.status) params.set("status", query.status);
  if (query?.providerId) params.set("providerId", query.providerId);
  if (query?.page) params.set("page", String(query.page));
  if (query?.pageSize) params.set("pageSize", String(query.pageSize));

  const qs = params.toString();
  return qs ? `${REFERRALS_API_BASE}?${qs}` : REFERRALS_API_BASE;
}

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Fetches a paginated list of pending referrals with optional filters
 *
 * Returns referral items with pagination metadata. Supports filtering
 * by status and provider. Defaults to pending referrals on the server
 * when no status filter is specified.
 *
 * @param query - Optional filter criteria (status, providerId, page, pageSize)
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with ReferralListResponse data
 *
 * @example
 * ```typescript
 * const { data, isLoading } = usePendingReferrals({ status: 'pending', page: 1 })
 * console.log(data?.items.length, data?.total)
 * ```
 */
export function usePendingReferrals(
  query?: QueryReferrals,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<ReferralListResponse>> {
  const url = buildReferralsUrl(query);

  return useSWR<ReferralListResponse>(url, fetcher<ReferralListResponse>, {
    revalidateOnFocus: true,
    ...config,
  });
}

/**
 * Creates a referral via POST mutation
 *
 * Creates a new outgoing Referral record (internal or external) linked
 * to the originating appointment. Returns the created referral details.
 *
 * @returns SWR mutation hook for creating referrals
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useCreateReferral()
 * const referral = await trigger({
 *   appointmentId: 'apt_123',
 *   referralType: 'internal',
 *   referredToSpecialty: 'Cardiology',
 *   reason: 'Suspected arrhythmia',
 *   urgency: 'urgent',
 * })
 * ```
 */
export function useCreateReferral(): ReturnType<
  typeof useSWRMutation<ReferralResponse, Error, string, CreateReferral>
> {
  return useSWRMutation(
    CREATE_API_URL,
    (url: string, { arg }: { arg: CreateReferral }) =>
      mutationFetcher<ReferralResponse, CreateReferral>(url, { arg }),
  );
}
