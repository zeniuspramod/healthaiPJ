/**
 * @fileoverview Priority Badge Component
 * @module components/technician/priority-badge
 *
 * @description
 * Displays priority level badges for lab orders with color-coded visual indicators.
 * Supports STAT (red with pulsing animation), URGENT (yellow), and ROUTINE (gray) priorities.
 *
 * @requirements
 * - Requirement 18: Priority-based visual design
 *
 * @example
 * ```tsx
 * <PriorityBadge priority="STAT" size="md" />
 * <PriorityBadge priority="URGENT" size="sm" showIcon={false} />
 * ```
 */

"use client";

import React from "react";
import { Badge } from "@healthai/ui";
import { Zap, Clock, TestTube2, type LucideIcon } from "lucide-react";

// Helper function for className merging (inline to avoid import issues)
function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(" ");
}

// ============================================================================
// Types
// ============================================================================

/**
 * Priority level for lab orders
 */
export type Priority = "STAT" | "URGENT" | "ROUTINE";

/**
 * Props for PriorityBadge component
 */
export interface PriorityBadgeProps {
  /** Priority level */
  priority: Priority;
  /** Size variant */
  size?: "sm" | "md" | "lg";
  /** Whether to show icon */
  showIcon?: boolean;
  /** Additional CSS classes */
  className?: string;
}

// ============================================================================
// Priority Configuration
// ============================================================================

/**
 * Priority configuration type
 */
interface PriorityConfig {
  icon: LucideIcon;
  text: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  borderWidth: string;
  animate: boolean;
  ariaLabel: string;
}

/**
 * Priority configuration mapping
 */
const PRIORITY_CONFIG: Record<Priority, PriorityConfig> = {
  STAT: {
    icon: Zap,
    text: "STAT",
    bgColor: "bg-red-100",
    textColor: "text-red-800",
    borderColor: "border-red-600",
    borderWidth: "border-[3px]",
    animate: true,
    ariaLabel: "STAT priority - Immediate attention required",
  },
  URGENT: {
    icon: Clock,
    text: "URGENT",
    bgColor: "bg-yellow-100",
    textColor: "text-yellow-800",
    borderColor: "border-yellow-600",
    borderWidth: "border-[2px]",
    animate: false,
    ariaLabel: "Urgent priority - Process soon",
  },
  ROUTINE: {
    icon: TestTube2,
    text: "ROUTINE",
    bgColor: "bg-gray-100",
    textColor: "text-gray-600",
    borderColor: "border-gray-300",
    borderWidth: "border",
    animate: false,
    ariaLabel: "Routine priority - Standard processing",
  },
};

/**
 * Size configuration mapping
 */
const SIZE_CONFIG = {
  sm: {
    padding: "px-2 py-0.5",
    fontSize: "text-xs",
    iconSize: 12,
  },
  md: {
    padding: "px-3 py-1",
    fontSize: "text-sm",
    iconSize: 14,
  },
  lg: {
    padding: "px-4 py-1.5",
    fontSize: "text-base",
    iconSize: 16,
  },
} as const;

// ============================================================================
// Component
// ============================================================================

/**
 * PriorityBadge Component
 *
 * Displays a color-coded priority badge with optional icon and animation.
 * STAT orders include a pulsing animation to draw attention.
 *
 * @param props - Component props
 * @returns Priority badge element
 */
export function PriorityBadge({
  priority,
  size = "md",
  showIcon = true,
  className,
}: PriorityBadgeProps) {
  // Get configuration with fallback to ROUTINE if priority is invalid
  const config = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.ROUTINE;
  const sizeConfig = SIZE_CONFIG[size] || SIZE_CONFIG.md;
  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      className={cn(
        // Base styles
        "inline-flex items-center gap-1.5 font-semibold",
        // Color styles
        config.bgColor,
        config.textColor,
        config.borderColor,
        config.borderWidth,
        // Size styles
        sizeConfig.padding,
        sizeConfig.fontSize,
        // Animation
        config.animate && "animate-pulse",
        // Custom classes
        className,
      )}
      aria-label={config.ariaLabel}
      role="status"
    >
      {showIcon && (
        <Icon
          size={sizeConfig.iconSize}
          className="flex-shrink-0"
          aria-hidden="true"
        />
      )}
      <span>{config.text}</span>
    </Badge>
  );
}

// ============================================================================
// Exports
// ============================================================================

export default PriorityBadge;
