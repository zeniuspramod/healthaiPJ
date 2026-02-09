/**
 * Hospital Portal - Debounce Hook
 *
 * PURPOSE: Debounce values for search inputs
 * Prevents excessive API calls during typing
 *
 * FILE NAMING: use-debounce.ts
 * LOCATION: apps/hospital/lib/hooks/use-debounce.ts
 */

import { useState, useEffect } from 'react'

/**
 * Debounce a value
 *
 * @param value - Value to debounce
 * @param delay - Delay in milliseconds (default: 300)
 * @returns Debounced value
 *
 * @example
 * ```tsx
 * const [search, setSearch] = useState('')
 * const debouncedSearch = useDebounce(search, 300)
 *
 * // Use debouncedSearch for API calls
 * const { data } = useSWR(`/api/search?q=${debouncedSearch}`)
 * ```
 */
export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(timer)
    }
  }, [value, delay])

  return debouncedValue
}
