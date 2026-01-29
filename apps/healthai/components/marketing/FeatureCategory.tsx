/**
 * FeatureCategory Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
// MANDATORY: Import icons from lucide-react
import { ChevronDown, ChevronUp } from "lucide-react";

// Lazy load DetailedFeature component for better performance
const DetailedFeature = dynamic(() => import("./DetailedFeature"), {
  loading: () => (
    <div className="bg-white/5 border border-white/10 rounded-xl p-6 animate-pulse h-64" />
  ),
});

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Detailed feature interface
 */
export interface DetailedFeature {
  id: string;
  title: string;
  description: string;
  benefits: string[];
  screenshot?: string;
  demoVideo?: string;
  useCases: string[];
}

/**
 * Component props interface
 */
interface FeatureCategoryProps {
  category: string;
  icon: React.ReactNode;
  features: DetailedFeature[];
  defaultExpanded?: boolean;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * FeatureCategory Component
 *
 * Purpose: Display a category of features with expandable sections
 *
 * Features:
 * - Collapsible category sections
 * - Icon support
 * - Multiple features per category
 * - Smooth animations
 * - Lazy loading of feature details
 *
 * Usage:
 * ```tsx
 * <FeatureCategory
 *   category="EHR/EMR System"
 *   icon={<Database className="w-6 h-6" />}
 *   features={ehrFeatures}
 *   defaultExpanded={true}
 * />
 * ```
 */
export function FeatureCategory({
  category,
  icon,
  features,
  defaultExpanded = false,
}: FeatureCategoryProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle category toggle
   */
  const handleToggle = () => {
    setIsExpanded(!isExpanded);
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <div className="mb-8">
      {/* Category Header */}
      <button
        onClick={handleToggle}
        className="w-full flex items-center justify-between p-6 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all"
      >
        <div className="flex items-center gap-4">
          <div className="bg-[#FF6B35]/10 w-12 h-12 rounded-xl flex items-center justify-center">
            {icon}
          </div>
          <h2 className="text-2xl font-bold text-white">{category}</h2>
        </div>
        {isExpanded ? (
          <ChevronUp className="w-6 h-6 text-white/60" />
        ) : (
          <ChevronDown className="w-6 h-6 text-white/60" />
        )}
      </button>

      {/* Features List */}
      {isExpanded && (
        <div className="mt-4 space-y-6">
          {features.map((feature) => (
            <div key={feature.id} id={feature.id}>
              <DetailedFeature
                title={feature.title}
                description={feature.description}
                benefits={feature.benefits}
                screenshot={feature.screenshot}
                demoVideo={feature.demoVideo}
                useCases={feature.useCases}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default FeatureCategory;
