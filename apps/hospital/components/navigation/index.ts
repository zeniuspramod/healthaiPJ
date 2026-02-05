/**
 * Navigation Components
 *
 * Module-based navigation system for the Hospital Portal.
 * Includes ModuleBar, ContextSidebar, CommandPalette, MobileBottomTabs, and DashboardLayout.
 */

// Module Bar
export { ModuleBar, MODULES, getActiveModuleId } from './module-bar'
export type { Module } from './module-bar'

// Context Sidebar
export {
  ContextSidebar,
  MODULE_CONTEXTS,
  useActiveModule,
  getModuleContextItems,
  getModuleContextItemCount,
} from './context-sidebar'
export type { ContextItem, ModuleContext } from './context-sidebar'

// Command Palette
export {
  CommandPalette,
  useCommandPalette,
  searchCommandItems,
} from './command-palette'

// Mobile Bottom Tabs
export { MobileBottomTabs, getMobileModules } from './mobile-bottom-tabs'

// Dashboard Layout
export {
  DashboardLayout,
  getLastVisitedModule,
  clearNavigationState,
} from './dashboard-layout'
