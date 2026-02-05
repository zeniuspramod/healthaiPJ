'use client'

/**
 * Mobile Bottom Tabs Component
 *
 * Bottom tab bar for mobile view showing 5 most important modules.
 *
 * Requirements: 2.8
 */

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  Siren,
  Settings,
} from 'lucide-react'

// =============================================================================
// MOBILE MODULE CONFIGURATION
// =============================================================================

interface MobileModule {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  href: string
  badge?: number
  badgeVariant?: 'default' | 'destructive' | 'warning'
}

/**
 * 5 most important modules for mobile view (Requirement 2.8)
 */
const MOBILE_MODULES: MobileModule[] = [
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
    id: 'emergency',
    label: 'Emergency',
    icon: Siren,
    href: '/dashboard/emergency',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    href: '/dashboard/settings',
  },
]

// =============================================================================
// MOBILE BOTTOM TABS COMPONENT
// =============================================================================

interface MobileBottomTabsProps {
  /** Dynamic badge counts for modules (keyed by module id) */
  moduleBadges?: Record<string, { count: number; variant?: 'default' | 'destructive' | 'warning' }>
  className?: string
}

export function MobileBottomTabs({ moduleBadges = {}, className }: MobileBottomTabsProps) {
  const pathname = usePathname()

  // Get badge for a module
  const getModuleBadge = (module: MobileModule) => {
    const dynamicBadge = moduleBadges[module.id]
    if (dynamicBadge) {
      return { count: dynamicBadge.count, variant: dynamicBadge.variant || 'default' }
    }
    if (module.badge) {
      return { count: module.badge, variant: module.badgeVariant || 'default' }
    }
    return null
  }

  return (
    <nav
      className={cn(
        'fixed bottom-0 left-0 right-0 z-50 bg-card border-t sm:hidden',
        className
      )}
    >
      <div className="flex items-center justify-around py-2">
        {MOBILE_MODULES.map((module) => {
          const isActive =
            pathname === module.href || pathname?.startsWith(module.href + '/')
          const Icon = module.icon
          const badge = getModuleBadge(module)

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
                {badge && badge.count > 0 && (
                  <span
                    className={cn(
                      'absolute -top-1 -right-1 h-3 w-3 rounded-full text-[8px] flex items-center justify-center',
                      badge.variant === 'destructive'
                        ? 'bg-destructive text-destructive-foreground'
                        : badge.variant === 'warning'
                          ? 'bg-warning text-warning-foreground'
                          : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {badge.count > 9 ? '9' : badge.count}
                  </span>
                )}
              </div>
              <span className="text-[10px]">{module.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

/**
 * Get the list of mobile modules
 */
export function getMobileModules(): MobileModule[] {
  return MOBILE_MODULES
}
