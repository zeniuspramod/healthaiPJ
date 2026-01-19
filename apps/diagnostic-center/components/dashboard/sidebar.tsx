
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button, Sheet, SheetContent, SheetTrigger, SheetTitle } from "@healthai/ui"
import { Menu, LogOut, ChevronDown, ChevronRight } from "lucide-react"
import { getNavItemsForRole, NavItem } from "./role-nav-config"
import { useState } from "react"
import { useDashboard } from "./dashboard-context"
import { ServiceURLs } from "@healthai/config"

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> {
    className?: string
}

function NavItemComponent({ item, pathname, expandedGroups, toggleGroup }: {
    item: NavItem
    pathname: string | null
    expandedGroups: Set<string>
    toggleGroup: (href: string) => void
}) {
    const hasChildren = item.children && item.children.length > 0
    const isExpanded = expandedGroups.has(item.href)

    // Check if any child is active
    const isChildActive = hasChildren && item.children?.some(child =>
        pathname === child.href || pathname?.startsWith(child.href + '/')
    )

    if (hasChildren) {
        return (
            <div>
                <Button
                    variant="ghost"
                    className={cn(
                        "w-full justify-start",
                        isChildActive && "bg-secondary"
                    )}
                    onClick={() => toggleGroup(item.href)}
                >
                    <item.icon className="mr-2 h-4 w-4" />
                    <span className="flex-1 text-left">{item.label}</span>
                    {isExpanded ? (
                        <ChevronDown className="h-4 w-4" />
                    ) : (
                        <ChevronRight className="h-4 w-4" />
                    )}
                </Button>

                {isExpanded && (
                    <div className="ml-4 mt-1 space-y-1">
                        {item.children?.map((child) => (
                            <Button
                                key={child.href}
                                variant={pathname === child.href || pathname?.startsWith(child.href + '/') ? "secondary" : "ghost"}
                                className="w-full justify-start text-sm"
                                asChild
                            >
                                <Link href={child.href}>
                                    <child.icon className="mr-2 h-3 w-3" />
                                    {child.label}
                                </Link>
                            </Button>
                        ))}
                    </div>
                )}
            </div>
        )
    }

    return (
        <Button
            variant={pathname === item.href || pathname?.startsWith(item.href + '/') ? "secondary" : "ghost"}
            className="w-full justify-start"
            asChild
        >
            <Link href={item.href}>
                <item.icon className="mr-2 h-4 w-4" />
                {item.label}
            </Link>
        </Button>
    )
}

export function Sidebar({ className }: SidebarProps) {
    const { user, isLoading } = useDashboard()
    const pathname = usePathname()
    const role = user?.role
    const navItems = getNavItemsForRole(role)

    // State to track which groups are expanded
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(['#patient-care', '#operations']))

    const toggleGroup = (href: string) => {
        setExpandedGroups(prev => {
            const next = new Set(prev)
            if (next.has(href)) {
                next.delete(href)
            } else {
                next.add(href)
            }
            return next
        })
    }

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
                            <NavItemComponent
                                key={item.href}
                                item={item}
                                pathname={pathname}
                                expandedGroups={expandedGroups}
                                toggleGroup={toggleGroup}
                            />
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
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(['#patient-care', '#operations']))

    const toggleGroup = (href: string) => {
        setExpandedGroups(prev => {
            const next = new Set(prev)
            if (next.has(href)) {
                next.delete(href)
            } else {
                next.add(href)
            }
            return next
        })
    }

    const handleLogout = async () => {
        const authGatewayUrl = ServiceURLs.authGateway.public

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

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button variant="ghost" className="lg:hidden" size="icon">
                    <Menu className="h-6 w-6" />
                    <span className="sr-only">Toggle Menu</span>
                </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[85vw] max-w-xs p-0">
                <div className="space-y-4 py-4 h-full flex flex-col">
                    <div className="px-3 py-2">
                        <SheetTitle className="mb-2 px-4 text-lg font-semibold tracking-tight">
                            Diagnostic Center
                        </SheetTitle>
                    </div>
                    <div className="px-3 py-2 flex-1 overflow-y-auto">
                        <div className="space-y-1">
                            {navItems.map((item) => (
                                <NavItemComponent
                                    key={item.href}
                                    item={item}
                                    pathname={pathname}
                                    expandedGroups={expandedGroups}
                                    toggleGroup={toggleGroup}
                                />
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
            </SheetContent>
        </Sheet>
    )
}

