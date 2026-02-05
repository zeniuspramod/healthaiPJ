'use client'

/**
 * Command Palette Component
 *
 * Quick access to any feature via keyboard shortcut (Cmd+K / Ctrl+K).
 * Supports search, recent items, and quick actions.
 *
 * Requirements: 2.4, 2.5, 2.6
 */

import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@healthai/ui'
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Search,
  Stethoscope,
  BedDouble,
  Siren,
  Receipt,
  BarChart3,
  Settings,
  Calendar,
  FileText,
  Pill,
  CreditCard,
  Moon,
  Sun,
  Type,
  LogOut,
  Clock,
} from 'lucide-react'
import { useTheme } from '../theme/theme-provider'

// =============================================================================
// COMMAND ITEMS
// =============================================================================

interface CommandItemConfig {
  id: string
  label: string
  description?: string
  icon: React.ComponentType<{ className?: string }>
  href?: string
  action?: () => void
  shortcut?: string
  keywords?: string[]
}

interface CommandGroupConfig {
  heading: string
  items: CommandItemConfig[]
}

// =============================================================================
// COMMAND PALETTE COMPONENT
// =============================================================================

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter()
  const { theme, setMode, setFontSize } = useTheme()
  const [recentItems, setRecentItems] = useState<CommandItemConfig[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  // Load recent items from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('command-palette-recent')
    if (stored) {
      try {
        setRecentItems(JSON.parse(stored))
      } catch {
        // Ignore parse errors
      }
    }
  }, [])

  // Save to recent items
  const addToRecent = useCallback((item: CommandItemConfig) => {
    setRecentItems((prev) => {
      const filtered = prev.filter((i) => i.id !== item.id)
      const updated = [item, ...filtered].slice(0, 5)
      localStorage.setItem('command-palette-recent', JSON.stringify(updated))
      return updated
    })
  }, [])

  // Handle item selection (Requirement 2.6)
  const handleSelect = useCallback(
    (item: CommandItemConfig) => {
      if (item.href) {
        router.push(item.href)
        addToRecent(item)
      } else if (item.action) {
        item.action()
      }
      onOpenChange(false)
      setSearchQuery('')
    },
    [router, onOpenChange, addToRecent]
  )

  // Command groups
  const commandGroups: CommandGroupConfig[] = useMemo(
    () => [
      {
        heading: 'Navigation',
        items: [
          {
            id: 'dashboard',
            label: 'Go to Dashboard',
            icon: LayoutDashboard,
            href: '/dashboard',
            shortcut: '⌘D',
            keywords: ['home', 'main', 'overview'],
          },
          {
            id: 'patients',
            label: 'Go to Patients',
            icon: Users,
            href: '/dashboard/patients',
            shortcut: '⌘P',
            keywords: ['patient', 'list', 'all'],
          },
          {
            id: 'opd',
            label: 'Go to OPD',
            icon: Stethoscope,
            href: '/dashboard/opd',
            keywords: ['outpatient', 'queue', 'consultation'],
          },
          {
            id: 'ipd',
            label: 'Go to IPD',
            icon: BedDouble,
            href: '/dashboard/ipd',
            keywords: ['inpatient', 'ward', 'admission'],
          },
          {
            id: 'emergency',
            label: 'Go to Emergency',
            icon: Siren,
            href: '/dashboard/emergency',
            keywords: ['er', 'triage', 'critical'],
          },
          {
            id: 'billing',
            label: 'Go to Billing',
            icon: Receipt,
            href: '/dashboard/billing',
            keywords: ['invoice', 'payment', 'finance'],
          },
          {
            id: 'reports',
            label: 'Go to Reports',
            icon: BarChart3,
            href: '/dashboard/reports',
            keywords: ['analytics', 'statistics', 'data'],
          },
          {
            id: 'settings',
            label: 'Go to Settings',
            icon: Settings,
            href: '/dashboard/settings',
            keywords: ['config', 'preferences', 'setup'],
          },
        ],
      },
      {
        heading: 'Quick Actions',
        items: [
          {
            id: 'new-patient',
            label: 'Register New Patient',
            icon: UserPlus,
            href: '/dashboard/patients/register',
            shortcut: '⌘N',
            keywords: ['add', 'create', 'new'],
          },
          {
            id: 'search-patient',
            label: 'Search Patient',
            icon: Search,
            href: '/dashboard/patients/search',
            shortcut: '⌘F',
            keywords: ['find', 'lookup'],
          },
          {
            id: 'new-appointment',
            label: 'Book Appointment',
            icon: Calendar,
            href: '/dashboard/opd/appointments/new',
            keywords: ['schedule', 'book'],
          },
          {
            id: 'new-prescription',
            label: 'Write Prescription',
            icon: Pill,
            href: '/dashboard/opd/prescriptions/new',
            keywords: ['medicine', 'rx'],
          },
          {
            id: 'new-invoice',
            label: 'Create Invoice',
            icon: CreditCard,
            href: '/dashboard/billing/invoices/new',
            keywords: ['bill', 'charge'],
          },
          {
            id: 'view-reports',
            label: "View Today's Report",
            icon: FileText,
            href: '/dashboard/reports/today',
            keywords: ['daily', 'summary'],
          },
        ],
      },
      {
        heading: 'Appearance',
        items: [
          {
            id: 'theme-light',
            label: 'Switch to Light Mode',
            icon: Sun,
            action: () => setMode('clinical-light'),
            keywords: ['theme', 'light', 'day', 'bright'],
          },
          {
            id: 'theme-dark',
            label: 'Switch to Dark Mode',
            icon: Moon,
            action: () => setMode('clinical-dark'),
            keywords: ['theme', 'dark', 'night'],
          },
          {
            id: 'font-increase',
            label: 'Increase Font Size',
            icon: Type,
            action: () => {
              const sizes = ['small', 'medium', 'large', 'extra-large'] as const
              const currentIndex = sizes.indexOf(theme.fontSize)
              if (currentIndex < sizes.length - 1) {
                setFontSize(sizes[currentIndex + 1])
              }
            },
            shortcut: '⌘+',
            keywords: ['bigger', 'larger', 'zoom in'],
          },
          {
            id: 'font-decrease',
            label: 'Decrease Font Size',
            icon: Type,
            action: () => {
              const sizes = ['small', 'medium', 'large', 'extra-large'] as const
              const currentIndex = sizes.indexOf(theme.fontSize)
              if (currentIndex > 0) {
                setFontSize(sizes[currentIndex - 1])
              }
            },
            shortcut: '⌘-',
            keywords: ['smaller', 'zoom out'],
          },
        ],
      },
      {
        heading: 'Account',
        items: [
          {
            id: 'profile',
            label: 'My Profile',
            icon: Users,
            href: '/dashboard/profile',
            keywords: ['account', 'user'],
          },
          {
            id: 'logout',
            label: 'Sign Out',
            icon: LogOut,
            href: '/logout',
            keywords: ['exit', 'leave'],
          },
        ],
      },
    ],
    [setMode, setFontSize, theme.fontSize]
  )

  // Filter items based on search query (Requirement 2.5)
  const filterItems = useCallback(
    (items: CommandItemConfig[]): CommandItemConfig[] => {
      if (!searchQuery) return items

      const query = searchQuery.toLowerCase()
      return items.filter((item) => {
        // Check label
        if (item.label.toLowerCase().includes(query)) return true
        // Check description
        if (item.description?.toLowerCase().includes(query)) return true
        // Check keywords
        if (item.keywords?.some((kw) => kw.toLowerCase().includes(query)))
          return true
        return false
      })
    },
    [searchQuery]
  )

  // Get filtered groups
  const filteredGroups = useMemo(() => {
    return commandGroups
      .map((group) => ({
        ...group,
        items: filterItems(group.items),
      }))
      .filter((group) => group.items.length > 0)
  }, [commandGroups, filterItems])

  // Filter recent items
  const filteredRecentItems = useMemo(() => {
    return filterItems(recentItems)
  }, [recentItems, filterItems])

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="Type a command or search..."
        value={searchQuery}
        onValueChange={setSearchQuery}
      />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        {/* Recent Items */}
        {filteredRecentItems.length > 0 && (
          <>
            <CommandGroup heading="Recent">
              {filteredRecentItems.map((item) => (
                <CommandItem
                  key={`recent-${item.id}`}
                  onSelect={() => handleSelect(item)}
                >
                  <Clock className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>{item.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {/* Command Groups */}
        {filteredGroups.map((group, index) => (
          <React.Fragment key={group.heading}>
            <CommandGroup heading={group.heading}>
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <CommandItem
                    key={item.id}
                    onSelect={() => handleSelect(item)}
                    value={`${item.label} ${item.keywords?.join(' ') || ''}`}
                  >
                    <Icon className="mr-2 h-4 w-4" />
                    <span>{item.label}</span>
                    {item.shortcut && (
                      <CommandShortcut>{item.shortcut}</CommandShortcut>
                    )}
                  </CommandItem>
                )
              })}
            </CommandGroup>
            {index < filteredGroups.length - 1 && <CommandSeparator />}
          </React.Fragment>
        ))}
      </CommandList>
    </CommandDialog>
  )
}

// =============================================================================
// KEYBOARD SHORTCUT HOOK (Requirement 2.4)
// =============================================================================

export function useCommandPalette() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      // ⌘K on Mac, Ctrl+K on Windows/Linux
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((open) => !open)
      }
    }

    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [])

  return { open, setOpen }
}

/**
 * Search items by query (for external use)
 * Returns items whose label, description, or keywords contain the query
 */
export function searchCommandItems(
  items: CommandItemConfig[],
  query: string
): CommandItemConfig[] {
  if (!query) return items

  const lowerQuery = query.toLowerCase()
  return items.filter((item) => {
    if (item.label.toLowerCase().includes(lowerQuery)) return true
    if (item.description?.toLowerCase().includes(lowerQuery)) return true
    if (item.keywords?.some((kw) => kw.toLowerCase().includes(lowerQuery)))
      return true
    return false
  })
}
