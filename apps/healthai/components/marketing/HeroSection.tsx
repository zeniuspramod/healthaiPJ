/**
 * HeroSection Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

import Link from "next/link";
import Image from "next/image";
// MANDATORY: Import UI components from shared package
import { Button } from "@healthai/ui";
// MANDATORY: Import icons from lucide-react
import { ArrowRight, Brain, Shield, Award, CheckCircle } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * CTA Button interface
 */
interface CTAButton {
  text: string;
  href: string;
  variant?: "primary" | "secondary";
}

/**
 * Trust indicator interface
 */
interface TrustIndicator {
  icon: React.ReactNode;
  text: string;
}

/**
 * Component props interface
 */
interface HeroSectionProps {
  title: string;
  subtitle: string;
  ctaButtons: CTAButton[];
  backgroundImage?: string;
  trustIndicators?: TrustIndicator[];
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * HeroSection Component
 *
 * Purpose: Main hero section with value proposition and CTAs
 *
 * Features:
 * - Compelling headline and subtitle
 * - Multiple CTA buttons
 * - Gradient background matching brand colors
 * - Trust indicators (logos, certifications)
 * - Responsive design
 *
 * Usage:
 * ```tsx
 * <HeroSection
 *   title="The Future of AI in Healthcare"
 *   subtitle="Transform your healthcare organization with AI-powered unified care"
 *   ctaButtons={[
 *     { text: "Request Demo", href: "/contact", variant: "primary" },
 *     { text: "Learn More", href: "/features", variant: "secondary" }
 *   ]}
 * />
 * ```
 */
export function HeroSection({
  title,
  subtitle,
  ctaButtons,
  backgroundImage,
  trustIndicators,
}: HeroSectionProps) {
  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <section className="relative py-12 sm:py-16 md:py-20 pb-16 sm:pb-20 md:pb-24 overflow-hidden">
      {/* Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]" />

      {/* Optional Background Image */}
      {backgroundImage && (
        <div className="absolute inset-0 opacity-10">
          <Image
            src={backgroundImage}
            alt="Background"
            fill
            className="object-cover"
            priority
          />
        </div>
      )}

      {/* Content */}
      <div className="relative container mx-auto px-4">
        <div className="max-w-5xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full bg-[#4ECDC4]/10 border border-[#4ECDC4]/20 mb-6 sm:mb-8">
            <Brain className="h-4 w-4 text-[#4ECDC4] flex-shrink-0" />
            <span className="text-xs sm:text-sm text-[#4ECDC4] font-medium">
              Next-Gen AI Healthcare Platform
            </span>
          </div>

          {/* Title */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight px-4">
            {title}
          </h1>

          {/* Subtitle */}
          <p className="text-lg sm:text-xl md:text-2xl text-white/70 mb-12 max-w-3xl mx-auto leading-relaxed px-4">
            {subtitle}
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12 px-4">
            {ctaButtons.map((button, index) => (
              <Link key={index} href={button.href} className="w-full sm:w-auto">
                {button.variant === "secondary" ? (
                  <Button
                    size="lg"
                    className="w-full sm:w-auto bg-transparent border-2 border-white/30 text-white hover:bg-white/10 hover:border-white/50 font-semibold px-8 transition-all min-h-[48px]"
                  >
                    {button.text}
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    className="w-full sm:w-auto bg-[#FF6B35] hover:bg-[#E55A2B] text-white font-bold px-8 group min-h-[48px]"
                  >
                    {button.text}
                    <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                )}
              </Link>
            ))}
          </div>

          {/* Trust Indicators */}
          {trustIndicators && trustIndicators.length > 0 && (
            <div className="mt-16 px-4">
              <p className="text-white/50 text-sm mb-6 uppercase tracking-wider">
                Trusted by Healthcare Organizations
              </p>
              <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-8">
                {trustIndicators.map((indicator, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 text-white/60 hover:text-white/80 transition-colors min-w-[140px] justify-center"
                  >
                    {indicator.icon}
                    <span className="text-sm font-medium">
                      {indicator.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Default trust indicators for common use
 */
export const defaultTrustIndicators: TrustIndicator[] = [
  {
    icon: <Shield className="h-5 w-5" />,
    text: "HIPAA Compliant",
  },
  {
    icon: <Award className="h-5 w-5" />,
    text: "ISO 27001 Certified",
  },
  {
    icon: <CheckCircle className="h-5 w-5" />,
    text: "GDPR Ready",
  },
];

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default HeroSection;
