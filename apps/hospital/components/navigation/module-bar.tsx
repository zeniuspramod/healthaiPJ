"use client";

/**
 * Module Bar Component
 *
 * Top navigation bar with main modules.
 * Replaces the traditional sidebar with a horizontal module selector.
 * Filters modules based on user permissions (RBAC).
 *
 * Requirements: 2.1, 2.2, 2.7, 15.1, 15.2, 15.3, 15.4, 15.5
 */

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/lib/hooks";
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
  Skeleton,
} from "@healthai/ui";
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  BedDouble,
  Siren,
  Receipt,
  BarChart3,
  Settings,
  Search,
  Bell,
  Command,
  User,
  LogOut,
  ShieldAlert,
} from "lucide-react";
import { ServiceURLs } from "@healthai/config";

// =============================================================================
// MODULE CONFIGURATION
// =============================================================================

export interface Module {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  badge?: number;
  badgeVariant?: "default" | "destructive" | "warning";
}

/**
 * 8 main modules as per Requirement 2.1
 * Dashboard, Patients, OPD, IPD, Emergency, Billing, Reports, Settings
 */
export const MODULES: Module[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/dashboard",
  },
  {
    id: "patients",
    label: "Patients",
    icon: Users,
    href: "/dashboard/patients",
  },
  {
    id: "opd",
    label: "OPD",
    icon: Stethoscope,
    href: "/dashboard/opd",
  },
  {
    id: "ipd",
    label: "IPD",
    icon: BedDouble,
    href: "/dashboard/ipd",
  },
  {
    id: "emergency",
    label: "Emergency",
    icon: Siren,
    href: "/dashboard/emergency",
  },
  {
    id: "billing",
    label: "Billing",
    icon: Receipt,
    href: "/dashboard/billing",
  },
  {
    id: "reports",
    label: "Reports",
    icon: BarChart3,
    href: "/dashboard/reports",
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    href: "/dashboard/settings",
  },
];

// =============================================================================
// MODULE BAR COMPONENT
// =============================================================================

interface ModuleBarProps {
  hospitalName?: string;
  hospitalLogo?: string;
  user?: {
    name: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
    initials: string;
    email?: string;
    role?: string;
  };
  onCommandPaletteOpen?: () => void;
  notifications?: number;
  /** Dynamic badge counts for modules (keyed by module id) */
  moduleBadges?: Record<
    string,
    { count: number; variant?: "default" | "destructive" | "warning" }
  >;
}

/**
 * Get initials from first name and last name
 * Returns first letter of first name + first letter of last name
 */
function getInitials(
  firstName?: string,
  lastName?: string,
  fallbackName?: string,
): string {
  if (firstName && lastName) {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  }
  if (firstName) {
    return firstName.substring(0, 2).toUpperCase();
  }
  if (fallbackName) {
    const parts = fallbackName.split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return fallbackName.substring(0, 2).toUpperCase();
  }
  return "U";
}

/**
 * Handle logout - calls auth gateway logout API and redirects to login
 */
