"use client";

/**
 * Dashboard Layout Component
 *
 * Combines ModuleBar, ContextSidebar, and main content area.
 * Handles navigation state persistence.
 *
 * Requirements: 2.9
 */

import React, { useEffect, useState, useCallback } from "react";
import { ModuleBar } from "./module-bar";
import { ContextSidebar, useActiveModule } from "./context-sidebar";
import { CommandPalette, useCommandPalette } from "./command-palette";
import { MobileBottomTabs } from "./mobile-bottom-tabs";

// =============================================================================
// STORAGE KEY
// =============================================================================

const NAVIGATION_STATE_KEY = "hospital-navigation-state";

// =============================================================================
// TYPES
// =============================================================================

interface NavigationState {
  lastVisitedModule: string;
  sidebarCollapsed: boolean;
}

interface DashboardLayoutProps {
  children: React.ReactNode;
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
  notifications?: number;
  /** Dynamic badge counts for modules (keyed by module id) */
  moduleBadges?: Record<
    string,
    { count: number; variant?: "default" | "destructive" | "warning" }
  >;
  /** Dynamic badge counts for context items (keyed by item id) */
  itemBadges?: Record<
    string,
    { count: number; variant?: "default" | "destructive" | "warning" }
  >;
}

// =============================================================================
// DASHBOARD LAYOUT COMPONENT
// =============================================================================

export function DashboardLayout({
  children,
  hospitalName,
  hospitalLogo,
  user,
  notifications,
  moduleBadges,
  itemBadges,
}: DashboardLayoutProps) {
  const activeModuleId = useActiveModule();
  const { open: commandPaletteOpen, setOpen: setCommandPaletteOpen } =
    useCommandPalette();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Load navigation state from localStorage (Requirement 2.9)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(NAVIGATION_STATE_KEY);
      if (stored) {
        const state: NavigationState = JSON.parse(stored);
        setSidebarCollapsed(state.sidebarCollapsed || false);
      }
    } catch {
      // Ignore parse errors
    }
  }, []);

  // Save navigation state to localStorage
  const saveNavigationState = useCallback((state: Partial<NavigationState>) => {
    try {
      const stored = localStorage.getItem(NAVIGATION_STATE_KEY);
      const current: NavigationState = stored
        ? JSON.parse(stored)
        : { lastVisitedModule: "dashboard", sidebarCollapsed: false };
      const updated = { ...current, ...state };
      localStorage.setItem(NAVIGATION_STATE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Update last visited module when it changes
  useEffect(() => {
    saveNavigationState({ lastVisitedModule: activeModuleId });
  }, [activeModuleId, saveNavigationState]);

  // Toggle sidebar collapsed state (exposed for future use)
  const handleToggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const newValue = !prev;
      saveNavigationState({ sidebarCollapsed: newValue });
      return newValue;
    });
  }, [saveNavigationState]);

  // Expose toggle function for potential use by child components
  void handleToggleSidebar;

  return (
    <div className="min-h-screen bg-background">
      {/* Module Bar (Top Navigation) */}
      <ModuleBar
        hospitalName={hospitalName}
        hospitalLogo={hospitalLogo}
        user={user}
        notifications={notifications}
        moduleBadges={moduleBadges}
        onCommandPaletteOpen={() => setCommandPaletteOpen(true)}
      />

      {/* Main Content Area */}
      <div className="flex">
        {/* Context Sidebar (Desktop only) */}
        <div className="hidden sm:block">
          <ContextSidebar
            activeModuleId={activeModuleId}
            itemBadges={itemBadges}
            className={sidebarCollapsed ? "w-0 overflow-hidden" : undefined}
          />
        </div>

        {/* Main Content */}
        <main className="flex-1 p-4 pb-20 sm:pb-4">{children}</main>
      </div>

      {/* Mobile Bottom Tabs */}
      <MobileBottomTabs moduleBadges={moduleBadges} />

      {/* Command Palette */}
      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
      />
    </div>
  );
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Get the last visited module from localStorage
 */
export function getLastVisitedModule(): string {
  if (typeof window === "undefined") return "dashboard";

  try {
    const stored = localStorage.getItem(NAVIGATION_STATE_KEY);
    if (stored) {
      const state: NavigationState = JSON.parse(stored);
      return state.lastVisitedModule || "dashboard";
    }
  } catch {
    // Ignore parse errors
  }

  return "dashboard";
}

/**
 * Clear navigation state from localStorage
 */
export function clearNavigationState(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(NAVIGATION_STATE_KEY);
}
