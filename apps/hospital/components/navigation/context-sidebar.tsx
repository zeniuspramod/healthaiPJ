"use client";

/**
 * Context Sidebar Component
 *
 * Dynamic sidebar that changes based on the active module.
 * Shows 5-8 relevant items per module instead of 30+ items.
 *
 * Requirements: 2.3
 */

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Search,
  Clock,
  Calendar,
  FileText,
  Stethoscope,
  ClipboardList,
  UserCheck,
  Pill,
  CalendarCheck,
  BedDouble,
  Building2,
  ArrowUpFromLine,
  ArrowDownToLine,
  Heart,
  Utensils,
  Siren,
  AlertTriangle,
  Ambulance,
  Activity,
  Receipt,
  CreditCard,
  Shield,
  Calculator,
  RefreshCcw,
  FileBarChart,
  BarChart3,
  TrendingUp,
  PieChart,
  FileSpreadsheet,
  Building,
  Layers,
  FolderTree,
  Link2,
  Palette,
} from "lucide-react";

// =============================================================================
// CONTEXT ITEMS CONFIGURATION
// =============================================================================

export interface ContextItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  badge?: number;
  badgeVariant?: "default" | "destructive" | "warning";
}

export interface ModuleContext {
  moduleId: string;
  title: string;
  items: ContextItem[];
}

/**
 * Context items for each module (5-8 items per module as per Requirement 2.3)
 */
