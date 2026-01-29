/**
 * CTA Section Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

import Link from "next/link";
// MANDATORY: Import UI components from shared package
import { Button } from "@healthai/ui";
// MANDATORY: Import icons from lucide-react
import { ArrowRight } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface CTASectionProps {
  title: string;
  description: string;
  primaryButton: {
    text: string;
    href: string;
    onClick?: () => void;
  };
  secondaryButton?: {
    text: string;
    href: string;
  };
  variant?: "default" | "gradient" | "dark";
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * CTASection Component
 *
 * Purpose: Reusable call-to-action section with customizable buttons
 *
 * Features:
 * - Multiple visual variants (default, gradient, dark)
 * - Primary and optional secondary buttons
 * - Responsive design
 * - Customizable content
 *
 * Usage:
 * ```tsx
 * <CTASection
 *   title="Ready to Transform Your Healthcare Organization?"
 *   description="Schedule a demo to see how HealthAI can help."
 *   primaryButton={{ text: "Request Demo", href: "/contact" }}
 *   variant="gradient"
 * />
 * ```
 */

export function CTASection({
  title,
  description,
  primaryButton,
  secondaryButton,
  variant = "default",
}: CTASectionProps) {
  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Get variant-specific CSS classes
   */
  const variantClasses = {
    default: "bg-white/5 border border-white/10",
    gradient:
      "bg-gradient-to-r from-[#FF6B35]/20 to-[#4ECDC4]/20 border border-[#FF6B35]/30",
    dark: "bg-[#1E3A5F] border border-white/10",
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <section className={`rounded-2xl p-12 ${variantClasses[variant]}`}>
      <div className="max-w-3xl mx-auto text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
          {title}
        </h2>
        <p className="text-xl text-white/70 mb-8">{description}</p>
        <div className="flex gap-4 justify-center flex-wrap">
          {primaryButton.onClick ? (
            <Button
              size="lg"
              className="bg-[#FF6B35] hover:bg-[#E55A2B] text-white font-bold px-8 group"
              onClick={primaryButton.onClick}
            >
              {primaryButton.text}
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          ) : (
            <Link href={primaryButton.href}>
              <Button
                size="lg"
                className="bg-[#FF6B35] hover:bg-[#E55A2B] text-white font-bold px-8 group"
              >
                {primaryButton.text}
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          )}
          {secondaryButton && (
            <Link href={secondaryButton.href}>
              <Button
                size="lg"
                className="bg-transparent border-2 border-white/30 text-white hover:bg-white/10 hover:border-white/50 font-semibold px-8 transition-all"
              >
                {secondaryButton.text}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default CTASection;
