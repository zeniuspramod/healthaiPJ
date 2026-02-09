/**
 * Permission SWR Hooks
 * Location: apps/hospital/lib/hooks/use-permissions.ts
 * Requirements: 13.1, 13.2, 13.3, 13.4
 *
 * PURPOSE: React hooks for checking user permissions in UI components
 * Provides type-safe permission checking with SWR caching
 *
 * PRINCIPLES:
 * - Type Safety: Strongly typed permission and module access
 * - Caching: SWR with revalidateOnFocus: false
 * - Safe Defaults: Returns false while loading
 * - Reusability: Composable hooks for different use cases
 */

import useSWR, { type SWRConfiguration } from "swr";

// ============================================================================
// TYPES
// ============================================================================

/**
 * API response wrapper
 */
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

/**
 * Module access information
 */
export interface ModuleAccess {
  [moduleName: string]: {
    canAccess: boolean;
    permissions: string[];
  };
}

/**
 * Permissions API response
 */
interface PermissionsResponse {
  permissions: string[];
  modules: ModuleAccess;
}

// ============================================================================
// FETCHER
// ============================================================================

/**
 * Generic fetcher for SWR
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

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Hook for fetching current user's permissions and module access
 *
 * @param config - SWR configuration
 * @returns { permissions, modules, isLoading, error, mutate }
 *
 * @example
 * const { permissions, modules, isLoading } = usePermissions()
 * if (isLoading) return <Skeleton />
 * if (permissions.includes('patient:create')) { ... }
 */
export function usePermissions(config?: SWRConfiguration) {
  const { data, error, isLoading, mutate } = useSWR<PermissionsResponse>(
    "/api/v1/auth/permissions",
    fetcher<PermissionsResponse>,
    {
      revalidateOnFocus: false,
      ...config,
    },
  );

  return {
    permissions: data?.permissions ?? [],
    modules: data?.modules ?? {},
    isLoading,
    error,
    mutate,
  };
}

/**
 * Hook for checking if user has a specific permission
 * Returns false while loading (safe default)
 *
 * @param permission - Permission string (e.g., 'patient:create')
 * @returns boolean - true if user has permission, false otherwise or while loading
 *
 * @example
 * const canCreatePatient = useHasPermission('patient:create')
 * if (canCreatePatient) { ... }
 */
export function useHasPermission(permission: string): boolean {
  const { permissions, isLoading } = usePermissions();

  // Safe default: return false while loading
  if (isLoading) return false;

  return permissions.includes(permission);
}

/**
 * Hook for checking if user can access a specific module
 * Returns false while loading (safe default)
 *
 * @param module - Module name (e.g., 'patients', 'billing', 'staff')
 * @returns boolean - true if user can access module, false otherwise or while loading
 *
 * @example
 * const canAccessBilling = useCanAccessModule('billing')
 * if (canAccessBilling) { ... }
 */
export function useCanAccessModule(module: string): boolean {
  const { modules, isLoading } = usePermissions();

  // Safe default: return false while loading
  if (isLoading) return false;

  return modules[module]?.canAccess ?? false;
}
