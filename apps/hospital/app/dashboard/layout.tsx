'use client'

/**
 * Dashboard Layout
 * 
 * Wraps all dashboard pages with navigation and theme components.
 * This is a client component because it uses the DashboardLayout component
 * which manages navigation state.
 * 
 * User ID is fetched from the user-preferences API which returns the userId
 * from the authenticated session. This enables theme persistence to the database.
 */

import { useEffect, useState } from 'react'
import { DashboardLayout } from '@/components/navigation'
import { ThemeProvider } from '@/components/theme/theme-provider'

interface DashboardLayoutProps {
    children: React.ReactNode
}

export default function DashboardRootLayout({ children }: DashboardLayoutProps) {
    const [userId, setUserId] = useState<string | undefined>(undefined)
    const [hospitalName, setHospitalName] = useState('Hospital Portal')

    // Fetch user info from API on mount to get userId for theme persistence
    useEffect(() => {
        async function fetchUserInfo() {
            try {
                const response = await fetch('/api/v1/user-preferences')
                if (response.ok) {
                    const data = await response.json()
                    if (data.success && data.data?.userId) {
                        setUserId(data.data.userId)
                    }
                }
            } catch (error) {
                // Silently fail - theme will still work with localStorage
                console.error('Failed to fetch user preferences:', error)
            }
        }
        fetchUserInfo()
    }, [])

    return (
        <ThemeProvider userId={userId}>
            <DashboardLayout
                hospitalName={hospitalName}
                user={{
                    name: 'User',
                    initials: 'U',
                }}
            >
                {children}
            </DashboardLayout>
        </ThemeProvider>
    )
}
