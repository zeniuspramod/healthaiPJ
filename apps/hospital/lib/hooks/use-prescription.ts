/**
 * OPD Prescription SWR Hooks
 * Location: apps/hospital/lib/hooks/use-prescription.ts
 *
 * Custom hooks for OPD prescription data fetching and mutations with SWR.
 * Provides hooks for creating prescriptions, searching drugs, checking
 * drug interactions, generating e-prescriptions, and fetching Rx templates.
 *
 * @module usePrescription
 */

"use client";

import useSWR, { type SWRConfiguration } from "swr";
import useSWRMutation from "swr/mutation";
import type {
  CreatePrescription,
  PrescriptionResponse,
  DrugSearchResult,
  InteractionCheckResult,
  EPrescription,
} from "@/services/opd/prescription";
import type { RxTemplate } from "@/services/opd/shared/templates.types";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base URL for OPD prescription API endpoints */
const PRESCRIPTIONS_API_BASE = "/api/v1/opd/prescriptions";

/** Drug search endpoint path */
const SEARCH_ENDPOINT = `${PRESCRIPTIONS_API_BASE}/search`;

/** Interaction check endpoint path */
const INTERACTIONS_ENDPOINT = `${PRESCRIPTIONS_API_BASE}/interactions`;

/** E-prescription generation endpoint path */
const E_PRESCRIPTION_ENDPOINT = `${PRESCRIPTIONS_API_BASE}/e-prescription`;

/** Clinical templates API base for Rx templates */
const TEMPLATES_API_BASE = "/api/v1/opd/templates";

/** Minimum query length before triggering drug search */
const MIN_DRUG_QUERY_LENGTH = 2;

/** Deduping interval for drug search requests (ms) */
const DRUG_SEARCH_DEDUP_INTERVAL_MS = 300;

// =============================================================================
// TYPES
// =============================================================================

/** Standard API response envelope */
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

/** Interaction check request body */
interface CheckInteractionsArgs {
  medicationIds: string[];
  currentMedicationIds?: string[];
}

/** E-prescription generation request body */
interface GenerateEPrescriptionArgs {
  prescriptionIds: string[];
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
// HELPERS
// =============================================================================

/**
 * Builds the drug search API URL with query parameters
 *
 * @param query - Search text for medications
 * @param providerId - Provider ID for favorites prioritization
 * @returns Full API URL with query string
 */
function buildDrugSearchUrl(query: string, providerId: string): string {
  const params = new URLSearchParams();
  params.set("query", query);
  params.set("providerId", providerId);
  return `${SEARCH_ENDPOINT}?${params.toString()}`;
}

/**
 * Builds the Rx templates API URL for a provider
 *
 * @param providerId - Provider ID for provider-specific templates
 * @returns Full API URL with query string
 */
function buildRxTemplatesUrl(providerId: string): string {
  const params = new URLSearchParams();
  params.set("type", "rx_template");
  params.set("providerId", providerId);
  return `${TEMPLATES_API_BASE}?${params.toString()}`;
}

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Creates a prescription via POST mutation
 *
 * Sends a prescription creation request with medications array.
 * The API performs interaction checking, drug schedule validation,
 * creates Prescription records, and triggers billing.
 *
 * @returns SWR mutation hook for prescription creation
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useCreatePrescription()
 * const records = await trigger({
 *   appointmentId: 'apt_123',
 *   patientId: 'pat_456',
 *   medications: [{ medicationName: 'Paracetamol', dosage: '500mg', ... }],
 * })
 * ```
 */
export function useCreatePrescription(): ReturnType<
  typeof useSWRMutation<
    PrescriptionResponse[],
    Error,
    string,
    CreatePrescription
  >
> {
  return useSWRMutation(
    PRESCRIPTIONS_API_BASE,
    (url: string, { arg }: { arg: CreatePrescription }) =>
      mutationFetcher<PrescriptionResponse[], CreatePrescription>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Searches drugs with provider favorites prioritized
 *
 * Uses conditional fetching — only triggers when the query meets the
 * minimum length threshold (2 characters). Provider favorites appear
 * at the top of results. Includes deduping to avoid excessive requests
 * during rapid typing.
 *
 * @param query - Search text for medications (min 2 characters)
 * @param providerId - Provider ID for favorites prioritization
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with DrugSearchResult array
 *
 * @example
 * ```typescript
 * const { data, isLoading } = useSearchDrugs('paracet', 'doc_123')
 * console.log(data?.[0]?.medicationName, data?.[0]?.isFavorite)
 * ```
 */
export function useSearchDrugs(
  query: string | undefined | null,
  providerId: string | undefined | null,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<DrugSearchResult[]>> {
  const shouldFetch =
    query && query.length >= MIN_DRUG_QUERY_LENGTH && providerId;
  const key = shouldFetch ? buildDrugSearchUrl(query, providerId) : null;

  return useSWR<DrugSearchResult[]>(key, fetcher<DrugSearchResult[]>, {
    revalidateOnFocus: false,
    dedupingInterval: DRUG_SEARCH_DEDUP_INTERVAL_MS,
    ...config,
  });
}

/**
 * Checks drug-drug interactions via POST mutation
 *
 * Sends medication IDs to the interaction check endpoint and returns
 * interaction details with severity levels.
 *
 * @returns SWR mutation hook for interaction checking
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useCheckInteractions()
 * const result = await trigger({
 *   medicationIds: ['med_1', 'med_2'],
 *   currentMedicationIds: ['med_3'],
 * })
 * console.log(result.hasInteractions, result.interactions)
 * ```
 */
export function useCheckInteractions(): ReturnType<
  typeof useSWRMutation<
    InteractionCheckResult,
    Error,
    string,
    CheckInteractionsArgs
  >
> {
  return useSWRMutation(
    INTERACTIONS_ENDPOINT,
    (url: string, { arg }: { arg: CheckInteractionsArgs }) =>
      mutationFetcher<InteractionCheckResult, CheckInteractionsArgs>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Generates an e-prescription document via POST mutation
 *
 * Sends prescription IDs to the e-prescription endpoint and returns
 * a structured document with patient details, provider details,
 * medications, and drug schedule warnings.
 *
 * @returns SWR mutation hook for e-prescription generation
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useGenerateEPrescription()
 * const doc = await trigger({ prescriptionIds: ['rx_001', 'rx_002'] })
 * console.log(doc.patient.name, doc.medications.length)
 * ```
 */
export function useGenerateEPrescription(): ReturnType<
  typeof useSWRMutation<EPrescription, Error, string, GenerateEPrescriptionArgs>
> {
  return useSWRMutation(
    E_PRESCRIPTION_ENDPOINT,
    (url: string, { arg }: { arg: GenerateEPrescriptionArgs }) =>
      mutationFetcher<EPrescription, GenerateEPrescriptionArgs>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Fetches Rx templates for a provider (system + provider-specific)
 *
 * Returns saved prescription template combos that enable one-tap
 * prescription creation for common diagnoses. Uses conditional
 * fetching — returns null data when providerId is falsy.
 *
 * @param providerId - Provider ID for provider-specific templates
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with RxTemplate array
 *
 * @example
 * ```typescript
 * const { data, isLoading } = useRxTemplates('doc_123')
 * console.log(data?.[0]?.name, data?.[0]?.content.medications)
 * ```
 */
export function useRxTemplates(
  providerId: string | undefined | null,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<RxTemplate[]>> {
  const key = providerId ? buildRxTemplatesUrl(providerId) : null;

  return useSWR<RxTemplate[]>(key, fetcher<RxTemplate[]>, {
    revalidateOnFocus: false,
    ...config,
  });
}
