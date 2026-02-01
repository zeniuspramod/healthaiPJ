/**
 * useConditionalFetch Hook
 *
 * Generic hook for conditional data fetching with caching
 *
 * Features:
 * - Fetches only when condition is true
 * - Caches data to avoid refetching
 * - Type-safe with generics
 * - Handles loading and error states
 * - Supports custom fetcher functions
 *
 * Usage:
 * ```tsx
 * const { data, isLoading, error } = useConditionalFetch<MyDataType>(
 *   '/api/endpoint',
 *   shouldFetch
 * )
 * ```
 */

import { useState, useEffect, useRef } from "react";

interface UseConditionalFetchOptions {
  /**
   * Whether to cache the data after first fetch
   * @default true
   */
  cache?: boolean;

  /**
   * Custom fetcher function
   * @default fetch with JSON parsing
   */
  fetcher?: (url: string) => Promise<any>;

  /**
   * Whether to refetch when condition becomes true again
   * @default false (uses cache)
   */
  refetchOnConditionChange?: boolean;
}

interface UseConditionalFetchReturn<T> {
  /** The fetched data */
  data: T | null;

  /** Loading state */
  isLoading: boolean;

  /** Error state */
  error: Error | null;

  /** Manually trigger a refetch */
  refetch: () => Promise<void>;

  /** Clear cached data */
  clearCache: () => void;
}

/**
 * Hook for conditional data fetching
 *
 * @param url - API endpoint URL
 * @param condition - Whether to fetch data
 * @param options - Configuration options
 * @returns Data, loading state, error state, refetch function, and clearCache function
 *
 * @example
 * ```tsx
 * function MyComponent({ open, itemId }: { open: boolean, itemId: string }) {
 *   const { data, isLoading, error } = useConditionalFetch<Item>(
 *     `/api/items/${itemId}`,
 *     open && !!itemId
 *   )
 *
 *   if (!open) return null
 *   if (isLoading) return <Loader />
 *   if (error) return <Error message={error.message} />
 *
 *   return <div>{data?.name}</div>
 * }
 * ```
 */
export function useConditionalFetch<T = any>(
  url: string,
  condition: boolean,
  options: UseConditionalFetchOptions = {},
): UseConditionalFetchReturn<T> {
  const { cache = true, fetcher, refetchOnConditionChange = false } = options;

  // State
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Track if we've already fetched (for caching)
  const hasFetchedRef = useRef(false);
  const previousConditionRef = useRef(condition);

  // Default fetcher
  const defaultFetcher = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return response.json();
  };

  const fetcherFn = fetcher || defaultFetcher;

  /**
   * Fetch data from API
   */
  const fetchData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await fetcherFn(url);
      setData(result);
      hasFetchedRef.current = true;
    } catch (err) {
      const error =
        err instanceof Error ? err : new Error("Failed to fetch data");
      setError(error);
      console.error("useConditionalFetch error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Clear cached data
   */
  const clearCache = () => {
    setData(null);
    setError(null);
    hasFetchedRef.current = false;
  };

  /**
   * Effect: Fetch data when condition is true
   */
  useEffect(() => {
    // Only fetch if condition is true
    if (!condition) {
      previousConditionRef.current = condition;
      return;
    }

    // Check if we should refetch
    const shouldRefetch =
      !cache || // Cache disabled
      !hasFetchedRef.current || // Never fetched
      !data || // No data
      (refetchOnConditionChange && !previousConditionRef.current); // Condition changed from false to true

    if (shouldRefetch) {
      fetchData();
    }

    previousConditionRef.current = condition;
    // Note: fetchData is intentionally not in deps to avoid infinite loops
    // The function is stable and doesn't need to trigger re-runs
  }, [condition, url, cache, refetchOnConditionChange, data]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchData,
    clearCache,
  };
}