async function handleLogout() {
  try {
    const authGatewayUrl = ServiceURLs.authGateway.public;

    await fetch(`${authGatewayUrl}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
    });

    window.location.href = `${authGatewayUrl}/login`;
  } catch (error) {
    console.error("[Logout] Error:", error);
    // Show error message to user
    alert("Logout failed. Please try refreshing the page or contact support.");
  }
}

export function ModuleBar({
  hospitalName = "Hospital",
  hospitalLogo,
  user,
  onCommandPaletteOpen,
  notifications = 0,
  moduleBadges = {},
}: ModuleBarProps) {
  const pathname = usePathname();
  const { modules, isLoading } = usePermissions();

  // Filter modules based on user permissions (Requirement 15.2)
  const accessibleModules = MODULES.filter(
    (module) => modules[module.id]?.canAccess ?? false,
  );

  // Determine active module based on pathname (Requirement 2.2)
  const activeModuleId = getActiveModuleId(pathname);
  const activeModule = accessibleModules.find((m) => m.id === activeModuleId);

  // Merge static badges with dynamic badges
  const getModuleBadge = (module: Module) => {
    const dynamicBadge = moduleBadges[module.id];
    if (dynamicBadge) {
      return {
        count: dynamicBadge.count,
        variant: dynamicBadge.variant || "default",
      };
    }
    if (module.badge) {
      return { count: module.badge, variant: module.badgeVariant || "default" };
    }
    return null;
  };

  // Render loading skeleton while permissions are loading (Requirement 15.4)
  const renderModuleNavigation = () => {
    if (isLoading) {
      return (
        <nav className="flex items-center gap-1 overflow-x-auto pb-1 -mb-[1px]">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-8 w-20 rounded-md" />
          ))}
        </nav>
      );
    }

    // Show "No Access" message if user has no module access (Requirement 15.3)
    if (accessibleModules.length === 0) {
      return (
        <nav className="flex items-center gap-2 py-2">
          <ShieldAlert className="h-5 w-5 text-muted-foreground" />
          <div className="text-sm">
            <span className="font-medium text-muted-foreground">No Access</span>
            <span className="text-muted-foreground ml-2">
              Contact your administrator for module access.
            </span>
          </div>
        </nav>
      );
    }

    // Render accessible modules (Requirement 15.1, 15.2)
    return (
      <nav className="flex items-center gap-1 overflow-x-auto pb-1 -mb-[1px]">
        {accessibleModules.map((module) => {
          const isActive = activeModule?.id === module.id;
          const Icon = module.icon;
          const badge = getModuleBadge(module);

          return (
            <Link
              key={module.id}
              href={module.href}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{module.label}</span>
              {/* Requirement 2.7: Display notification badges on modules with pending items */}
              {badge && badge.count > 0 && (
                <span
                  className={cn(
                    "ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium",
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
    );
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-card">
      <div className="px-4 py-2">
        {/* Top Row: Logo, Search, User */}
        <div className="flex items-center justify-between mb-2">
          {/* Logo & Hospital Name */}
          <Link href="/dashboard" className="flex items-center gap-2">
            {hospitalLogo ? (
              <img
                src={hospitalLogo}
                alt={hospitalName}
                className="h-8 w-8 rounded-lg object-cover"
              />
            ) : (
              <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">
                  {hospitalName.charAt(0)}
                </span>
              </div>
            )}
            <span className="font-semibold text-sm hidden sm:inline">
              {hospitalName}
            </span>
          </Link>

          {/* Right Side: Search, Notifications, User */}
          <div className="flex items-center gap-2">
            {/* Command Palette Trigger */}
            <Button
              variant="outline"
              size="sm"
              className="hidden sm:flex items-center gap-2 text-muted-foreground"
              onClick={onCommandPaletteOpen}
            >
              <Search className="h-4 w-4" />
              <span className="text-xs">Search...</span>
              <kbd className="pointer-events-none hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                <Command className="h-3 w-3" />K
              </kbd>
            </Button>

            {/* Mobile Search */}
            <Button
              variant="ghost"
              size="icon"
              className="sm:hidden"
              onClick={onCommandPaletteOpen}
            >
              <Search className="h-5 w-5" />
            </Button>

            {/* Notifications */}
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              {notifications > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-medium flex items-center justify-center">
                  {notifications > 9 ? "9+" : notifications}
                </span>
              )}
            </Button>

            {/* User Avatar with Dropdown */}
            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="flex items-center gap-2 pl-0 pr-2"
                  >
                    <Avatar className="h-8 w-8 bg-primary">
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.name}
                          className="h-8 w-8 rounded-full object-cover"
                        />
                      ) : (
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                          {getInitials(
                            user.firstName,
                            user.lastName,
                            user.name,
                          )}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div className="hidden md:block text-left">
                      <p className="text-sm font-medium">{user.name}</p>
                      {user.role && (
                        <p className="text-xs text-muted-foreground capitalize">
                          {user.role.replace(/_/g, " ")}
                        </p>
                      )}
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium">{user.name}</p>
                      {user.email && (
                        <p className="text-xs text-muted-foreground">
                          {user.email}
                        </p>
                      )}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link
                      href="/dashboard/settings/profile"
                      className="flex items-center cursor-pointer"
                    >
                      <User className="mr-2 h-4 w-4" />
                      My Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="flex items-center cursor-pointer text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>

        {/* Module Tabs - Requirement 2.2: Active module highlighting */}
        {/* Requirement 15.1, 15.2: Filter by permissions, 15.4: Show skeleton while loading */}
        {renderModuleNavigation()}
      </div>
    </header>
  );
}

/**
 * Determines the active module ID from the current pathname
 *
 * Checks more specific paths first to avoid "/dashboard" matching
 * all sub-module routes like "/dashboard/patients".
 *
 * @param pathname - Current route pathname
 * @returns Module ID string matching a MODULES entry
 *
 * @example
 * ```typescript
 * getActiveModuleId('/dashboard/patients') // => 'patients'
 * getActiveModuleId('/dashboard')          // => 'dashboard'
 * ```
 */
export function getActiveModuleId(pathname: string | null): string {
  if (!pathname) return "dashboard";

  // Check specific sub-paths before the generic "/dashboard" fallback
  if (pathname.startsWith("/dashboard/patients")) return "patients";
  if (pathname.startsWith("/dashboard/opd")) return "opd";
  if (pathname.startsWith("/dashboard/ipd")) return "ipd";
  if (pathname.startsWith("/dashboard/emergency")) return "emergency";
  if (pathname.startsWith("/dashboard/billing")) return "billing";
  if (pathname.startsWith("/dashboard/reports")) return "reports";
  if (pathname.startsWith("/dashboard/settings")) return "settings";

  return "dashboard";
}