export const MODULE_CONTEXTS: ModuleContext[] = [
  {
    moduleId: "dashboard",
    title: "Dashboard",
    items: [
      {
        id: "overview",
        label: "Overview",
        icon: LayoutDashboard,
        href: "/dashboard",
      },
      {
        id: "today",
        label: "Today's Summary",
        icon: Clock,
        href: "/dashboard/today",
      },
      {
        id: "alerts",
        label: "Alerts",
        icon: AlertTriangle,
        href: "/dashboard/alerts",
      },
      {
        id: "quick-actions",
        label: "Quick Actions",
        icon: Activity,
        href: "/dashboard/quick-actions",
      },
    ],
  },
  {
    moduleId: "patients",
    title: "Patients",
    items: [
      {
        id: "all",
        label: "All Patients",
        icon: Users,
        href: "/dashboard/patients",
      },
      {
        id: "register",
        label: "Registration",
        icon: UserPlus,
        href: "/dashboard/patients/register",
      },
      {
        id: "search",
        label: "Search",
        icon: Search,
        href: "/dashboard/patients/search",
      },
      {
        id: "recent",
        label: "Recent",
        icon: Clock,
        href: "/dashboard/patients/recent",
      },
      {
        id: "appointments",
        label: "Appointments",
        icon: Calendar,
        href: "/dashboard/patients/appointments",
      },
      {
        id: "documents",
        label: "Documents",
        icon: FileText,
        href: "/dashboard/patients/documents",
      },
    ],
  },
  {
    moduleId: "opd",
    title: "OPD",
    items: [
      {
        id: "queue",
        label: "Today's Queue",
        icon: ClipboardList,
        href: "/dashboard/opd",
      },
      {
        id: "appointments",
        label: "Appointments",
        icon: Calendar,
        href: "/dashboard/opd/appointments",
      },
      {
        id: "walkins",
        label: "Walk-ins",
        icon: UserCheck,
        href: "/dashboard/opd/walkins",
      },
      {
        id: "consultations",
        label: "Consultations",
        icon: Stethoscope,
        href: "/dashboard/opd/consultations",
      },
      {
        id: "prescriptions",
        label: "Prescriptions",
        icon: Pill,
        href: "/dashboard/opd/prescriptions",
      },
      {
        id: "followups",
        label: "Follow-ups",
        icon: CalendarCheck,
        href: "/dashboard/opd/followups",
      },
      {
        id: "referrals",
        label: "Referrals",
        icon: ArrowUpFromLine,
        href: "/dashboard/opd/referrals",
      },
      {
        id: "analytics",
        label: "Analytics",
        icon: BarChart3,
        href: "/dashboard/opd/analytics",
      },
    ],
  },
  {
    moduleId: "ipd",
    title: "IPD",
    items: [
      {
        id: "wards",
        label: "Ward Overview",
        icon: Building2,
        href: "/dashboard/ipd",
      },
      {
        id: "admissions",
        label: "Admissions",
        icon: ArrowUpFromLine,
        href: "/dashboard/ipd/admissions",
      },
      {
        id: "beds",
        label: "Bed Status",
        icon: BedDouble,
        href: "/dashboard/ipd/beds",
      },
      {
        id: "discharges",
        label: "Discharges",
        icon: ArrowDownToLine,
        href: "/dashboard/ipd/discharges",
      },
      {
        id: "nursing",
        label: "Nursing",
        icon: Heart,
        href: "/dashboard/ipd/nursing",
      },
      {
        id: "diet",
        label: "Diet Plans",
        icon: Utensils,
        href: "/dashboard/ipd/diet",
      },
    ],
  },
  {
    moduleId: "emergency",
    title: "Emergency",
    items: [
      {
        id: "triage",
        label: "Triage",
        icon: Siren,
        href: "/dashboard/emergency",
      },
      {
        id: "critical",
        label: "Critical",
        icon: AlertTriangle,
        href: "/dashboard/emergency/critical",
      },
      {
        id: "trauma",
        label: "Trauma",
        icon: Activity,
        href: "/dashboard/emergency/trauma",
      },
      {
        id: "ambulance",
        label: "Ambulance",
        icon: Ambulance,
        href: "/dashboard/emergency/ambulance",
      },
      {
        id: "resus",
        label: "Resus Bay",
        icon: Heart,
        href: "/dashboard/emergency/resus",
      },
    ],
  },
  {
    moduleId: "billing",
    title: "Billing",
    items: [
      {
        id: "invoices",
        label: "Invoices",
        icon: Receipt,
        href: "/dashboard/billing",
      },
      {
        id: "payments",
        label: "Payments",
        icon: CreditCard,
        href: "/dashboard/billing/payments",
      },
      {
        id: "insurance",
        label: "Insurance",
        icon: Shield,
        href: "/dashboard/billing/insurance",
      },
      {
        id: "estimates",
        label: "Estimates",
        icon: Calculator,
        href: "/dashboard/billing/estimates",
      },
      {
        id: "refunds",
        label: "Refunds",
        icon: RefreshCcw,
        href: "/dashboard/billing/refunds",
      },
      {
        id: "gst",
        label: "GST Reports",
        icon: FileBarChart,
        href: "/dashboard/billing/gst",
      },
    ],
  },
  {
    moduleId: "reports",
    title: "Reports",
    items: [
      {
        id: "daily",
        label: "Daily Summary",
        icon: BarChart3,
        href: "/dashboard/reports",
      },
      {
        id: "revenue",
        label: "Revenue",
        icon: TrendingUp,
        href: "/dashboard/reports/revenue",
      },
      {
        id: "patients",
        label: "Patient Stats",
        icon: PieChart,
        href: "/dashboard/reports/patients",
      },
      {
        id: "department",
        label: "Department",
        icon: Building2,
        href: "/dashboard/reports/department",
      },
      {
        id: "custom",
        label: "Custom",
        icon: FileSpreadsheet,
        href: "/dashboard/reports/custom",
      },
    ],
  },
  {
    moduleId: "settings",
    title: "Settings",
    items: [
      {
        id: "hospital",
        label: "Hospital Profile",
        icon: Building,
        href: "/dashboard/settings/hospital",
      },
      {
        id: "roles",
        label: "Roles & Permissions",
        icon: Shield,
        href: "/dashboard/settings/roles",
      },
      {
        id: "staff",
        label: "Staff Members",
        icon: Users,
        href: "/dashboard/settings/staff",
      },
      {
        id: "departments",
        label: "Departments",
        icon: Layers,
        href: "/dashboard/settings/departments",
      },
      {
        id: "shifts",
        label: "Shifts",
        icon: Clock,
        href: "/dashboard/settings/shifts",
      },
      {
        id: "attendance",
        label: "Attendance",
        icon: Calendar,
        href: "/dashboard/settings/attendance",
      },
      {
        id: "leave",
        label: "Leave",
        icon: CalendarCheck,
        href: "/dashboard/settings/leave",
      },
      {
        id: "service-catalog",
        label: "Service Catalog",
        icon: FolderTree,
        href: "/dashboard/settings/service-catalog",
      },
      {
        id: "consent-templates",
        label: "Consent Templates",
        icon: FileText,
        href: "/dashboard/settings/consent-templates",
      },
      {
        id: "survey-templates",
        label: "Survey Templates",
        icon: ClipboardList,
        href: "/dashboard/settings/survey-templates",
      },
      {
        id: "integrations",
        label: "Integrations",
        icon: Link2,
        href: "/dashboard/settings/integrations",
      },
      {
        id: "theme",
        label: "Appearance",
        icon: Palette,
        href: "/dashboard/settings/theme",
      },
    ],
  },
];

