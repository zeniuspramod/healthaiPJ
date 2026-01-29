/**
 * PricingTier Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

import Link from "next/link";
// MANDATORY: Import UI components from shared package
import { Button } from "@healthai/ui";
// MANDATORY: Import icons from lucide-react
import { Check, ArrowRight } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface PricingTierProps {
  name: string;
  description: string;
  price: string | number;
  currency: string;
  billingPeriod?: string;
  features: string[];
  highlighted?: boolean;
  ctaText?: string;
  ctaHref?: string;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * PricingTier Component
 *
 * Purpose: Display a pricing tier with features and CTA
 *
 * Features:
 * - Highlighted/recommended variant
 * - Feature list with checkmarks
 * - Flexible pricing display
 * - CTA button
 *
 * Usage:
 * ```tsx
 * <PricingTier
 *   name="Professional"
 *   description="For growing organizations"
 *   price={49999}
 *   currency="INR"
 *   features={["Feature 1", "Feature 2"]}
 *   highlighted={true}
 * />
 * ```
 */
export function PricingTier({
  name,
  description,
  price,
  currency,
  billingPeriod = "month",
  features,
  highlighted = false,
  ctaText = "Get Started",
  ctaHref = "/contact",
}: PricingTierProps) {
  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Format price with currency
   */
  const formatPrice = () => {
    if (typeof price === "string") {
      return price;
    }

    if (currency === "INR") {
      return `₹${price.toLocaleString("en-IN")}`;
    } else {
      return `$${price.toLocaleString("en-US")}`;
    }
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <div
      className={`relative bg-white/5 backdrop-blur-sm border rounded-2xl p-8 transition-all hover:scale-105 ${
        highlighted
          ? "border-[#FF6B35] ring-2 ring-[#FF6B35]/20 scale-105"
          : "border-white/10 hover:border-white/20"
      }`}
    >
      {/* Recommended Badge */}
      {highlighted && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2">
          <div className="bg-gradient-to-r from-[#FF6B35] to-[#E55A2B] text-white text-sm font-bold px-4 py-1.5 rounded-full shadow-lg">
            Most Popular
          </div>
        </div>
      )}

      {/* Tier Name */}
      <h3 className="text-2xl font-bold text-white mb-2">{name}</h3>

      {/* Description */}
      <p className="text-white/60 text-sm mb-6 min-h-[40px]">{description}</p>

      {/* Price */}
      <div className="mb-6">
        <div className="flex items-baseline gap-2">
          <span className="text-5xl font-bold text-white">{formatPrice()}</span>
          {typeof price === "number" && (
            <span className="text-white/60 text-sm">/{billingPeriod}</span>
          )}
        </div>
        {typeof price === "string" && price === "Custom" && (
          <p className="text-white/60 text-sm mt-2">Contact us for pricing</p>
        )}
      </div>

      {/* Features List */}
      <ul className="space-y-3 mb-8 min-h-[280px]">
        {features.map((feature, index) => (
          <li
            key={index}
            className="flex items-start gap-3 text-white/80 text-sm"
          >
            <Check className="h-5 w-5 text-[#4ECDC4] flex-shrink-0 mt-0.5" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      {/* CTA Button */}
      <Link href={ctaHref} className="block">
        <Button
          className={`w-full font-semibold transition-all ${
            highlighted
              ? "bg-[#FF6B35] hover:bg-[#E55A2B] text-white"
              : "bg-transparent border-2 border-white/30 text-white hover:bg-white/10 hover:border-white/50"
          }`}
        >
          {ctaText}
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </Link>
    </div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default PricingTier;
