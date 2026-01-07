/**
 * Dashboard Context Provider
 * Manages global dashboard state including role, real-time updates, and queue data
 */

'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useQueueUpdates } from '@/lib/socket/use-socket-events'

interface DashboardContextType {
    role: string | null
    tenantId: string | null
    tenantName: string
    user: any | null
    activeQueue: any[]
    refreshQueue: () => void
    isLoading: boolean
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined)

export function DashboardProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<any>(null)
    const [activeQueue, setActiveQueue] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [tenantName, setTenantName] = useState<string>("")

    const role = user?.role || null
    const tenantId = user?.tenantId || null

    // Fetch user info
    useEffect(() => {
        fetch('/api/auth/user')
            .then(res => res.json())
            .then(data => {
                if (data.user) {
                    setUser(data.user)
                    setTenantName(data.user.tenantName || '')
                }
            })
            .catch(error => console.error('Failed to fetch user:', error))
    }, [])

    const refreshData = async () => {
        if (!tenantId) return

        try {
            // Fetch Queue
            const qRes = await fetch('/api/queue/active')
            if (qRes.ok) {
                const data = await qRes.json()
                setActiveQueue(data.queue || [])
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
            // Full queue update or Signal to refetch
            if (data.queue) {
                setActiveQueue(data.queue)
            } else {
                refreshData()
            }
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
                user,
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
