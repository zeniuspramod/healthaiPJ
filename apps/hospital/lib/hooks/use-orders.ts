/**
 * OPD Investigation Orders SWR Hooks
 * Location: apps/hospital/lib/hooks/use-orders.ts
 *
 * Custom hooks for OPD investigation order data fetching and mutations
 * with SWR. Provides hooks for creating orders and fetching orders
 * by appointment.
 *
 * @module useOrders
 */

"use client";

import useSWR, { type SWRConfiguration } from "swr";
import useSWRMutation from "swr/mutation";
import type {
  CreateOrder,
  OrderResponse,
  DuplicateCheckResult,
} from "@/services/opd/orders";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base URL for OPD orders API endpoints */
const ORDERS_API_BASE = "/api/v1/opd/orders";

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
 * @param arg - Mutation arguments with method and optional body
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
 * Creates investigation orders via POST mutation
 *
 * Sends a batch of investigation orders. The API performs duplicate
 * detection, creates order records, and triggers billing.
 *
 * @returns SWR mutation hook for order creation
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useCreateOrders()
 * const records = await trigger({
 *   appointmentId: 'apt_123',
 *   patientId: 'pat_456',
 *   orders: [{ orderType: 'lab', testName: 'CBC', category: 'common_labs', urgency: 'routine' }],
 * })
 * ```
 */
export function useCreateOrders(): ReturnType<
  typeof useSWRMutation<OrderResponse[], Error, string, CreateOrder>
> {
  return useSWRMutation(
    ORDERS_API_BASE,
    (url: string, { arg }: { arg: CreateOrder }) =>
      mutationFetcher<OrderResponse[], CreateOrder>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Fetches investigation orders for an appointment
 *
 * Uses conditional fetching — only triggers when appointmentId is
 * provided. Returns parsed OrderResponse array from the consultation
 * note's investigationsOrdered JSON.
 *
 * @param appointmentId - Appointment ID to fetch orders for
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with OrderResponse array
 *
 * @example
 * ```typescript
 * const { data, isLoading } = useOrdersByAppointment('apt_123')
 * console.log(data?.length, data?.[0]?.testName)
 * ```
 */
export function useOrdersByAppointment(
  appointmentId: string | undefined | null,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<OrderResponse[]>> {
  const key = appointmentId
    ? `${ORDERS_API_BASE}?appointmentId=${appointmentId}`
    : null;

  return useSWR<OrderResponse[]>(key, fetcher<OrderResponse[]>, {
    revalidateOnFocus: false,
    ...config,
  });
}
