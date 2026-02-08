/**
 * OPD Queue SWR Hooks
 * Location: apps/hospital/lib/hooks/use-opd-queue.ts
 *
 * Custom hooks for OPD queue data fetching and mutations with SWR.
 * Provides real-time queue polling (5s interval), call-next mutation,
 * token status update mutation, and walk-in registration.
 *
 * @module useOpdQueue
 */

import useSWR, { type SWRConfiguration } from "swr";
import useSWRMutation from "swr/mutation";
import type {
  QueueDashboardResponse,
  QueueTokenResponse,
  CallNextRequest,
  UpdateTokenStatus,
  QueryQueue,
  RegisterWalkIn,
} from "@/services/opd/queue";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base URL for OPD queue API endpoints */
const QUEUE_API_BASE = "/api/v1/opd/queue";

/** Default polling interval for real-time queue updates (5 seconds) */
const QUEUE_REFRESH_INTERVAL_MS = 5_000;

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
 * Generic mutation fetcher for POST/PUT operations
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
// HELPERS
// =============================================================================

/**
 * Builds the queue API URL with optional query parameters
 *
 * @param filters - Optional queue filter criteria
 * @returns Full API URL with query string
 */
function buildQueueUrl(filters?: QueryQueue): string {
  const params = new URLSearchParams();

  if (filters?.date) params.set("date", filters.date.toISOString());
  if (filters?.queueType) params.set("queueType", filters.queueType);
  if (filters?.departmentId) params.set("departmentId", filters.departmentId);
  if (filters?.providerId) params.set("providerId", filters.providerId);
  if (filters?.status) params.set("status", filters.status);

  const query = params.toString();
  return query ? `${QUEUE_API_BASE}?${query}` : QUEUE_API_BASE;
}

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Fetches today's OPD queue with real-time polling (5s interval)
 *
 * Returns grouped tokens (waiting, called, in_consultation, completed)
 * with summary metrics and wait time estimates. Automatically refreshes
 * every 5 seconds for near-real-time updates.
 *
 * @param filters - Optional filter criteria (queueType, departmentId, providerId)
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with QueueDashboardResponse data
 *
 * @example
 * ```typescript
 * const { data, isLoading } = useOpdQueue({ queueType: 'opd', providerId: 'doc1' })
 * console.log(data?.summary.waitingCount)
 * ```
 */
export function useOpdQueue(
  filters?: QueryQueue,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<QueueDashboardResponse>> {
  const url = buildQueueUrl(filters);

  return useSWR<QueueDashboardResponse>(url, fetcher<QueueDashboardResponse>, {
    refreshInterval: QUEUE_REFRESH_INTERVAL_MS,
    revalidateOnFocus: true,
    ...config,
  });
}

/**
 * Calls the next highest-priority waiting patient for a provider
 *
 * Triggers a POST to the queue endpoint, selecting the highest-priority
 * waiting token and transitioning it to "called" status.
 *
 * @returns SWR mutation hook for call-next operation
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useCallNext()
 * const calledToken = await trigger({ providerId: 'doc1', counterNumber: 'R-3' })
 * ```
 */
export function useCallNext(): ReturnType<
  typeof useSWRMutation<QueueTokenResponse, Error, string, CallNextRequest>
> {
  return useSWRMutation(
    QUEUE_API_BASE,
    (url: string, { arg }: { arg: CallNextRequest }) =>
      mutationFetcher<QueueTokenResponse, CallNextRequest>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Updates a queue token's status (e.g., called → in_consultation → completed)
 *
 * Triggers a PUT to the token-specific endpoint with transition validation.
 * The tokenId is provided when calling trigger.
 *
 * @param tokenId - Queue token ID to update
 * @returns SWR mutation hook for status update operation
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useUpdateTokenStatus('tok_123')
 * const updated = await trigger({ status: 'in_consultation' })
 * ```
 */
export function useUpdateTokenStatus(
  tokenId: string,
): ReturnType<
  typeof useSWRMutation<
    QueueTokenResponse,
    Error,
    string | null,
    UpdateTokenStatus
  >
> {
  return useSWRMutation(
    tokenId ? `${QUEUE_API_BASE}/${tokenId}` : null,
    (url: string, { arg }: { arg: UpdateTokenStatus }) =>
      mutationFetcher<QueueTokenResponse, UpdateTokenStatus>(url, {
        arg: { method: "PUT", body: arg },
      }),
  );
}

// =============================================================================
// WALK-IN REGISTRATION
// =============================================================================

/** Walk-in registration API endpoint */
const WALKIN_API_URL = "/api/v1/opd/queue/walkin";

/**
 * Registers a walk-in patient via POST mutation
 *
 * Creates an Appointment (bookingSource="walk_in", status=CHECKED_IN)
 * and a QueueToken with triage-based priority. Returns the created
 * token with position and priority information.
 *
 * @returns SWR mutation hook for walk-in registration
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useRegisterWalkIn()
 * const token = await trigger({
 *   patientId: 'pat_123',
 *   providerId: 'doc_456',
 *   consultationType: 'opd',
 *   isEmergency: false,
 *   isSeniorCitizen: true,
 * })
 * console.log(token.displayToken, token.priority)
 * ```
 */
export function useRegisterWalkIn(): ReturnType<
  typeof useSWRMutation<QueueTokenResponse, Error, string, RegisterWalkIn>
> {
  return useSWRMutation(
    WALKIN_API_URL,
    (url: string, { arg }: { arg: RegisterWalkIn }) =>
      mutationFetcher<QueueTokenResponse, RegisterWalkIn>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}
