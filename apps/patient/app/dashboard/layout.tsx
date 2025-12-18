'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/button'
import {
    Heart,
    LayoutDashboard,
    Calendar,
    MessageSquare,
    Pill,
    FileText,
    User,
    LogOut,
    Menu,
    X
} from 'lucide-react'
import { useState } from 'react'

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const pathname = usePathname()
    const { logout, user } = useAuth()
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

    const navigation = [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Appointments', href: '/dashboard/appointments', icon: Calendar },
        { name: 'Messages', href: '/dashboard/messages', icon: MessageSquare },
        { name: 'Medications', href: '/dashboard/prescriptions', icon: Pill },
        { name: 'Records', href: '/dashboard/medical-records', icon: FileText },
        { name: 'Profile', href: '/dashboard/profile', icon: User },
    ]

    const isActive = (path: string) => pathname === path

    return (
        <div className="min-h-screen bg-background">
            {/* Global Navigation Header */}
            <header className="sticky top-0 z-50 w-full border-b bg-card/80 backdrop-blur supports-[backdrop-filter]:bg-card/60">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex h-16 items-center justify-between">
                        {/* Logo */}
                        <div className="flex items-center gap-2">
                            <Link href="/dashboard" className="flex items-center gap-2">
                                <div className="bg-primary p-2 rounded-lg">
                                    <Heart className="h-5 w-5 text-primary-foreground" />
                                </div>
                                <span className="text-xl font-bold text-foreground hidden sm:inline-block">
                                    HealthAI
                                </span>
                            </Link>
                        </div>

                        {/* Desktop Navigation */}
                        <nav className="hidden md:flex items-center gap-6">
                            {navigation.map((item) => (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    className={`flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary ${isActive(item.href)
                                            ? 'text-primary'
                                            : 'text-muted-foreground'
                                        }`}
                                >
                                    <item.icon className="h-4 w-4" />
                                    {item.name}
                                </Link>
                            ))}
                        </nav>

                        {/* User Actions */}
                        <div className="hidden md:flex items-center gap-4">
                            <span className="text-sm text-muted-foreground">
                                Hi, {user?.firstName}
                            </span>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => logout()}
                                className="text-muted-foreground hover:text-destructive"
                            >
                                <LogOut className="h-4 w-4 mr-2" />
                                Sign Out
                            </Button>
                        </div>

                        {/* Mobile Menu Button */}
                        <button
                            className="md:hidden p-2 text-muted-foreground hover:text-foreground"
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        >
                            {isMobileMenuOpen ? (
                                <X className="h-6 w-6" />
                            ) : (
                                <Menu className="h-6 w-6" />
                            )}
                        </button>
                    </div>
                </div>

                {/* Mobile Navigation Menu */}
                {isMobileMenuOpen && (
                    <div className="md:hidden border-t bg-card">
                        <div className="space-y-1 px-4 py-3">
                            {navigation.map((item) => (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${isActive(item.href)
                                            ? 'bg-primary/10 text-primary'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                        }`}
                                >
                                    <item.icon className="h-4 w-4" />
                                    {item.name}
                                </Link>
                            ))}
                            <div className="border-t my-2 pt-2">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => logout()}
                                    className="w-full justify-start text-muted-foreground hover:text-destructive px-3"
                                >
                                    <LogOut className="h-4 w-4 mr-3" />
                                    Sign Out
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </header>

            {/* Main Content Area */}
            <main className="flex-1">
                {children}
            </main>
        </div>
    )
}
