import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * Merge class names with Tailwind CSS conflict resolution
 * 
 * Combines clsx for conditional classes with tailwind-merge
 * to properly handle Tailwind CSS class conflicts.
 * 
 * @param inputs - Class values to merge (strings, objects, arrays)
 * @returns Merged class string with conflicts resolved
 * 
 * @example
 * ```typescript
 * cn('px-4 py-2', 'px-6') // => 'py-2 px-6'
 * cn('text-red-500', isActive && 'text-blue-500')
 * cn({ 'bg-primary': isPrimary, 'bg-secondary': !isPrimary })
 * ```
 * 
 * Requirements: 20.1
 */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

/**
 * Default fetcher for SWR data fetching
 * 
 * Fetches JSON data from the given URL and handles errors.
 * Use with SWR hooks for client-side data fetching.
 * 
 * @param url - URL to fetch data from
 * @returns Parsed JSON response
 * @throws Error if response is not ok
 * 
 * @example
 * ```typescript
 * import useSWR from 'swr'
 * import { fetcher } from '@/lib/utils'
 * 
 * const { data, error, isLoading } = useSWR('/api/v1/patients', fetcher)
 * ```
 * 
 * Requirements: 20.1
 */
export async function fetcher<T = unknown>(url: string): Promise<T> {
    const response = await fetch(url)
    
    if (!response.ok) {
        const error = new Error('An error occurred while fetching the data.')
        // Attach extra info to the error object
        ;(error as Error & { info?: unknown; status?: number }).info = await response.json().catch(() => null)
        ;(error as Error & { info?: unknown; status?: number }).status = response.status
        throw error
    }
    
    return response.json()
}

/**
 * Fetcher with POST method for SWR mutations
 * 
 * @param url - URL to post data to
 * @param data - Data to send in request body
 * @returns Parsed JSON response
 * @throws Error if response is not ok
 * 
 * @example
 * ```typescript
 * import useSWRMutation from 'swr/mutation'
 * import { postFetcher } from '@/lib/utils'
 * 
 * const { trigger } = useSWRMutation('/api/v1/patients', postFetcher)
 * await trigger({ firstName: 'John', lastName: 'Doe' })
 * ```
 */
export async function postFetcher<T = unknown, D = unknown>(
    url: string,
    { arg }: { arg: D }
): Promise<T> {
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(arg),
    })
    
    if (!response.ok) {
        const error = new Error('An error occurred while posting the data.')
        ;(error as Error & { info?: unknown; status?: number }).info = await response.json().catch(() => null)
        ;(error as Error & { info?: unknown; status?: number }).status = response.status
        throw error
    }
    
    return response.json()
}
