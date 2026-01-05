
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button, Dialog, DialogContent, DialogTrigger } from "@healthai/ui"
import { Menu, LogOut } from "lucide-react"
import { getNavItemsForRole } from "./role-nav-config"
import { useState } from "react"
import { useDashboard } from "./dashboard-context"

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> {
    className?: string
}

export function Sidebar({ className }: SidebarProps) {
    const { user, isLoading } = useDashboard()
    const pathname = usePathname()
    const role = user?.role
    const navItems = getNavItemsForRole(role)

    if (isLoading) {
        return (
            <div className={cn("pb-12 h-screen border-r bg-card hidden lg:block w-64", className)}>
                <div className="space-y-4 py-4 h-full flex flex-col">
                    <div className="px-3 py-2">
                        <div className="h-4 w-24 bg-muted animate-pulse rounded mb-4 mx-4" />
                        <div className="space-y-1">
                            {[1, 2, 3, 4, 5].map((i) => (
                                <div key={i} className="h-9 w-full bg-muted animate-pulse rounded" />
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className={cn("pb-12 h-screen border-r bg-card hidden lg:block w-64 overflow-y-auto", className)}>
            <div className="space-y-4 py-4 h-full flex flex-col">
                <div className="px-3 py-2 flex-1 overflow-y-auto">

                    <div className="space-y-1">
                        {navItems.map((item) => (
                            <Button
                                key={item.href}
                                variant={pathname === item.href || pathname?.startsWith(item.href + '/') ? "secondary" : "ghost"}
                                className="w-full justify-start"
                                asChild
                            >
                                <Link href={item.href}>
                                    <item.icon className="mr-2 h-4 w-4" />
                                    {item.label}
                                </Link>
                            </Button>
                        ))}
                    </div>
                </div>

                <div className="mt-auto px-3 py-2 border-t text-xs text-muted-foreground text-center">
                    &copy; 2025 HealthAI
                </div>
            </div>
        </div>
    )
}

// Mobile Sidebar
export function MobileSidebar() {
    const [open, setOpen] = useState(false)
    const { user } = useDashboard()
    const role = user?.role
    const navItems = getNavItemsForRole(role)
    const pathname = usePathname()

    const handleLogout = async () => {
        const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'

        try {
            await fetch(`${authGatewayUrl}/api/auth/logout`, {
                method: 'POST',
                credentials: 'include'
            })
            window.location.href = `${authGatewayUrl}/login`
        } catch (error) {
            console.error('Logout failed:', error)
            window.location.href = `${authGatewayUrl}/login`
        }
    }

    // Using Dialog as fallback for Sheet
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" className="lg:hidden" size="icon">
                    <Menu className="h-6 w-6" />
                    <span className="sr-only">Toggle Menu</span>
                </Button>
            </DialogTrigger>
            <DialogContent className="p-0 w-[85vw] max-w-xs h-full absolute left-0 top-0 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left duration-200">
                <div className="space-y-4 py-4 h-full flex flex-col bg-background">
                    <div className="px-3 py-2">
                        <h2 className="mb-2 px-4 text-lg font-semibold tracking-tight">
                            Diagnostic Center
                        </h2>
                    </div>
                    <div className="px-3 py-2 flex-1 overflow-y-auto">
                        <div className="space-y-1">
                            {navItems.map((item) => (
                                <Button
                                    key={item.href}
                                    variant={pathname === item.href ? "secondary" : "ghost"}
                                    className="w-full justify-start"
                                    onClick={() => setOpen(false)}
                                    asChild
                                >
                                    <Link href={item.href}>
                                        <item.icon className="mr-2 h-4 w-4" />
                                        {item.label}
                                    </Link>
                                </Button>
                            ))}
                        </div>
                    </div>
                    <div className="mt-auto px-3 py-2 border-t">
                        <Button
                            variant="ghost"
                            className="w-full justify-start"
                            onClick={handleLogout}
                        >
                            <LogOut className="mr-2 h-4 w-4" />
                            Logout
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

