/**
 * TubeColorIndicator Component
 *
 * MANDATORY: Follows component-template.tsx structure exactly
 *
 * Purpose: Display color-coded tube type indicators for blood collection
 *
 * Features:
 * - Color-coded visual indicators for standard blood collection tubes
 * - Size variants (sm, md, lg) for different contexts
 * - Tooltip with full container name
 * - Accessible with ARIA labels
 * - Responsive design
 */

"use client";

import {
  Badge,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@healthai/ui";
import { TestTube } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 * Define ALL props with proper types
 */
interface TubeColorIndicatorProps {
  /**
   * Container type name (e.g., "EDTA", "Plain", "Gel Separator")
   */
  container: string;

  /**
   * Size variant for the indicator
   * @default 'md'
   */
  size?: "sm" | "md" | "lg";

  /**
   * Additional CSS classes
   */
  className?: string;
}

/**
 * Tube color mapping interface
 */
interface TubeColorMapping {
  color: string;
  bgColor: string;
  borderColor: string;
  label: string;
}

// ============================================================================
// SECTION 2: CONSTANTS (Required)
// ============================================================================

/**
 * Standard blood collection tube color mappings
 * Based on international laboratory standards
 */
const TUBE_COLORS: Record<string, TubeColorMapping> = {
  EDTA: {
    color: "#9333EA", // Purple
    bgColor: "bg-purple-100",
    borderColor: "border-purple-600",
    label: "EDTA (Purple Cap)",
  },
  "Purple top": {
    color: "#9333EA", // Purple
    bgColor: "bg-purple-100",
    borderColor: "border-purple-600",
    label: "EDTA (Purple Cap)",
  },
  Plain: {
    color: "#DC2626", // Red
    bgColor: "bg-red-100",
    borderColor: "border-red-600",
    label: "Plain (Red Cap)",
  },
  "Red top": {
    color: "#DC2626", // Red
    bgColor: "bg-red-100",
    borderColor: "border-red-600",
    label: "Plain (Red Cap)",
  },
  Serum: {
    color: "#DC2626", // Red
    bgColor: "bg-red-100",
    borderColor: "border-red-600",
    label: "Serum (Red Cap)",
  },
  "Serum (Red top)": {
    color: "#DC2626", // Red
    bgColor: "bg-red-100",
    borderColor: "border-red-600",
    label: "Serum (Red Cap)",
  },
  "Gel Separator": {
    color: "#EAB308", // Yellow
    bgColor: "bg-yellow-100",
    borderColor: "border-yellow-600",
    label: "Gel Separator (Yellow Cap)",
  },
  "Yellow top": {
    color: "#EAB308", // Yellow
    bgColor: "bg-yellow-100",
    borderColor: "border-yellow-600",
    label: "Gel Separator (Yellow Cap)",
  },
  Citrate: {
    color: "#3B82F6", // Blue
    bgColor: "bg-blue-100",
    borderColor: "border-blue-600",
    label: "Citrate (Blue Cap)",
  },
  "Blue top": {
    color: "#3B82F6", // Blue
    bgColor: "bg-blue-100",
    borderColor: "border-blue-600",
    label: "Citrate (Blue Cap)",
  },
  Heparin: {
    color: "#10B981", // Green
    bgColor: "bg-green-100",
    borderColor: "border-green-600",
    label: "Heparin (Green Cap)",
  },
  "Green top": {
    color: "#10B981", // Green
    bgColor: "bg-green-100",
    borderColor: "border-green-600",
    label: "Heparin (Green Cap)",
  },
  Fluoride: {
    color: "#6B7280", // Gray
    bgColor: "bg-gray-100",
    borderColor: "border-gray-600",
    label: "Fluoride (Gray Cap)",
  },
  "Gray top": {
    color: "#6B7280", // Gray
    bgColor: "bg-gray-100",
    borderColor: "border-gray-600",
    label: "Fluoride (Gray Cap)",
  },
  ESR: {
    color: "#1F2937", // Black
    bgColor: "bg-gray-900",
    borderColor: "border-gray-900",
    label: "ESR (Black Cap)",
  },
  "Black top": {
    color: "#1F2937", // Black
    bgColor: "bg-gray-900",
    borderColor: "border-gray-900",
    label: "ESR (Black Cap)",
  },
};

/**
 * Default color for unknown container types
 */
const DEFAULT_COLOR: TubeColorMapping = {
  color: "#9CA3AF", // Gray
  bgColor: "bg-gray-100",
  borderColor: "border-gray-400",
  label: "Unknown Container",
};

// ============================================================================
// SECTION 3: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * TubeColorIndicator Component
 *
 * Purpose: Display color-coded tube type indicators for blood collection
 *
 * Features:
 * - Color-coded visual indicators for standard blood collection tubes
 * - Size variants (sm, md, lg) for different contexts
 * - Tooltip with full container name
 * - Accessible with ARIA labels
 * - Responsive design
 *
 * Usage:
 * ```tsx
 * <TubeColorIndicator
 *   container="EDTA"
 *   size="md"
 * />
 * ```
 */
export function TubeColorIndicator({
  container,
  size = "md",
  className = "",
}: TubeColorIndicatorProps) {
  // ==========================================================================
  // SECTION 4: STATE MANAGEMENT (Required)
  // ==========================================================================

  // No state needed for this component

  // ==========================================================================
  // SECTION 5: SIDE EFFECTS (If Needed)
  // ==========================================================================

  // No side effects needed for this component

  // ==========================================================================
  // SECTION 6: EVENT HANDLERS (Required)
  // ==========================================================================

  // No event handlers needed for this component

  // ==========================================================================
  // SECTION 7: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Get tube color mapping for container type
   * Returns default color if container type is not recognized
   */
  const getTubeColor = (containerType: string): TubeColorMapping => {
    // Try exact match first
    const exactMatch = TUBE_COLORS[containerType];
    if (exactMatch) {
      return exactMatch;
    }

    // Try case-insensitive match
    const lowerContainer = containerType.toLowerCase();
    const caseInsensitiveMatch = Object.entries(TUBE_COLORS).find(
      ([key]) => key.toLowerCase() === lowerContainer,
    );
    if (caseInsensitiveMatch) {
      return caseInsensitiveMatch[1];
    }

    // Try partial match for common patterns
    if (lowerContainer.includes("purple") || lowerContainer.includes("edta")) {
      return TUBE_COLORS["EDTA"];
    }
    if (
      lowerContainer.includes("red") ||
      lowerContainer.includes("serum") ||
      lowerContainer.includes("plain")
    ) {
      return TUBE_COLORS["Serum"];
    }
    if (lowerContainer.includes("yellow") || lowerContainer.includes("gel")) {
      return TUBE_COLORS["Gel Separator"];
    }
    if (lowerContainer.includes("blue") || lowerContainer.includes("citrate")) {
      return TUBE_COLORS["Citrate"];
    }
    if (
      lowerContainer.includes("green") ||
      lowerContainer.includes("heparin")
    ) {
      return TUBE_COLORS["Heparin"];
    }
    if (
      lowerContainer.includes("gray") ||
      lowerContainer.includes("fluoride")
    ) {
      return TUBE_COLORS["Fluoride"];
    }
    if (lowerContainer.includes("black") || lowerContainer.includes("esr")) {
      return TUBE_COLORS["ESR"];
    }

    // Log warning and return default
    console.warn(
      `[TubeColorIndicator] Unknown container type: ${containerType}`,
    );
    return DEFAULT_COLOR;
  };

  /**
   * Get size classes based on size variant
   */
  const getSizeClasses = (sizeVariant: "sm" | "md" | "lg"): string => {
    switch (sizeVariant) {
      case "sm":
        return "w-2 h-6";
      case "md":
        return "w-3 h-8";
      case "lg":
        return "w-4 h-10";
      default:
        return "w-3 h-8";
    }
  };

  /**
   * Get badge size variant based on size prop
   */
  const getBadgeSize = (sizeVariant: "sm" | "md" | "lg"): string => {
    switch (sizeVariant) {
      case "sm":
        return "text-xs px-2 py-0.5";
      case "md":
        return "text-sm px-2.5 py-1";
      case "lg":
        return "text-base px-3 py-1.5";
      default:
        return "text-sm px-2.5 py-1";
    }
  };

  // ==========================================================================
  // SECTION 8: RENDER LOGIC (Required)
  // ==========================================================================

  const tubeColor = getTubeColor(container);
  const sizeClasses = getSizeClasses(size);
  const badgeSize = getBadgeSize(size);

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={`flex items-center gap-2 ${className}`}
            role="img"
            aria-label={tubeColor.label}
          >
            {/* Color bar indicator */}
            <div
              className={`${sizeClasses} rounded-sm border-2 ${tubeColor.borderColor}`}
              style={{ backgroundColor: tubeColor.color }}
              aria-hidden="true"
            />

            {/* Badge with container name */}
            <Badge
              variant="outline"
              className={`${badgeSize} ${tubeColor.bgColor} ${tubeColor.borderColor} font-medium`}
            >
              <TestTube className="mr-1 h-3 w-3" aria-hidden="true" />
              {container}
            </Badge>
          </div>
        </TooltipTrigger>

        <TooltipContent>
          <p className="text-sm font-medium">{tubeColor.label}</p>
          <p className="text-xs text-muted-foreground">
            Standard blood collection tube
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// ============================================================================
// SECTION 9: EXPORT (Required)
// ============================================================================

export default TubeColorIndicator;

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [✓] Section 1: Type definitions complete
// [✓] Section 2: Constants defined
// [✓] Section 3: Component definition complete
// [✓] Section 4: State management implemented (none needed)
// [✓] Section 5: Side effects (none needed)
// [✓] Section 6: Event handlers (none needed)
// [✓] Section 7: Helper functions implemented
// [✓] Section 8: Render logic complete
// [✓] Section 9: Export statement
// [✓] Uses @healthai/ui components (Badge, Tooltip)
// [✓] No custom UI components
// [✓] TypeScript strict mode
// [✓] Proper error handling (unknown container types)
// [✓] Accessibility (ARIA labels, role)
// [✓] Responsive design (Tailwind)
// [✓] JSDoc comments complete
