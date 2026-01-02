
"use client"

import { useSession, signOut } from "next-auth/react"
import Link from "next/link"
import {
    Button,
    Avatar,
    AvatarFallback,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@healthai/ui"
import { LogOut, Shield, Menu } from "lucide-react"
import { useDashboard } from "./dashboard-context"
import { MobileSidebar } from "./sidebar"

function getInitials(name: string): string {
    const parts = name.split(' ')
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    }
    return name.substring(0, 2).toUpperCase()
}

export function Header() {
    const { data: session, status } = useSession()
    const { tenantName } = useDashboard()

    if (status === "loading") {
        return (
            <header className="bg-white border-b border-border sticky top-0 z-50 h-16 flex items-center px-6">
                <div className="h-6 w-48 bg-muted animate-pulse rounded" />
                <div className="ml-auto h-8 w-8 bg-muted animate-pulse rounded-full" />
            </header>
        )
    }

    if (!session?.user) return null

    return (
        <header className="bg-white border-b border-border sticky top-0 z-50">
            <div className="flex items-center justify-between px-4 py-3 lg:px-6">
                <div className="flex items-center gap-4">
                    {/* Mobile Sidebar Trigger - using existing component which renders a button (lg:hidden) */}
                    <MobileSidebar />

                    {/* Logo / Tenant Name */}
                    <Link href="/dashboard" className="flex items-center gap-2">
                        <div className="bg-primary p-2 rounded-lg">
                            <Shield className="h-5 w-5 text-primary-foreground" />
                        </div>
                        <div className="hidden sm:block">
                            <h1 className="text-lg font-bold text-foreground">
                                {session.user.tenantName || tenantName || "Diagnostic Center"}
                            </h1>
                            <p className="text-xs text-muted-foreground">Zenius HealthAI Platform</p>
                        </div>
                    </Link>
                </div>

                <div className="flex items-center gap-3">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="flex items-center gap-2 pl-0 pr-2">
                                <Avatar className="h-8 w-8 bg-primary">
                                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                                        {getInitials(session.user.firstName || 'User')}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="hidden md:block text-left">
                                    <p className="text-sm font-medium">
                                        {session.user.firstName} {session.user.lastName}
                                    </p>
                                    <p className="text-xs text-muted-foreground capitalize">
                                        {session.user.role}
                                    </p>
                                </div>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>My Account</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => signOut({ callbackUrl: `${window.location.origin}/login` })}>
                                <LogOut className="mr-2 h-4 w-4" />
                                <span>Log out</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </header>
    )
}
