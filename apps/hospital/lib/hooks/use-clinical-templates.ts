/**
 * OPD Clinical Templates & ICD-10 Search SWR Hooks
 * Location: apps/hospital/lib/hooks/use-clinical-templates.ts
 *
 * Custom hooks for fetching clinical templates (complaint, examination,
 * Rx, investigation panels) and searching ICD-10 diagnosis codes with
 * provider favorites prioritization.
 *
 * Separated from use-consultation.ts to respect the 300-line file limit.
 *
 * @module useClinicalTemplates
 */

"use client";

import useSWR, { type SWRConfiguration } from "swr";
import type { Icd10SearchResult } from "@/services/opd/consultation";
import type {
  ComplaintTemplate,
  ExamTemplate,
  RxTemplate,
  InvestigationCategory,
} from "@/services/opd/shared/templates.types";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base URL for ICD-10 search API endpoint */
const ICD10_SEARCH_API_BASE = "/api/v1/opd/icd10/search";

/** Base URL for clinical templates API endpoint */
const TEMPLATES_API_BASE = "/api/v1/opd/templates";

/** Minimum query length before triggering ICD-10 search */
const MIN_ICD10_QUERY_LENGTH = 2;

/** Deduping interval for ICD-10 search requests (ms) */
const ICD10_DEDUP_INTERVAL_MS = 300;

// =============================================================================
// TYPES
// =============================================================================

/** Standard API response envelope */
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

/** Valid clinical template types for the templates endpoint */
export type ClinicalTemplateType =
  | "complaint"
  | "examination"
  | "rx_template"
  | "investigation_panel";

/** Options for the useClinicalTemplates hook */
export interface ClinicalTemplateOptions {
  /** Complaint code to fetch SOAP template for (complaint type only) */
  complaintCode?: string;
  /** Body system to filter examination templates (examination type only) */
  system?: string;
  /** Provider ID for provider-specific templates (rx_template type only) */
  providerId?: string;
}

/** Union type for clinical template responses based on template type */
export type ClinicalTemplateResponse =
  | ComplaintTemplate[]
  | ExamTemplate[]
  | RxTemplate[]
  | InvestigationCategory[];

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

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Builds the ICD-10 search API URL with query parameters
 *
 * @param query - Search text for ICD-10 codes
 * @param providerId - Provider ID for favorites prioritization
 * @returns Full API URL with query string
 */
function buildIcd10SearchUrl(query: string, providerId: string): string {
  const params = new URLSearchParams();
  params.set("query", query);
  params.set("providerId", providerId);
  return `${ICD10_SEARCH_API_BASE}?${params.toString()}`;
}

/**
 * Builds the clinical templates API URL with type and optional filters
 *
 * @param type - Template type to fetch
 * @param options - Optional filter parameters
 * @returns Full API URL with query string
 */
function buildTemplatesUrl(
  type: ClinicalTemplateType,
  options?: ClinicalTemplateOptions,
): string {
  const params = new URLSearchParams();
  params.set("type", type);

  if (options?.complaintCode)
    params.set("complaintCode", options.complaintCode);
  if (options?.system) params.set("system", options.system);
  if (options?.providerId) params.set("providerId", options.providerId);

  return `${TEMPLATES_API_BASE}?${params.toString()}`;
}

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Searches ICD-10 codes with provider favorites prioritized
 *
 * Uses conditional fetching — only triggers when the query meets the
 * minimum length threshold (2 characters). Provider favorites appear
 * at the top of results for one-tap selection. Includes deduping to
 * avoid excessive requests during rapid typing.
 *
 * @param query - Search text for ICD-10 codes (min 2 characters)
 * @param providerId - Provider ID for favorites prioritization
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with Icd10SearchResult array
 *
 * @example
 * ```typescript
 * const { data, isLoading } = useSearchIcd10('diab', 'doc_123')
 * console.log(data?.[0]?.code, data?.[0]?.isFavorite)
 * ```
 */
export function useSearchIcd10(
  query: string | undefined | null,
  providerId: string | undefined | null,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<Icd10SearchResult[]>> {
  const shouldFetch =
    query && query.length >= MIN_ICD10_QUERY_LENGTH && providerId;
  const key = shouldFetch ? buildIcd10SearchUrl(query, providerId) : null;

  return useSWR<Icd10SearchResult[]>(key, fetcher<Icd10SearchResult[]>, {
    revalidateOnFocus: false,
    dedupingInterval: ICD10_DEDUP_INTERVAL_MS,
    ...config,
  });
}

/**
 * Fetches clinical templates by type with optional filters
 *
 * Retrieves complaint templates, examination templates, Rx templates,
 * or investigation panels from the templates API. Uses conditional
 * fetching — returns null data when type is falsy.
 *
 * @param type - Template type to fetch (complaint, examination, rx_template, investigation_panel)
 * @param options - Optional filter parameters (complaintCode, system, providerId)
 * @param config - Optional SWR configuration overrides
 * @returns SWR response with typed template array
 *
 * @example
 * ```typescript
 * // Fetch complaint templates for quick-pick
 * const { data } = useClinicalTemplates('complaint')
 *
 * // Fetch examination templates for a specific body system
 * const { data } = useClinicalTemplates('examination', { system: 'cardiovascular' })
 *
 * // Fetch Rx templates for a provider
 * const { data } = useClinicalTemplates('rx_template', { providerId: 'doc_123' })
 * ```
 */
export function useClinicalTemplates(
  type: ClinicalTemplateType | undefined | null,
  options?: ClinicalTemplateOptions,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<ClinicalTemplateResponse>> {
  const key = type ? buildTemplatesUrl(type, options) : null;

  return useSWR<ClinicalTemplateResponse>(
    key,
    fetcher<ClinicalTemplateResponse>,
    {
      revalidateOnFocus: false,
      ...config,
    },
  );
}
