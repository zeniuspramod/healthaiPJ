/**
 * useOnline Hook
 * 
 * Detects network connectivity status and provides reactive state.
 * 
 * @returns {Object} Network status
 * @returns {boolean} isOnline - True when online
 * @returns {boolean} isOffline - True when offline
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { isOnline, isOffline } = useOnline()
 *   
 *   return (
 *     <div>
 *       {isOffline && <OfflineBanner />}
 *       <button disabled={isOffline}>Submit</button>
 *     </div>
 *   )
 * }
 * ```
 */

'use client'

import { useState, useEffect } from 'react'

interface UseOnlineReturn {
    isOnline: boolean
    isOffline: boolean
}

export function useOnline(): UseOnlineReturn {
    // Initialize with current online status (default to true if undefined)
    const [isOnline, setIsOnline] = useState<boolean>(() => {
        if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
            return navigator.onLine
        }
        return true // Optimistic default
    })

    useEffect(() => {
        // Update state when going online
        const handleOnline = () => {
            setIsOnline(true)
        }

        // Update state when going offline
        const handleOffline = () => {
            setIsOnline(false)
        }

        // Register event listeners
        window.addEventListener('online', handleOnline)
        window.addEventListener('offline', handleOffline)

        // Cleanup on unmount
        return () => {
            window.removeEventListener('online', handleOnline)
            window.removeEventListener('offline', handleOffline)
        }
    }, [])

    return {
        isOnline,
        isOffline: !isOnline,
    }
}
