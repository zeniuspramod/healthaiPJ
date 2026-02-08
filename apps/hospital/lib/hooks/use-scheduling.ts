/**
 * OPD Scheduling SWR Hooks
 * Location: apps/hospital/lib/hooks/use-scheduling.ts
 *
 * Custom hooks for OPD appointment scheduling data fetching and
 * mutations with SWR. Provides hooks for available slots, booking,
 * rescheduling, cancelling appointments, and OPD shift management.
 *
 * @module useScheduling
 */

"use client";

import useSWR, { type SWRConfiguration } from "swr";
import useSWRMutation from "swr/mutation";
import type {
  BookAppointment,
  SlotResponse,
  ConfigureOpdShift,
} from "@/services/opd/scheduling";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base URL for OPD scheduling API endpoints */
const SCHEDULING_API_BASE = "/api/v1/opd/scheduling";

/** URL for available slots endpoint */
const SLOTS_API_URL = `${SCHEDULING_API_BASE}/slots`;

/** URL for booking endpoint */
const BOOK_API_URL = `${SCHEDULING_API_BASE}/book`;

/** URL for roster (OPD shifts) endpoint */
const ROSTER_API_URL = `${SCHEDULING_API_BASE}/roster`;

// =============================================================================
// TYPES
// =============================================================================

/** Standard API response envelope */
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

/** Reschedule appointment arguments */
interface RescheduleArgs {
  newDate: string;
  newTime: string;
}

/** Cancel appointment arguments */
interface CancelArgs {
  reason: string;
}

