/**
 * Service Category SWR Hook
 * Location: apps/hospital/lib/hooks/use-service-category.ts
 * Requirements: 9.1-9.3
 */

"use client";

import useSWR, { mutate } from "swr";
import type {
  ServiceCategoryResponse,
  ServiceCategoryListResponse,
  ServiceCategoryTreeNode,
  CreateServiceCategoryRequest,
  UpdateServiceCategoryRequest,
  QueryServiceCategoryParams,
} from "@/services/service-category";

const API_BASE = "/api/v1/service-category";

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

// List service categories
export function useServiceCategories(
  params?: Partial<QueryServiceCategoryParams>,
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

  return useSWR<ServiceCategoryListResponse>(url, fetcher);
}

// Get category tree
export function useServiceCategoryTree() {
  return useSWR<ServiceCategoryTreeNode[]>(`${API_BASE}?tree=true`, fetcher);
}

// Get single category
export function useServiceCategory(id: string | null) {
  return useSWR<ServiceCategoryResponse>(
    id ? `${API_BASE}/${id}` : null,
    fetcher,
  );
}

// Mutations
export async function createServiceCategory(
  data: CreateServiceCategoryRequest,
): Promise<ServiceCategoryResponse> {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json: ApiResponse<ServiceCategoryResponse> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to create");
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
  return json.data as ServiceCategoryResponse;
}

export async function updateServiceCategory(
  id: string,
  data: UpdateServiceCategoryRequest,
): Promise<ServiceCategoryResponse> {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json: ApiResponse<ServiceCategoryResponse> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to update");
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
  return json.data as ServiceCategoryResponse;
}

export async function deleteServiceCategory(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/${id}`, { method: "DELETE" });
  const json: ApiResponse<{ deleted: boolean }> = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || "Failed to delete");
  }
  await mutate((key) => typeof key === "string" && key.startsWith(API_BASE));
}
