/**
 * Module Gate Component
 * Location: apps/hospital/components/shared/module-gate.tsx
 * Requirements: 14.2, 14.3
 *
 * PURPOSE: Conditionally render children based on module access
 * Shows loading skeleton while permissions are loading
 * Renders fallback (or nothing) if module access denied
 *
 * USAGE:
 * <ModuleGate module="billing" fallback={<NoAccess />}>
 *   <BillingDashboard />
 * </ModuleGate>
 */

"use client";

import { type ReactNode } from "react";
import { Skeleton } from "@healthai/ui";
import { usePermissions } from "@/lib/hooks";

// ============================================================================
// TYPES
// ============================================================================

interface ModuleGateProps {
  /** Module name to check access for (e.g., 'billing', 'patients', 'staff') */
  module: string;
  /** Content to render when module access is granted */
  children: ReactNode;
  /** Optional content to render when module access is denied */
  fallback?: ReactNode;
  /** Optional custom loading component */
  loadingFallback?: ReactNode;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_SKELETON_WIDTH = "w-full";
const DEFAULT_SKELETON_HEIGHT = "h-32";

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * Conditionally renders children based on module access
 *
 * @param module - Module name to check access for
 * @param children - Content to render if module access granted
 * @param fallback - Optional content to render if module access denied
 * @param loadingFallback - Optional custom loading component
 */
export function ModuleGate({
  module,
  children,
  fallback = null,
  loadingFallback,
}: ModuleGateProps): ReactNode {
  const { modules, isLoading } = usePermissions();

  // Show loading state
  if (isLoading) {
    return loadingFallback ?? <DefaultLoadingSkeleton />;
  }

  // Check module access
  const canAccess = modules[module]?.canAccess ?? false;

  // Render children if access granted, fallback otherwise
  return canAccess ? children : fallback;
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

function DefaultLoadingSkeleton(): ReactNode {
  return (
    <Skeleton
      className={`${DEFAULT_SKELETON_WIDTH} ${DEFAULT_SKELETON_HEIGHT}`}
    />
  );
}
