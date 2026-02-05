/**
 * Consent Template SWR Hook
 * Location: apps/hospital/lib/hooks/use-consent-template.ts
 * Requirements: 10.1-10.11
 */

"use client";

import useSWR, { mutate } from "swr";
import type {
  ConsentTemplateResponse,
  ConsentTemplateListResponse,
  CreateConsentTemplateRequest,
  UpdateConsentTemplateRequest,
  QueryConsentTemplateParams,
} from "@/services/consent-template";

const API_BASE = "/api/v1/consent-template";

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

const fetcher = async <T>(url: string): Promise<T> => {
  const res = await fetch(url);
  const json: ApiResponse<T> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to fetch");
  }
  return json.data as T;
};

// List consent templates
export function useConsentTemplates(
  params?: Partial<QueryConsentTemplateParams>,
) {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.set(key, String(value));
      }
    });
  }
  const url = `${API_BASE}?${searchParams.toString()}`;

  return useSWR<ConsentTemplateListResponse>(url, fetcher);
}

// Get templates by trigger event (active only)
export function useConsentTemplatesByTrigger(triggerEvent: string | null) {
  return useSWR<ConsentTemplateResponse[]>(
    triggerEvent
      ? `${API_BASE}?triggerEvent=${triggerEvent}&activeOnly=true`
      : null,
    fetcher,
  );
}

// Get single template
export function useConsentTemplate(id: string | null) {
  return useSWR<ConsentTemplateResponse>(
    id ? `${API_BASE}/${id}` : null,
    fetcher,
  );
}

// Mutations
export async function createConsentTemplate(
  data: CreateConsentTemplateRequest,
): Promise<ConsentTemplateResponse> {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json: ApiResponse<ConsentTemplateResponse> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to create");
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
  return json.data as ConsentTemplateResponse;
}

export async function updateConsentTemplate(
  id: string,
  data: UpdateConsentTemplateRequest,
): Promise<ConsentTemplateResponse> {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json: ApiResponse<ConsentTemplateResponse> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to update");
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
  return json.data as ConsentTemplateResponse;
}

export async function deleteConsentTemplate(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/${id}`, { method: "DELETE" });
  const json: ApiResponse<{ deleted: boolean }> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to delete");
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
}