// =============================================================================
// CONTEXT SIDEBAR COMPONENT
// =============================================================================

interface ContextSidebarProps {
  activeModuleId: string;
  className?: string;
  /** Dynamic badge counts for context items (keyed by item id) */
  itemBadges?: Record<
    string,
    { count: number; variant?: "default" | "destructive" | "warning" }
  >;
}

export function ContextSidebar({
  activeModuleId,
  className,
  itemBadges = {},
}: ContextSidebarProps) {
  const pathname = usePathname();

  // Find the context for the active module
  const context = MODULE_CONTEXTS.find((c) => c.moduleId === activeModuleId);

  if (!context) {
    return null;
  }

  // Get badge for an item (dynamic or static)
  const getItemBadge = (item: ContextItem) => {
    const dynamicBadge = itemBadges[item.id];
    if (dynamicBadge) {
      return {
        count: dynamicBadge.count,
        variant: dynamicBadge.variant || "default",
      };
    }
    if (item.badge) {
      return { count: item.badge, variant: item.badgeVariant || "default" };
    }
    return null;
  };

  return (
    <aside
      className={cn(
        "w-48 border-r bg-card h-[calc(100vh-theme(spacing.28))] sticky top-28 overflow-y-auto",
        className,
      )}
    >
      <div className="p-3">
        {/* Module Title */}
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-2">
          {context.title}
        </h2>

        {/* Context Items */}
        <nav className="space-y-1">
          {context.items.map((item) => {
            const isModuleRoot = item.href === `/dashboard/${activeModuleId}`;
            const isActive = isModuleRoot
              ? pathname === item.href
              : pathname === item.href || pathname?.startsWith(item.href + "/");
            const Icon = item.icon;
            const badge = getItemBadge(item);

            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
                {badge && badge.count > 0 && (
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-full text-[10px] font-medium",
                      badge.variant === "destructive"
                        ? "bg-destructive text-destructive-foreground"
                        : badge.variant === "warning"
                          ? "bg-warning text-warning-foreground"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {badge.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Item Count Indicator */}
        <div className="mt-4 px-2 py-2 bg-muted/50 rounded-md">
          <p className="text-xs text-muted-foreground">
            {context.items.length} items in this module
          </p>
        </div>
      </div>
    </aside>
  );
}

// =============================================================================
// HELPER HOOK
// =============================================================================

/**
 * Hook to get the active module ID from the current pathname
 */
export function useActiveModule(): string {
  const pathname = usePathname();

  // Map pathname to module ID
  if (pathname?.startsWith("/dashboard/patients")) return "patients";
  if (pathname?.startsWith("/dashboard/opd")) return "opd";
  if (pathname?.startsWith("/dashboard/ipd")) return "ipd";
  if (pathname?.startsWith("/dashboard/emergency")) return "emergency";
  if (pathname?.startsWith("/dashboard/billing")) return "billing";
  if (pathname?.startsWith("/dashboard/reports")) return "reports";
  if (pathname?.startsWith("/dashboard/settings")) return "settings";

  return "dashboard";
}

/**
 * Get context items for a specific module
 */
export function getModuleContextItems(moduleId: string): ContextItem[] {
  const context = MODULE_CONTEXTS.find((c) => c.moduleId === moduleId);
  return context?.items || [];
}

/**
 * Get the count of context items for a module
 */
export function getModuleContextItemCount(moduleId: string): number {
  const context = MODULE_CONTEXTS.find((c) => c.moduleId === moduleId);
  return context?.items.length || 0;
}
