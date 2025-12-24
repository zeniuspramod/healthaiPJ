"use client"

import type React from "react"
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
  UserPlus,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react"

import { useAuth } from "@/lib/auth-context"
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
  DollarSign,
  Pill,
  Scissors,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { getInitials } from "@/lib/utils/format-utils"
import { useState } from "react"

interface DashboardLayoutProps {
  children: React.ReactNode
}

interface NavSection {
  name: string
  items: Array<{
    name: string
    href: string
    icon: any
    roles: string[]
    license?: string
  }>
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, logout, hasRole } = useAuth()
  const pathname = usePathname()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    "Patient Care": true,
    "Clinical Operations": true,
    "Diagnostics & Pharmacy": true,
    "Telehealth & Communication": true,
    "AI & Analytics": true,
    "Medical Devices": true,
    "Billing & Finance": true,
    Administration: true,
  })

  const navigationSections: NavSection[] = [
    {
      name: "Patient Care",
      items: [
        { name: "Dashboard", href: "/dashboard", icon: BarChart3, roles: ["admin", "doctor", "nurse", "receptionist"] },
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
        },
        { name: "Triage", href: "/dashboard/triage", icon: AlertTriangle, roles: ["admin", "doctor", "nurse"], license: "MODULE_TRIAGE" },
        { name: "Referrals", href: "/dashboard/referrals", icon: UserPlus, roles: ["admin", "doctor", "nurse"], license: "MODULE_REFERRALS" },
      ],
    },
    {
      name: "Clinical Operations",
      items: [
        { name: "Inpatient", href: "/dashboard/inpatient", icon: Building2, roles: ["admin", "doctor", "nurse"], license: "MODULE_INPATIENT" },
        {
          name: "Outpatient",
          href: "/dashboard/outpatient",
          icon: Stethoscope,
          roles: ["admin", "doctor", "nurse", "receptionist"],
          license: "MODULE_OUTPATIENT"
        },
        { name: "Medical Records", href: "/dashboard/records", icon: FileText, roles: ["admin", "doctor", "nurse"] },
        {
          name: "Treatment Plans",
          href: "/dashboard/treatment-plans",
          icon: ClipboardList,
          roles: ["admin", "doctor", "nurse"],
          license: "MODULE_TREATMENT_PLANS"
        },
        {
          name: "Surgery",
          href: "/dashboard/surgery",
          icon: Scissors,
          roles: ["admin", "doctor", "nurse"],
          license: "MODULE_SURGERY"
        },
      ],
    },
    {
      name: "Diagnostics & Pharmacy",
      items: [
        { name: "Laboratory", href: "/dashboard/laboratory", icon: FlaskConical, roles: ["admin", "doctor", "nurse"], license: "MODULE_LABORATORY" },
        { name: "Pharmacy", href: "/dashboard/pharmacy", icon: Pill, roles: ["admin", "doctor", "nurse"], license: "MODULE_PHARMACY" },
      ],
    },
    {
      name: "Telehealth & Communication",
      items: [
        { name: "Telehealth", href: "/dashboard/telehealth", icon: Video, roles: ["admin", "doctor"], license: "MODULE_TELEHEALTH" },
        {
          name: "Communications",
          href: "/dashboard/communications",
          icon: MessageSquare,
          roles: ["admin", "receptionist"],
          license: "MODULE_COMMUNICATIONS"
        },
        { name: "Voice Agent", href: "/dashboard/voice-agent", icon: Phone, roles: ["admin", "receptionist"], license: "MODULE_VOICE_AGENT" },
      ],
    },
    {
      name: "AI & Analytics",
      items: [
        { name: "AI Assistant", href: "/dashboard/ai-assistant", icon: Bot, roles: ["admin", "doctor", "nurse"], license: "MODULE_AI_ASSISTANT" },
        { name: "Clinical AI", href: "/dashboard/clinical-ai", icon: Brain, roles: ["admin", "doctor", "nurse"], license: "MODULE_CLINICAL_AI" },
        { name: "Analytics", href: "/dashboard/analytics", icon: Activity, roles: ["admin", "doctor"], license: "MODULE_ANALYTICS" },
        { name: "Surveys", href: "/dashboard/surveys", icon: ClipboardCheck, roles: ["admin", "doctor", "nurse"], license: "MODULE_SURVEYS" },
      ],
    },
    {
      name: "Medical Devices",
      items: [
        { name: "Devices", href: "/dashboard/devices", icon: Cpu, roles: ["admin", "doctor", "nurse"], license: "MODULE_DEVICES" },
        { name: "Specialists", href: "/dashboard/specialists", icon: UserCog, roles: ["admin", "doctor", "nurse"], license: "MODULE_SPECIALISTS" },
      ],
    },
    {
      name: "Billing & Finance",
      items: [{ name: "Billing", href: "/dashboard/billing", icon: DollarSign, roles: ["admin", "receptionist"], license: "MODULE_BILLING" }],
    },
    {
      name: "Administration",
      items: [
        { name: "Staff", href: "/dashboard/staff", icon: Users, roles: ["admin", "super_admin"] },
        { name: "Shifts", href: "/dashboard/shifts", icon: Clock, roles: ["admin", "super_admin"] },
        { name: "Administration", href: "/dashboard/administration", icon: Shield, roles: ["admin", "super_admin"] },
        { name: "Integrations", href: "/dashboard/integrations", icon: Link2, roles: ["admin", "super_admin"] },
      ],
    },
  ]

  const filteredSections = navigationSections
    .map((section) => {
      // Clone items to avoid mutating original
      let items = section.items.filter((item) => hasRole(item.roles as any))

      // Apply tenant type filtering
      if (user?.tenantType === 'diagnostic_center') {
        // Diagnostic Center Restrictions
        // Remove Clinical Operations except Medical Records? Actually remove all clinical ops as they are for hospitals/clinics
        // Remove Triage from Patient Care
        // Remove Telehealth
        // Remove Medical Devices

        switch (section.name) {
          case "Patient Care":
            items = items.filter(item => !["Triage"].includes(item.name))
            break
          case "Clinical Operations":
            // Diagnostic centers don't need Inpatient, Surgery, Treatment Plans, etc.
            // Maybe they keep Medical Records, but for now let's hide the whole section to be clean, 
            // unless they specifically have a 'records' license/need.
            items = []
            break
          case "Telehealth & Communication":
            items = items.filter(item => !["Telehealth"].includes(item.name))
            break
          case "Medical Devices":
            items = []
            break
        }
      }

      return {
        ...section,
        items
      }
    })
    .filter((section) => section.items.length > 0)

  const toggleSection = (sectionName: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionName]: !prev[sectionName],
    }))
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-[#F8FAFB]">
      {/* Header */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-50">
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
              <div className="bg-[#FF6B35] p-2 rounded-lg">
                <Activity className="h-5 w-5 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold text-[#1E3A5F]">Zenius HealthAI</h1>
                <p className="text-xs text-muted-foreground">City General Hospital</p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2">
                  <Avatar className="h-8 w-8 bg-[#FF6B35]">
                    <AvatarFallback className="bg-[#FF6B35] text-white text-sm">
                      {getInitials(user.firstName, user.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden md:block text-left">
                    <p className="text-sm font-medium">
                      {user.firstName} {user.lastName}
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

      <div className="flex">
        {/* Sidebar - Desktop */}
        <aside
          className={cn(
            "hidden lg:block bg-white border-r border-[#E2E8F0] min-h-[calc(100vh-57px)] transition-all duration-300",
            isSidebarCollapsed ? "w-16" : "w-64",
          )}
        >
          <div className="p-2 border-b border-[#E2E8F0]">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="w-full"
            >
              {isSidebarCollapsed ? <PanelLeft className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
            </Button>
          </div>

          <nav className="p-2 space-y-2 overflow-y-auto max-h-[calc(100vh-120px)]">
            {filteredSections.map((section) => (
              <div key={section.name}>
                {/* Section Header */}
                {!isSidebarCollapsed && (
                  <button
                    onClick={() => toggleSection(section.name)}
                    className="flex items-center justify-between w-full px-3 py-2 text-xs font-semibold text-[#64748B] hover:text-[#1E3A5F] transition-colors"
                  >
                    <span>{section.name}</span>
                    {expandedSections[section.name] ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </button>
                )}

                {/* Section Items */}
                {(isSidebarCollapsed || expandedSections[section.name]) && (
                  <div className="space-y-1">
                    {section.items.map((item) => {
                      const isActive = pathname === item.href
                      return (
                        <Link
                          key={item.name}
                          href={item.href}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                            isActive
                              ? "bg-[#FF6B35] text-white"
                              : "text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#1E3A5F]",
                            isSidebarCollapsed && "justify-center",
                          )}
                          title={isSidebarCollapsed ? item.name : undefined}
                        >
                          <item.icon className="h-5 w-5 flex-shrink-0" />
                          {!isSidebarCollapsed && <span>{item.name}</span>}
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
          </nav>
        </aside>

        {/* Mobile Sidebar */}
        {isMobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setIsMobileMenuOpen(false)}>
            <aside className="w-64 bg-white h-full overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <nav className="p-4 space-y-2">
                {filteredSections.map((section) => (
                  <div key={section.name}>
                    {/* Section Header */}
                    <button
                      onClick={() => toggleSection(section.name)}
                      className="flex items-center justify-between w-full px-3 py-2 text-xs font-semibold text-[#64748B] hover:text-[#1E3A5F] transition-colors"
                    >
                      <span>{section.name}</span>
                      {expandedSections[section.name] ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </button>

                    {/* Section Items */}
                    {expandedSections[section.name] && (
                      <div className="space-y-1">
                        {section.items.map((item) => {
                          const isActive = pathname === item.href
                          return (
                            <Link
                              key={item.name}
                              href={item.href}
                              onClick={() => setIsMobileMenuOpen(false)}
                              className={cn(
                                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                                isActive
                                  ? "bg-[#FF6B35] text-white"
                                  : "text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#1E3A5F]",
                              )}
                            >
                              <item.icon className="h-5 w-5" />
                              {item.name}
                            </Link>
                          )
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}

