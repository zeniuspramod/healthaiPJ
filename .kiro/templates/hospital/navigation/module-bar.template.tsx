/**
 * Module Bar Template
 * 
 * Top navigation bar with main modules.
 * Replaces the traditional sidebar with a horizontal module selector.
 * 
 * Usage:
 * 1. Copy to apps/hospital/components/navigation/module-bar.tsx
 * 2. Import in dashboard layout
 * 3. Configure modules in nav-config.ts
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@healthai/ui';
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
} from 'lucide-react';

// =============================================================================
// MODULE CONFIGURATION
// =============================================================================

export interface Module {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  badge?: number;
  badgeVariant?: 'default' | 'destructive' | 'warning';
}

export const MODULES: Module[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    href: '/dashboard',
  },
  {
    id: 'patients',
    label: 'Patients',
    icon: Users,
    href: '/dashboard/patients',
  },
  {
    id: 'opd',
    label: 'OPD',
    icon: Stethoscope,
    href: '/dashboard/opd',
  },
  {
    id: 'ipd',
    label: 'IPD',
    icon: BedDouble,
    href: '/dashboard/ipd',
  },
  {
    id: 'emergency',
    label: 'Emergency',
    icon: Siren,
    href: '/dashboard/emergency',
    badge: 2,
    badgeVariant: 'destructive',
  },
  {
    id: 'billing',
    label: 'Billing',
    icon: Receipt,
    href: '/dashboard/billing',
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
    href: '/dashboard/reports',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    href: '/dashboard/settings',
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
    avatar?: string;
    initials: string;
  };
  onCommandPaletteOpen?: () => void;
  notifications?: number;
}

export function ModuleBar({
  hospitalName = 'Hospital',
  hospitalLogo,
  user,
  onCommandPaletteOpen,
  notifications = 0,
}: ModuleBarProps) {
  const pathname = usePathname();

  // Determine active module based on pathname
  const activeModule = MODULES.find(
    (m) => pathname === m.href || pathname?.startsWith(m.href + '/')
  );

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
                  {notifications > 9 ? '9+' : notifications}
                </span>
              )}
            </Button>

            {/* User Avatar */}
            {user && (
              <Button variant="ghost" size="icon" className="rounded-full">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-sm">
                    {user.initials}
                  </div>
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Module Tabs */}
        <nav className="flex items-center gap-1 overflow-x-auto pb-1 -mb-[1px]">
          {MODULES.map((module) => {
            const isActive = activeModule?.id === module.id;
            const Icon = module.icon;

            return (
              <Link
                key={module.id}
                href={module.href}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{module.label}</span>
                {module.badge && (
                  <span
                    className={cn(
                      'ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium',
                      module.badgeVariant === 'destructive'
                        ? 'bg-destructive text-destructive-foreground'
                        : module.badgeVariant === 'warning'
                        ? 'bg-warning text-warning-foreground'
                        : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {module.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

// =============================================================================
// MOBILE BOTTOM TABS (for mobile view)
// =============================================================================

export function MobileBottomTabs() {
  const pathname = usePathname();

  // Show only 5 most important modules on mobile
  const mobileModules = MODULES.filter((m) =>
    ['dashboard', 'patients', 'opd', 'emergency', 'settings'].includes(m.id)
  );

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t sm:hidden">
      <div className="flex items-center justify-around py-2">
        {mobileModules.map((module) => {
          const isActive =
            pathname === module.href || pathname?.startsWith(module.href + '/');
          const Icon = module.icon;

          return (
            <Link
              key={module.id}
              href={module.href}
              className={cn(
                'flex flex-col items-center gap-0.5 px-3 py-1 rounded-md transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              <div className="relative">
                <Icon className="h-5 w-5" />
                {module.badge && (
                  <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-destructive text-[8px] text-destructive-foreground flex items-center justify-center">
                    {module.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px]">{module.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
