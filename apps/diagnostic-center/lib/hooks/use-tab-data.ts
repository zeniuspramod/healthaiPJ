/**
 * useTabData Hook
 *
 * Custom hook for tab-aware data fetching with caching
 *
 * Features:
 * - Only fetches when tab is active
 * - Caches data to avoid refetching
 * - Type-safe with generics
 * - Handles loading and error states
 *
 * Usage:
 * ```tsx
 * const { data, isLoading, error } = useTabData<MyDataType>(
 *   '/api/endpoint',
 *   isActive
 * )
 * ```
 */

import { useState, useEffect, useRef } from "react";

interface UseTabDataOptions {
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
}

interface UseTabDataReturn<T> {
  /** The fetched data */
  data: T | null;

  /** Loading state */
  isLoading: boolean;

  /** Error state */
  error: Error | null;

  /** Manually trigger a refetch */
  refetch: () => Promise<void>;
}

/**
 * Hook for fetching data in tab components
 *
 * @param url - API endpoint URL
 * @param isActive - Whether the tab is currently active
 * @param options - Configuration options
 * @returns Data, loading state, error state, and refetch function
 *
 * @example
 * ```tsx
 * function MyTabComponent({ isActive }: { isActive: boolean }) {
 *   const { data, isLoading, error } = useTabData<MyData[]>(
 *     '/api/data',
 *     isActive
 *   )
 *
 *   if (!isActive) return null
 *   if (isLoading) return <Loader />
 *   if (error) return <Error message={error.message} />
 *
 *   return <div>{data?.map(item => ...)}</div>
 * }
 * ```
 */
export function useTabData<T = any>(
  url: string,
  isActive: boolean,
  options: UseTabDataOptions = {},
): UseTabDataReturn<T> {
  const { cache = true, fetcher } = options;

  // State
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Track if we've already fetched (for caching)
  const hasFetchedRef = useRef(false);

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
      console.error("useTabData error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Effect: Fetch data when tab becomes active
   */
  useEffect(() => {
    // Only fetch if:
    // 1. Tab is active
    // 2. Haven't fetched yet (or cache is disabled)
    // 3. No data exists (or cache is disabled)
    if (!isActive) return;
    if (cache && hasFetchedRef.current) return;
    if (cache && data) return;

    fetchData();
    // Note: fetchData is intentionally not in deps to avoid infinite loops
    // The function is stable and doesn't need to trigger re-runs
  }, [isActive, url, cache, data]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchData,
  };
}
