/**
 * Dashboard Layout
 * Main layout with sidebar, role-based navigation, and content area
 */

'use client'

import { ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

import { Button } from '@healthai/ui'
import { DashboardProvider } from './dashboard-context'
import { Sidebar, MobileSidebar } from './sidebar'
import { Header } from './header'
import { SocketProvider } from '../providers/socket-provider'

interface DashboardLayoutProps {
    children: ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
    const { data: session } = useSession()
    const router = useRouter()
    const role = session?.user?.role

    const handleLogout = async () => {
        await fetch('/api/auth/signout', { method: 'POST' })
        router.push('/login')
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
