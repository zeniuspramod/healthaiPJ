/**
 * Hospital Config SWR Hook
 * Location: apps/hospital/lib/hooks/use-hospital-config.ts
 * Requirements: 8.1-8.11, 11.6
 *
 * SWR hooks for hospital configuration data fetching.
 */

import useSWR from "swr";
import type { HospitalConfigResponse } from "@/services/hospital-config";

// =============================================================================
// FETCHER
// =============================================================================

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error?.message || "Failed to fetch");
  }
  const data = await res.json();
  return data.data;
};

// =============================================================================
// HOOKS
// =============================================================================

/**
 * Fetch hospital configuration
 */
export function useHospitalConfig() {
  const { data, error, isLoading, mutate } = useSWR<HospitalConfigResponse>(
    "/api/v1/hospital-config",
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000, // Cache for 1 minute
    },
  );

  return {
    config: data,
    isLoading,
    isError: !!error,
    error,
    mutate,
  };
}

/**
 * Update hospital configuration
 */
export async function updateHospitalConfig(
  data: Partial<HospitalConfigResponse>,
): Promise<HospitalConfigResponse> {
  const res = await fetch("/api/v1/hospital-config", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error?.message || "Failed to update configuration");
  }

  const result = await res.json();
  return result.data;
}
