/**
 * Rate List SWR Hook
 * Location: apps/hospital/lib/hooks/use-rate-list.ts
 * Requirements: 9.4-9.11
 */

"use client";

import useSWR, { mutate } from "swr";
import type {
  RateListResponse,
  RateListListResponse,
  RateListItemResponse,
  RateListItemListResponse,
  CreateRateListRequest,
  UpdateRateListRequest,
  CreateRateListItemRequest,
  UpdateRateListItemRequest,
  QueryRateListParams,
  QueryRateListItemParams,
} from "@/services/rate-list";

const API_BASE = "/api/v1/rate-list";
const ITEM_API_BASE = "/api/v1/rate-list-item";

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

// ============================================================================
// RATE LIST HOOKS
// ============================================================================

export function useRateLists(params?: Partial<QueryRateListParams>) {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (value instanceof Date) {
          searchParams.set(key, value.toISOString());
        } else {
          searchParams.set(key, String(value));
        }
      }
    });
  }
  const url = `${API_BASE}?${searchParams.toString()}`;

  return useSWR<RateListListResponse>(url, fetcher);
}

export function useRateList(id: string | null) {
  return useSWR<RateListResponse>(id ? `${API_BASE}/${id}` : null, fetcher);
}

export async function createRateList(
  data: CreateRateListRequest,
): Promise<RateListResponse> {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json: ApiResponse<RateListResponse> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to create");
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
  return json.data as RateListResponse;
}

export async function updateRateList(
  id: string,
  data: UpdateRateListRequest,
): Promise<RateListResponse> {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json: ApiResponse<RateListResponse> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to update");
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
  return json.data as RateListResponse;
}

export async function deleteRateList(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/${id}`, { method: "DELETE" });
  const json: ApiResponse<{ deleted: boolean }> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to delete");
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
}

// ============================================================================
// RATE LIST ITEM HOOKS
// ============================================================================

export function useRateListItems(
  rateListId: string | null,
  params?: Partial<Omit<QueryRateListItemParams, "rateListId">>,
) {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.set(key, String(value));
      }
    });
  }
  const url = rateListId
    ? `${API_BASE}/${rateListId}/items?${searchParams.toString()}`
    : null;

  return useSWR<RateListItemListResponse>(url, fetcher);
}

export function useRateListItem(id: string | null) {
  return useSWR<RateListItemResponse>(
    id ? `${ITEM_API_BASE}/${id}` : null,
    fetcher,
  );
}

export async function createRateListItem(
  rateListId: string,
  data: Omit<CreateRateListItemRequest, "rateListId">,
): Promise<RateListItemResponse> {
  const res = await fetch(`${API_BASE}/${rateListId}/items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json: ApiResponse<RateListItemResponse> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to create");
  }
  await mutate((key) => typeof key === "string" && key.includes("/items"));
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
  return json.data as RateListItemResponse;
}

export async function updateRateListItem(
  id: string,
  data: UpdateRateListItemRequest,
): Promise<RateListItemResponse> {
  const res = await fetch(`${ITEM_API_BASE}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json: ApiResponse<RateListItemResponse> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to update");
  }
  await mutate((key) => typeof key === "string" && key.includes("/items"));
  await mutate(
    (key) => typeof key === "string" && key.startsWith(ITEM_API_BASE),
  );
  return json.data as RateListItemResponse;
}

export async function deleteRateListItem(id: string): Promise<void> {
  const res = await fetch(`${ITEM_API_BASE}/${id}`, { method: "DELETE" });
  const json: ApiResponse<{ deleted: boolean }> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to delete");
  }
  await mutate((key) => typeof key === "string" && key.includes("/items"));
  await mutate(
    (key) => typeof key === "string" && key.startsWith(ITEM_API_BASE),
  );
}
