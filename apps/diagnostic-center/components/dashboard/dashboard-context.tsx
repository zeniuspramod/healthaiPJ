/**
 * Dashboard Context Provider
 * Manages global dashboard state including role, real-time updates, and queue data
 */

'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { useQueueUpdates } from '@/lib/socket/use-socket-events'

interface DashboardContextType {
    role: string | null
    tenantId: string | null
    tenantName: string
    activeQueue: any[]
    refreshQueue: () => void
    isLoading: boolean
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined)

export function DashboardProvider({ children }: { children: ReactNode }) {
    const { data: session } = useSession()
    const [activeQueue, setActiveQueue] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [tenantName, setTenantName] = useState<string>("")

    const role = session?.user?.role || null
    const tenantId = session?.user?.tenantId || null

    const refreshData = async () => {
        if (!tenantId) return

        try {
            // Fetch Queue
            const qRes = await fetch('/api/queue/active')
            if (qRes.ok) {
                const data = await qRes.json()
                setActiveQueue(data.queue || [])
            }

            // Fetch Config (Tenant Name)
            if (!tenantName) {
                const cRes = await fetch('/api/config')
                if (cRes.ok) {
                    const data = await cRes.json()
                    setTenantName(data.tenantName)
                }
            }
        } catch (error) {
            console.error('Failed to fetch dashboard data:', error)
        } finally {
            setIsLoading(false)
        }
    }

    // Initial data fetch
    useEffect(() => {
        refreshData()
    }, [tenantId])

    // Socket.IO real-time updates (replaces polling!)
    useQueueUpdates(
        (data) => {
            // Full queue update
            setActiveQueue(data.queue)
        },
        (data) => {
            // New item added
            setActiveQueue(prev => [...prev, data.item])
        },
        (data) => {
            // Item updated
            setActiveQueue(prev => prev.map(i => i.id === data.item.id ? data.item : i))
        },
        (data) => {
            // Item removed
            setActiveQueue(prev => prev.filter(i => i.id !== data.itemId))
        }
    )

    return (
        <DashboardContext.Provider
            value={{
                role,
                tenantId,
                tenantName,
                activeQueue,
                refreshQueue: refreshData,
                isLoading
            }}
        >
            {children}
        </DashboardContext.Provider>
    )
}

export function useDashboard() {
    const context = useContext(DashboardContext)
    if (context === undefined) {
        throw new Error('useDashboard must be used within a DashboardProvider')
    }
    return context
}
