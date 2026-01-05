/**
 * Dashboard Layout
 * Main layout with sidebar, role-based navigation, and content area
 */

'use client'

import { ReactNode, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

import { DashboardProvider } from './dashboard-context'
import { Sidebar, MobileSidebar } from './sidebar'
import { Header } from './header'
import { SocketProvider } from '../providers/socket-provider'

interface DashboardLayoutProps {
    children: ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
    const router = useRouter()
    const [user, setUser] = useState<any>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        fetch('/api/auth/user')
            .then(res => res.json())
            .then(data => {
                if (data.user) {
                    setUser(data.user)
                }
                setIsLoading(false)
            })
            .catch(() => setIsLoading(false))
    }, [])

    const handleLogout = async () => {
        const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'

        try {
            await fetch(`${authGatewayUrl}/api/auth/logout`, {
                method: 'POST',
                credentials: 'include',
            })
        } catch (error) {
            console.error('Logout error:', error)
        }

        window.location.href = `${authGatewayUrl}/login`
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                    <p className="mt-4 text-muted-foreground">Loading...</p>
                </div>
            </div>
        )
    }

    if (!user) {
        return null // Middleware will redirect
    }

    return (
        <DashboardProvider>
            <SocketProvider>
                <div className="flex flex-col h-screen bg-muted/30">
                    <Header />

                    <div className="flex-1 flex overflow-hidden">
                        {/* Desktop Sidebar */}
                        <Sidebar className="border-r" />

                        <main className="flex-1 overflow-y-auto">
                            {children}
                        </main>
                    </div>
                </div>
            </SocketProvider>
        </DashboardProvider>
    )
}