/** OPD shift record returned from the roster endpoint */
interface OpdShiftRecord {
  id: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  consultationDuration: number | null;
  maxPatients: number | null;
  bufferTime: number | null;
  breakStartTime: string | null;
  breakEndTime: string | null;
  departmentId: string | null;
  providerId: string;
  providerName: string;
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
 * Fetches available appointment slots for a provider within a date range
 *
 * Uses conditional fetching — only triggers when all three parameters
 * (providerId, fromDate, toDate) are provided. Returns slot data with
 * availability status for each time slot.
 *
 * @param providerId - Provider (doctor) ID to query slots for
 * @param fromDate - Start date in ISO format (YYYY-MM-DD)
 * @param toDate - End date in ISO format (YYYY-MM-DD)
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with SlotResponse array
 *
 * @example
 * ```typescript
 * const { data, isLoading } = useAvailableSlots('doc_123', '2025-03-15', '2025-03-22')
 * data?.forEach(slot => console.log(slot.startTime, slot.availableSlots))
 * ```
 */
export function useAvailableSlots(
  providerId: string | undefined | null,
  fromDate: string | undefined | null,
  toDate: string | undefined | null,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<SlotResponse[]>> {
  const key =
    providerId && fromDate && toDate
      ? `${SLOTS_API_URL}?providerId=${providerId}&fromDate=${fromDate}&toDate=${toDate}`
      : null;

  return useSWR<SlotResponse[]>(key, fetcher<SlotResponse[]>, {
    revalidateOnFocus: false,
    ...config,
  });
}

/**
 * Books an appointment via POST mutation
 *
 * Sends a booking request to the scheduling API. The service validates
 * slot availability, creates the Appointment record, and marks the
 * confirmation flag for notification dispatch.
 *
 * @returns SWR mutation hook for appointment booking
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useBookAppointment()
 * const appointment = await trigger({
 *   patientId: 'pat_456',
 *   providerId: 'doc_789',
 *   appointmentDate: '2025-03-15',
 *   startTime: '10:30',
 *   consultationType: 'opd',
 *   reasonForVisit: 'Routine checkup',
 * })
 * ```
 */
export function useBookAppointment(): ReturnType<
  typeof useSWRMutation<unknown, Error, string, BookAppointment>
> {
  return useSWRMutation(
    BOOK_API_URL,
    (url: string, { arg }: { arg: BookAppointment }) =>
      mutationFetcher<unknown, BookAppointment>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Reschedules an appointment via PUT mutation
 *
 * Uses conditional key — only activates when appointmentId is provided.
 * The service links the original and new appointments via
 * rescheduledFrom/rescheduledTo fields.
 *
 * @param appointmentId - Appointment ID to reschedule
 * @returns SWR mutation hook for rescheduling
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useRescheduleAppointment('apt_123')
 * const updated = await trigger({ newDate: '2025-03-20', newTime: '14:00' })
 * ```
 */
export function useRescheduleAppointment(
  appointmentId: string | undefined | null,
): ReturnType<
  typeof useSWRMutation<unknown, Error, string | null, RescheduleArgs>
> {
  const key = appointmentId
    ? `${SCHEDULING_API_BASE}/${appointmentId}/reschedule`
    : null;

  return useSWRMutation(key, (url: string, { arg }: { arg: RescheduleArgs }) =>
    mutationFetcher<unknown, RescheduleArgs>(url, {
      arg: { method: "PUT", body: arg },
    }),
  );
}

/**
 * Cancels an appointment via PUT mutation
 *
 * Uses conditional key — only activates when appointmentId is provided.
 * The service updates the appointment status to CANCELLED, records the
 * cancellation reason, and releases the slot for other bookings.
 *
 * @param appointmentId - Appointment ID to cancel
 * @returns SWR mutation hook for cancellation
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useCancelAppointment('apt_123')
 * const cancelled = await trigger({ reason: 'Patient requested cancellation' })
 * ```
 */
export function useCancelAppointment(
  appointmentId: string | undefined | null,
): ReturnType<
  typeof useSWRMutation<unknown, Error, string | null, CancelArgs>
> {
  const key = appointmentId
    ? `${SCHEDULING_API_BASE}/${appointmentId}/cancel`
    : null;

  return useSWRMutation(key, (url: string, { arg }: { arg: CancelArgs }) =>
    mutationFetcher<unknown, CancelArgs>(url, {
      arg: { method: "PUT", body: arg },
    }),
  );
}

/**
 * Fetches OPD shifts (roster) for a provider
 *
 * Uses conditional fetching — only triggers when providerId is provided.
 * Returns shift records with OPD configuration fields (consultation
 * duration, max patients, buffer time, break windows).
 *
 * @param providerId - Provider (doctor) ID to query shifts for
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with OpdShiftRecord array
 *
 * @example
 * ```typescript
 * const { data, isLoading } = useOpdShifts('doc_123')
 * data?.forEach(shift => console.log(shift.shiftName, shift.maxPatients))
 * ```
 */
export function useOpdShifts(
  providerId: string | undefined | null,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<OpdShiftRecord[]>> {
  const key = providerId ? `${ROSTER_API_URL}?providerId=${providerId}` : null;

  return useSWR<OpdShiftRecord[]>(key, fetcher<OpdShiftRecord[]>, {
    revalidateOnFocus: false,
    ...config,
  });
}

/**
 * Configures an OPD shift via POST mutation
 *
 * Sends OPD scheduling fields (consultation duration, max patients,
 * buffer time, break window) to update an existing Shift record.
 * Used by administrators to set up doctor availability for OPD.
 *
 * @returns SWR mutation hook for shift configuration
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useConfigureOpdShift()
 * const shift = await trigger({
 *   shiftId: 'shift_abc',
 *   consultationDuration: 20,
 *   maxPatients: 30,
 *   bufferTime: 5,
 * })
 * ```
 */
export function useConfigureOpdShift(): ReturnType<
  typeof useSWRMutation<unknown, Error, string, ConfigureOpdShift>
> {
  return useSWRMutation(
    ROSTER_API_URL,
    (url: string, { arg }: { arg: ConfigureOpdShift }) =>
      mutationFetcher<unknown, ConfigureOpdShift>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}
