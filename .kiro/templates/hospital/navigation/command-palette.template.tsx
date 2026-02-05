/**
 * Command Palette Template
 * 
 * Quick access to any feature via keyboard shortcut (Cmd+K / Ctrl+K).
 * Supports search, recent items, and quick actions.
 * 
 * Usage:
 * 1. Copy to apps/hospital/components/navigation/command-palette.tsx
 * 2. Import in dashboard layout
 * 3. Add keyboard listener for Cmd+K
 */

'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@healthai/ui';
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
} from 'lucide-react';
import { useTheme } from '../theme/theme-provider';

// =============================================================================
// COMMAND ITEMS
// =============================================================================

interface CommandItemConfig {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  action?: () => void;
  shortcut?: string;
  keywords?: string[];
}

interface CommandGroup {
  heading: string;
  items: CommandItemConfig[];
}

// =============================================================================
// COMMAND PALETTE COMPONENT
// =============================================================================

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const { theme, setMode, setFontSize } = useTheme();
  const [recentItems, setRecentItems] = useState<CommandItemConfig[]>([]);

  // Load recent items from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('command-palette-recent');
    if (stored) {
      try {
        setRecentItems(JSON.parse(stored));
      } catch (e) {
        // Ignore parse errors
      }
    }
  }, []);

  // Save to recent items
  const addToRecent = useCallback((item: CommandItemConfig) => {
    setRecentItems((prev) => {
      const filtered = prev.filter((i) => i.id !== item.id);
      const updated = [item, ...filtered].slice(0, 5);
      localStorage.setItem('command-palette-recent', JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Handle item selection
  const handleSelect = useCallback(
    (item: CommandItemConfig) => {
      if (item.href) {
        router.push(item.href);
        addToRecent(item);
      } else if (item.action) {
        item.action();
      }
      onOpenChange(false);
    },
    [router, onOpenChange, addToRecent]
  );

  // Command groups
  const commandGroups: CommandGroup[] = [
    {
      heading: 'Navigation',
      items: [
        { id: 'dashboard', label: 'Go to Dashboard', icon: LayoutDashboard, href: '/dashboard', shortcut: '⌘D' },
        { id: 'patients', label: 'Go to Patients', icon: Users, href: '/dashboard/patients', shortcut: '⌘P' },
        { id: 'opd', label: 'Go to OPD', icon: Stethoscope, href: '/dashboard/opd' },
        { id: 'ipd', label: 'Go to IPD', icon: BedDouble, href: '/dashboard/ipd' },
        { id: 'emergency', label: 'Go to Emergency', icon: Siren, href: '/dashboard/emergency' },
        { id: 'billing', label: 'Go to Billing', icon: Receipt, href: '/dashboard/billing' },
        { id: 'reports', label: 'Go to Reports', icon: BarChart3, href: '/dashboard/reports' },
        { id: 'settings', label: 'Go to Settings', icon: Settings, href: '/dashboard/settings' },
      ],
    },
    {
      heading: 'Quick Actions',
      items: [
        { id: 'new-patient', label: 'Register New Patient', icon: UserPlus, href: '/dashboard/patients/register', shortcut: '⌘N' },
        { id: 'search-patient', label: 'Search Patient', icon: Search, href: '/dashboard/patients/search', shortcut: '⌘F' },
        { id: 'new-appointment', label: 'Book Appointment', icon: Calendar, href: '/dashboard/opd/appointments/new' },
        { id: 'new-prescription', label: 'Write Prescription', icon: Pill, href: '/dashboard/opd/prescriptions/new' },
        { id: 'new-invoice', label: 'Create Invoice', icon: CreditCard, href: '/dashboard/billing/invoices/new' },
        { id: 'view-reports', label: 'View Today\'s Report', icon: FileText, href: '/dashboard/reports/today' },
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
          keywords: ['theme', 'light', 'day'],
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
            const sizes = ['small', 'medium', 'large', 'extra-large'] as const;
            const currentIndex = sizes.indexOf(theme.fontSize);
            if (currentIndex < sizes.length - 1) {
              setFontSize(sizes[currentIndex + 1]);
            }
          },
          shortcut: '⌘+',
        },
        {
          id: 'font-decrease',
          label: 'Decrease Font Size',
          icon: Type,
          action: () => {
            const sizes = ['small', 'medium', 'large', 'extra-large'] as const;
            const currentIndex = sizes.indexOf(theme.fontSize);
            if (currentIndex > 0) {
              setFontSize(sizes[currentIndex - 1]);
            }
          },
          shortcut: '⌘-',
        },
      ],
    },
    {
      heading: 'Account',
      items: [
        { id: 'profile', label: 'My Profile', icon: Users, href: '/dashboard/profile' },
        { id: 'logout', label: 'Sign Out', icon: LogOut, href: '/logout' },
      ],
    },
  ];

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        {/* Recent Items */}
        {recentItems.length > 0 && (
          <>
            <CommandGroup heading="Recent">
              {recentItems.map((item) => {
                const Icon = item.icon;
                return (
                  <CommandItem
                    key={`recent-${item.id}`}
                    onSelect={() => handleSelect(item)}
                  >
                    <Clock className="mr-2 h-4 w-4 text-muted-foreground" />
                    <span>{item.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {/* Command Groups */}
        {commandGroups.map((group, index) => (
          <React.Fragment key={group.heading}>
            <CommandGroup heading={group.heading}>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <CommandItem
                    key={item.id}
                    onSelect={() => handleSelect(item)}
                    keywords={item.keywords}
                  >
                    <Icon className="mr-2 h-4 w-4" />
                    <span>{item.label}</span>
                    {item.shortcut && (
                      <CommandShortcut>{item.shortcut}</CommandShortcut>
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {index < commandGroups.length - 1 && <CommandSeparator />}
          </React.Fragment>
        ))}
      </CommandList>
    </CommandDialog>
  );
}

// =============================================================================
// KEYBOARD SHORTCUT HOOK
// =============================================================================

export function useCommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  return { open, setOpen };
}
