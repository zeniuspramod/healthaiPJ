/**
 * Appointment SWR Hooks
 * Location: apps/hospital/lib/hooks/use-appointments.ts
 *
 * Custom hooks for appointment data fetching with SWR.
 * Provides check-in mutation, appointment detail, patient history,
 * case file access, and case file PDF export.
 *
 * @module useAppointments
 */

import useSWR, { type SWRConfiguration } from "swr";
import useSWRMutation from "swr/mutation";
import type {
  AppointmentResponse,
  CreateAppointmentCheckIn,
} from "@/services/appointments";
import type {
  CaseFileResponse,
  UpdateCaseFileRequest,
} from "@/services/appointments/case-file.contract";

// =============================================================================
// TYPES
// =============================================================================

/** Standard API response envelope */
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

/** Appointment list response with pagination */
interface AppointmentListResponse {
  data: AppointmentResponse[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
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

// =============================================================================
// APPOINTMENT HOOKS
// =============================================================================

/**
 * Creates a new appointment via check-in
 *
 * @returns SWR mutation hook for appointment check-in
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useCheckIn()
 * const appointment = await trigger({ patientId: 'p1', consultationType: 'opd' })
 * ```
 */
export function useCheckIn(): ReturnType<
  typeof useSWRMutation<
    AppointmentResponse,
    Error,
    string,
    CreateAppointmentCheckIn
  >
> {
  return useSWRMutation(
    "/api/v1/appointments/check-in",
    (url: string, { arg }: { arg: CreateAppointmentCheckIn }) =>
      mutationFetcher<AppointmentResponse, CreateAppointmentCheckIn>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Fetches a single appointment by ID
 *
 * @param id - Appointment ID (pass undefined to skip)
 * @param config - Optional SWR configuration
 * @returns SWR response with AppointmentResponse data
 *
 * @example
 * ```typescript
 * const { data } = useAppointment('apt_123')
 * ```
 */
export function useAppointment(
  id: string | undefined,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<AppointmentResponse>> {
  return useSWR(
    id ? `/api/v1/appointments/${id}` : null,
    fetcher<AppointmentResponse>,
    { revalidateOnFocus: false, ...config },
  );
}

/**
 * Fetches appointment history for a patient
 *
 * @param patientId - Patient ID (pass undefined to skip)
 * @param config - Optional SWR configuration
 * @returns SWR response with AppointmentListResponse data
 *
 * @example
 * ```typescript
 * const { data } = usePatientAppointments('patient_123')
 * ```
 */
export function usePatientAppointments(
  patientId: string | undefined,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<AppointmentListResponse>> {
  return useSWR(
    patientId ? `/api/v1/patients/${patientId}/appointments` : null,
    fetcher<AppointmentListResponse>,
    { revalidateOnFocus: false, ...config },
  );
}

// =============================================================================
// CASE FILE HOOKS
// =============================================================================

/**
 * Fetches the case file for an appointment
 *
 * @param appointmentId - Appointment ID (pass undefined to skip)
 * @param config - Optional SWR configuration
 * @returns SWR response with CaseFileResponse data
 *
 * @example
 * ```typescript
 * const { data } = useCaseFile('apt_123')
 * ```
 */
export function useCaseFile(
  appointmentId: string | undefined,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<CaseFileResponse>> {
  return useSWR(
    appointmentId ? `/api/v1/appointments/${appointmentId}/case-file` : null,
    fetcher<CaseFileResponse>,
    { revalidateOnFocus: false, ...config },
  );
}

/**
 * Updates a case file for an appointment
 *
 * @param appointmentId - Appointment ID
 * @returns SWR mutation hook for case file update
 *
 * @example
 * ```typescript
 * const { trigger } = useUpdateCaseFile('apt_123')
 * await trigger({ chiefComplaint: 'Headache' })
 * ```
 */
export function useUpdateCaseFile(
  appointmentId: string,
): ReturnType<
  typeof useSWRMutation<CaseFileResponse, Error, string, UpdateCaseFileRequest>
> {
  return useSWRMutation(
    `/api/v1/appointments/${appointmentId}/case-file`,
    (url: string, { arg }: { arg: UpdateCaseFileRequest }) =>
      mutationFetcher<CaseFileResponse, UpdateCaseFileRequest>(url, {
        arg: { method: "PUT", body: arg },
      }),
  );
}

/**
 * Exports a case file as PDF (returns blob URL)
 *
 * @param appointmentId - Appointment ID
 * @returns SWR mutation hook that resolves to a blob URL
 *
 * @example
 * ```typescript
 * const { trigger } = useExportCaseFilePdf('apt_123')
 * const blobUrl = await trigger()
 * window.open(blobUrl)
 * ```
 */
export function useExportCaseFilePdf(
  appointmentId: string,
): ReturnType<typeof useSWRMutation<string, Error, string, void>> {
  return useSWRMutation(
    `/api/v1/appointments/${appointmentId}/case-file/export`,
    async (url: string) => {
      const response = await fetch(url, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("PDF export failed");
      const blob = await response.blob();
      return URL.createObjectURL(blob);
    },
  );
}
