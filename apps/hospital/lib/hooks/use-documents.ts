/**
 * Document SWR Hooks
 * Location: apps/hospital/lib/hooks/use-documents.ts
 *
 * Custom hooks for patient document data fetching and mutations with SWR.
 * Provides type-safe list, upload, and verify operations.
 *
 * @module useDocuments
 */

import useSWR, { type SWRConfiguration } from "swr";
import useSWRMutation from "swr/mutation";
import type {
  DocumentResponse,
  DocumentListResponse,
} from "@/services/documents/document.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base API path for patient documents */
const DOCUMENTS_API_BASE = "/api/v1/patients";

// =============================================================================
// FETCHER
// =============================================================================

/**
 * Generic GET fetcher that unwraps the API response envelope
 *
 * @param url - API endpoint URL
 * @returns Unwrapped data from the response
 * @throws {Error} On non-OK response
 */
async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error?.message || "Request failed");
  }
  const result = await res.json();
  return (result.data ?? result) as T;
}

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Fetches all documents for a patient with optional category filter
 *
 * @param patientId - Patient ID (pass undefined to skip)
 * @param category - Optional category filter
 * @param config - Optional SWR configuration
 * @returns SWR response with DocumentListResponse data
 *
 * @example
 * ```typescript
 * const { data } = usePatientDocuments('patient_123', 'identity')
 * ```
 */
export function usePatientDocuments(
  patientId: string | undefined,
  category?: string,
  config?: SWRConfiguration,
): ReturnType<typeof useSWR<DocumentListResponse>> {
  const qs = category ? `?category=${encodeURIComponent(category)}` : "";
  return useSWR(
    patientId ? `${DOCUMENTS_API_BASE}/${patientId}/documents${qs}` : null,
    fetcher<DocumentListResponse>,
    { revalidateOnFocus: false, ...config },
  );
}

/**
 * Uploads a document for a patient via multipart form data
 *
 * @param patientId - Patient ID to upload document for
 * @returns SWR mutation trigger and state
 *
 * @example
 * ```typescript
 * const { trigger, isMutating } = useUploadDocument('patient_123')
 * await trigger({ file, documentType: 'aadhaar', documentName: 'Aadhaar Card' })
 * ```
 */
export function useUploadDocument(
  patientId: string,
): ReturnType<
  typeof useSWRMutation<DocumentResponse, Error, string, UploadDocumentArgs>
> {
  return useSWRMutation(
    `${DOCUMENTS_API_BASE}/${patientId}/documents`,
    uploadFetcher,
  );
}

// =============================================================================
// TYPES
// =============================================================================

/** Arguments for the document upload mutation */
export interface UploadDocumentArgs {
  file: File;
  documentType: string;
  documentName: string;
  category?: string;
}

// =============================================================================
// MUTATION FETCHER
// =============================================================================

/**
 * Multipart form data upload fetcher for document mutations
 *
 * @param url - API endpoint URL
 * @param options - Upload arguments (file + metadata)
 * @returns Created document response
 * @throws {Error} On non-OK response
 */
async function uploadFetcher(
  url: string,
  { arg }: { arg: UploadDocumentArgs },
): Promise<DocumentResponse> {
  const formData = new FormData();
  formData.append("file", arg.file);
  formData.append("documentType", arg.documentType);
  formData.append("documentName", arg.documentName);
  if (arg.category) formData.append("category", arg.category);

  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error?.message || "Upload failed");
  }

  const result = await res.json();
  return (result.data ?? result) as DocumentResponse;
}
