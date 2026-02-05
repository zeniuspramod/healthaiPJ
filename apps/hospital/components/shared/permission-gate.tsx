/**
 * Permission Gate Component
 * Location: apps/hospital/components/shared/permission-gate.tsx
 * Requirements: 14.1, 14.3
 *
 * PURPOSE: Conditionally render children based on user permissions
 * Shows loading skeleton while permissions are loading
 * Renders fallback (or nothing) if permission denied
 *
 * USAGE:
 * <PermissionGate permission="staff:create" fallback={<Disabled />}>
 *   <Button>Add Staff</Button>
 * </PermissionGate>
 */

"use client";

import { type ReactNode } from "react";
import { Skeleton } from "@healthai/ui";
import { usePermissions } from "@/lib/hooks";

// ============================================================================
// TYPES
// ============================================================================

interface PermissionGateProps {
  /** Permission string to check (e.g., 'staff:create', 'patient:read') */
  permission: string;
  /** Content to render when permission is granted */
  children: ReactNode;
  /** Optional content to render when permission is denied */
  fallback?: ReactNode;
  /** Optional custom loading component */
  loadingFallback?: ReactNode;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_SKELETON_WIDTH = "w-24";
const DEFAULT_SKELETON_HEIGHT = "h-9";

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * Conditionally renders children based on user permission
 *
 * @param permission - Permission string to check
 * @param children - Content to render if permission granted
 * @param fallback - Optional content to render if permission denied
 * @param loadingFallback - Optional custom loading component
 */
export function PermissionGate({
  permission,
  children,
  fallback = null,
  loadingFallback,
}: PermissionGateProps): ReactNode {
  const { permissions, isLoading } = usePermissions();

  // Show loading state
  if (isLoading) {
    return loadingFallback ?? <DefaultLoadingSkeleton />;
  }

  // Check permission
  const hasPermission = permissions.includes(permission);

  // Render children if permitted, fallback otherwise
  return hasPermission ? children : fallback;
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
