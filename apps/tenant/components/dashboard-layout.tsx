"use client"

import type React from "react"
import type { LucideIcon } from "lucide-react"
import {
  FlaskConical,
  ClipboardList,
  Link2,
  UserCog,
  Clock,
  Cpu,
  Shield,
  Brain,
  ClipboardCheck,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeft,
  IndianRupeeIcon,
} from "lucide-react"

import { useAuth } from "@/lib/auth-context"
import { useTenantConfig } from "@/lib/hooks/use-tenant-config"
import { Button } from "@healthai/ui"
import { Avatar, AvatarFallback } from "@healthai/ui"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@healthai/ui"
import {
  Activity,
  Calendar,
  Users,
  FileText,
  Video,
  MessageSquare,
  BarChart3,
  Bot,
  Settings,
  LogOut,
  Menu,
  X,
  Phone,
  Building2,
  Stethoscope,
  Pill,
  Scissors,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { getInitials } from "@/lib/utils/format-utils"
import { useState, useEffect } from "react"

interface DashboardLayoutProps {
  children: React.ReactNode
}

interface NavItem {
  name: string
  href: string
  icon: LucideIcon
  roles: string[]
  license?: string
}

interface NavSection {
  name: string
  icon: LucideIcon
  items: NavItem[]
}

type NavigationItem = NavItem | NavSection

function isNavSection(item: NavigationItem): item is NavSection {
  return "items" in item
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, logout, hasRole } = useAuth()
  const { config } = useTenantConfig()
  const pathname = usePathname()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    "Patient Care": false,
    "Clinical Operations": false,
    "Diagnostics & Pharmacy": false,
    "Telehealth & Communication": false,
    "AI & Analytics": false,
    "Medical Devices": false,
    "Billing & Finance": false,
    Administration: false,
  })

  const navigationItems: NavigationItem[] = [
    // Single Dashboard link
    {
      name: "Dashboard",
      href: "/dashboard",
      icon: BarChart3,
      roles: ["admin", "doctor", "nurse", "surgeon", "receptionist"],
    },
    {
      name: "Patient Care",
      icon: Users,
      items: [
        {
          name: "Patients",
          href: "/dashboard/patients",
          icon: Users,
          roles: ["admin", "doctor", "nurse", "receptionist"],
        },
        {
          name: "Appointments",
          href: "/dashboard/appointments",
          icon: Calendar,
          roles: ["admin", "doctor", "nurse", "receptionist"],
          license: "module_patient_care",
        },
        {
          name: "Triage",
          href: "/dashboard/triage",
          icon: AlertTriangle,
          roles: ["admin", "doctor", "nurse"],
          license: "module_patient_care",
        },
        // { name: "Referrals", href: "/dashboard/referrals", icon: UserPlus, roles: ["admin", "doctor", "nurse"], license: 'module_patient_care' },
      ],
    },
    {
      name: "Clinical Operations",
      icon: Activity,
      items: [
        { name: "Inpatient", href: "/dashboard/inpatient", icon: Building2, roles: ["admin", "doctor", "nurse"] },
        {
          name: "Outpatient",
          href: "/dashboard/outpatient",
          icon: Stethoscope,
          roles: ["admin", "doctor", "nurse", "receptionist"],
        },
        { name: "Medical Records", href: "/dashboard/records", icon: FileText, roles: ["admin", "doctor", "nurse"] },
        {
          name: "Treatment Plans",
          href: "/dashboard/treatment-plans",
          icon: ClipboardList,
          roles: ["admin", "doctor", "nurse"], //,
          //  license: 'module_clinical_operations'
        },
        {
          name: "Surgery",
          href: "/dashboard/surgery",
          icon: Scissors,
          roles: ["admin", "doctor", "nurse"],
          // license: 'module_clinical_operations'
        },
      ],
    },
    {
      name: "Diagnostics & Pharmacy",
      icon: FlaskConical,
      items: [
        { name: "Laboratory", href: "/dashboard/laboratory", icon: FlaskConical, roles: ["admin", "nurse"] },
        { name: "Pharmacy", href: "/dashboard/pharmacy", icon: Pill, roles: ["admin", "nurse"] },
      ],
    },
    {
      name: "Telehealth & Communication",
      icon: Video,
      items: [
        { name: "Telehealth", href: "/dashboard/telehealth", icon: Video, roles: ["admin", "doctor"] },
        {
          name: "Communications",
          href: "/dashboard/communications",
          icon: MessageSquare,
          roles: ["admin", "receptionist"],
          license: "module_communication",
        },
        { name: "Voice Agent", href: "/dashboard/voice-agent", icon: Phone, roles: ["admin", "receptionist"] },
      ],
    },
    {
      name: "AI & Analytics",
      icon: Brain,
      items: [
        { name: "AI Assistant", href: "/dashboard/ai-assistant", icon: Bot, roles: ["admin", "nurse"] },
        { name: "Clinical AI", href: "/dashboard/clinical-ai", icon: Brain, roles: ["admin", "nurse"] },
        { name: "Analytics", href: "/dashboard/analytics", icon: Activity, roles: ["admin"] },
        { name: "Surveys", href: "/dashboard/surveys", icon: ClipboardCheck, roles: ["admin", "nurse"] },
      ],
    },
    {
      name: "Medical Devices",
      icon: Cpu,
      items: [
        { name: "Devices", href: "/dashboard/devices", icon: Cpu, roles: ["admin", "nurse"] },
        { name: "Specialists", href: "/dashboard/specialists", icon: UserCog, roles: ["admin", "nurse"] },
      ],
    },
    {
      name: "Billing & Finance",
      icon: IndianRupeeIcon,
      items: [{ name: "Billing", href: "/dashboard/billing", icon: IndianRupeeIcon, roles: ["receptionist"] }],
    },
    {
      name: "Administration",
      icon: Shield,
      items: [
        { name: "Staff", href: "/dashboard/staff", icon: Users, roles: ["admin", "super_admin"] },
        { name: "Doctor Schedules", href: "/dashboard/doctor-schedules", icon: Calendar, roles: ["admin"] },
        { name: "Shifts", href: "/dashboard/shifts", icon: Clock, roles: ["admin", "super_admin"] },
        { name: "Administration", href: "/dashboard/administration", icon: Shield, roles: ["admin", "super_admin"] },
        { name: "Integrations", href: "/dashboard/integrations", icon: Link2, roles: ["admin", "super_admin"] },
      ],
    },
  ]

  const modules = config?.modules

  const filteredNavigation = navigationItems
    .map((item) => {
      if (isNavSection(item)) {
        // Filter section items
        const filteredItems = item.items.filter((subItem) => {
          if (!hasRole(subItem.roles as any)) return false
          if (subItem.license && !modules?.includes(subItem.license)) return false
          return true
        })
        return filteredItems.length > 0 ? { ...item, items: filteredItems } : null
      } else {
        // Filter single item
        if (!hasRole(item.roles as any)) return null
        if (item.license && !modules?.includes(item.license)) return null
        return item
      }
    })
    .filter((item): item is NavigationItem => item !== null)

  const toggleSection = (sectionName: string) => {
    setExpandedSections((prev) => {
      const isCurrentlyExpanded = prev[sectionName]
      // Close all sections first
      const allClosed = Object.keys(prev).reduce(
        (acc, key) => {
          acc[key] = false
          return acc
        },
        {} as Record<string, boolean>
      )
      // Then open only the clicked section (unless it was already open)
      return {
        ...allClosed,
        [sectionName]: !isCurrentlyExpanded,
      }
    })
  }

  // Auto-expand section containing current page
  useEffect(() => {
    // Find which section contains the current pathname
    const activeSection = filteredNavigation.find((item) => {
      if (isNavSection(item)) {
        return item.items.some((subItem) => pathname === subItem.href || pathname?.startsWith(subItem.href + "/"))
      }
      return false
    })

    if (activeSection && isNavSection(activeSection)) {
      setExpandedSections((prev) => {
        // Only update if the active section is not already expanded
        if (prev[activeSection.name]) {
          return prev
        }
        // Close all sections first
        const allClosed = Object.keys(prev).reduce(
          (acc, key) => {
            acc[key] = false
            return acc
          },
          {} as Record<string, boolean>
        )
        // Open only the section containing current page
        return {
          ...allClosed,
          [activeSection.name]: true,
        }
      })
    }
  }, [pathname]) // Remove filteredNavigation from dependencies

  if (!user) return null

  return (
    <div className="flex flex-col h-screen bg-muted/30">
      {/* Header */}
      <header className="bg-white border-b border-border sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 py-3 lg:px-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>

            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="bg-primary p-2 rounded-lg">
                <Activity className="h-5 w-5 text-primary-foreground" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold text-foreground">{user?.tenantName || "Healthcare Portal"}</h1>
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
                      {getInitials(
                        user.firstName || user.name.split(" ")[0] || "",
                        user.lastName || user.name.split(" ")[1] || ""
                      )}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden md:block text-left">
                    <p className="text-sm font-medium">
                      {user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.name}
                    </p>
                    <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar - Desktop */}
        <aside
          className={cn(
            "hidden lg:block bg-card border-r h-full overflow-y-auto transition-all duration-300",
            isSidebarCollapsed ? "w-16" : "w-64"
          )}
        >
          <div className="space-y-4 py-4 h-full flex flex-col">
            <div className="px-3 py-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                className="w-full"
              >
                {isSidebarCollapsed ? <PanelLeft className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
              </Button>
            </div>

            <div className="px-3 py-2 flex-1 overflow-y-auto">
              <div className="space-y-1">
                {filteredNavigation.map((item) => {
                  if (isNavSection(item)) {
                    // Render section with collapsible items
                    return (
                      <div key={item.name}>
                        {/* Section Header */}
                        {!isSidebarCollapsed && (
                          <Button
                            variant="ghost"
                            className="w-full justify-start"
                            onClick={() => toggleSection(item.name)}
                          >
                            <item.icon className="mr-2 h-4 w-4" />
                            <span className="flex-1 text-left">{item.name}</span>
                            {expandedSections[item.name] ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </Button>
                        )}

                        {/* Section Items */}
                        {(isSidebarCollapsed || expandedSections[item.name]) && (
                          <div className={cn("space-y-1 mt-1", !isSidebarCollapsed && "ml-4")}>
                            {item.items.map((subItem) => {
                              const isActive = pathname === subItem.href || pathname?.startsWith(subItem.href + "/")
                              return (
                                <Button
                                  key={subItem.name}
                                  variant={isActive ? "secondary" : "ghost"}
                                  className={cn(
                                    "w-full justify-start text-sm",
                                    isSidebarCollapsed && "justify-center px-2 ml-0"
                                  )}
                                  asChild
                                >
                                  <Link href={subItem.href} title={isSidebarCollapsed ? subItem.name : undefined}>
                                    <subItem.icon className="h-4 w-4 mr-2 flex-shrink-0" />
                                    {!isSidebarCollapsed && <span>{subItem.name}</span>}
                                  </Link>
                                </Button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  } else {
                    // Render single navigation item
                    const isActive = pathname === item.href || pathname?.startsWith(item.href + "/")
                    return (
                      <Button
                        key={item.name}
                        variant={isActive ? "secondary" : "ghost"}
                        className={cn("w-full justify-start", isSidebarCollapsed && "justify-center px-2")}
                        asChild
                      >
                        <Link href={item.href} title={isSidebarCollapsed ? item.name : undefined}>
                          <item.icon className="h-4 w-4 mr-2 flex-shrink-0" />
                          {!isSidebarCollapsed && <span>{item.name}</span>}
                        </Link>
                      </Button>
                    )
                  }
                })}
              </div>
            </div>

            <div className="mt-auto px-3 py-2 border-t text-xs text-muted-foreground text-center">
              &copy; 2025 HealthAI
            </div>
          </div>
        </aside>

        {/* Mobile Sidebar */}
        {isMobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setIsMobileMenuOpen(false)}>
            <aside className="w-[85vw] max-w-xs bg-card h-full overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="space-y-4 py-4 h-full flex flex-col">
                <div className="px-3 py-2">
                  <h2 className="mb-2 px-4 text-lg font-semibold tracking-tight">Navigation</h2>
                </div>
                <div className="px-3 py-2 flex-1 overflow-y-auto">
                  <div className="space-y-1">
                    {filteredNavigation.map((item) => {
                      if (isNavSection(item)) {
                        // Render section with collapsible items
                        return (
                          <div key={item.name}>
                            {/* Section Header */}
                            <Button
                              variant="ghost"
                              className="w-full justify-start"
                              onClick={() => toggleSection(item.name)}
                            >
                              <item.icon className="mr-2 h-4 w-4" />
                              <span className="flex-1 text-left">{item.name}</span>
                              {expandedSections[item.name] ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </Button>

                            {/* Section Items */}
                            {expandedSections[item.name] && (
                              <div className="space-y-1 mt-1 ml-4">
                                {item.items.map((subItem) => {
                                  const isActive = pathname === subItem.href || pathname?.startsWith(subItem.href + "/")
                                  return (
                                    <Button
                                      key={subItem.name}
                                      variant={isActive ? "secondary" : "ghost"}
                                      className="w-full justify-start text-sm"
                                      asChild
                                      onClick={() => setIsMobileMenuOpen(false)}
                                    >
                                      <Link href={subItem.href}>
                                        <subItem.icon className="h-4 w-4 mr-2" />
                                        {subItem.name}
                                      </Link>
                                    </Button>
                                  )
                                })}
                              </div>
                            )}
                          </div>
                        )
                      } else {
                        // Render single navigation item
                        const isActive = pathname === item.href || pathname?.startsWith(item.href + "/")
                        return (
                          <Button
                            key={item.name}
                            variant={isActive ? "secondary" : "ghost"}
                            className="w-full justify-start"
                            asChild
                            onClick={() => setIsMobileMenuOpen(false)}
                          >
                            <Link href={item.href}>
                              <item.icon className="h-4 w-4 mr-2" />
                              {item.name}
                            </Link>
                          </Button>
                        )
                      }
                    })}
                  </div>
                </div>
                <div className="mt-auto px-3 py-2 border-t">
                  <Button variant="ghost" className="w-full justify-start" onClick={logout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </Button>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}
