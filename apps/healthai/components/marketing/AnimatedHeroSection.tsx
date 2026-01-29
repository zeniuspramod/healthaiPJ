/**
 * AnimatedHeroSection Component
 *
 * Enhanced hero section with Framer Motion animations and floating elements
 */

"use client";

import Link from "next/link";
import { motion } from "framer-motion";
// MANDATORY: Import UI components from shared package
import { Button } from "@healthai/ui";
// MANDATORY: Import icons from lucide-react
import {
  ArrowRight,
  Brain,
  Shield,
  Award,
  CheckCircle,
  Sparkles,
} from "lucide-react";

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
interface AnimatedHeroSectionProps {
  title: string;
  subtitle: string;
  ctaButtons: CTAButton[];
  trustIndicators?: TrustIndicator[];
}

// ============================================================================
// SECTION 2: ANIMATION VARIANTS
// ============================================================================

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
    },
  },
};

// ============================================================================
// SECTION 3: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * AnimatedHeroSection Component
 *
 * Purpose: Animated hero section with floating elements and smooth transitions
 *
 * Features:
 * - Framer Motion animations
 * - Floating gradient orbs
 * - Staggered content reveal
 * - Hover effects on CTAs
 * - Responsive design
 *
 * Usage:
 * ```tsx
 * <AnimatedHeroSection
 *   title="Transform Healthcare with AI-Powered Intelligence"
 *   subtitle="Unified platform for hospitals, clinics, and diagnostic centers"
 *   ctaButtons={[...]}
 * />
 * ```
 */
export function AnimatedHeroSection({
  title,
  subtitle,
  ctaButtons,
  trustIndicators,
}: AnimatedHeroSectionProps) {
  return (
    <section className="relative py-12 sm:py-16 md:py-20 pb-16 sm:pb-20 md:pb-24 overflow-hidden">
      {/* Animated Gradient Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F] bg-[length:200%_200%] animate-gradient-shift" />

      {/* Floating Gradient Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            y: [0, -20, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
          }}
          className="absolute top-20 left-10 w-72 h-72 bg-[#FF6B35]/10 rounded-full blur-3xl"
        />
        <motion.div
          animate={{
            y: [0, -30, 0],
            x: [0, 10, 0],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
          }}
          className="absolute bottom-20 right-10 w-96 h-96 bg-[#4ECDC4]/10 rounded-full blur-3xl"
        />
        <motion.div
          animate={{
            y: [0, -20, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            delay: 2,
          }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-[#FF6B35]/5 rounded-full blur-2xl"
        />
      </div>

      {/* Content */}
      <motion.div
        className="relative container mx-auto px-4"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <div className="max-w-5xl mx-auto text-center">
          {/* Badge */}
          <motion.div
            variants={itemVariants}
            className="inline-block mb-6 sm:mb-8"
          >
            <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full bg-[#4ECDC4]/10 border border-[#4ECDC4]/20 backdrop-blur-sm hover:bg-[#4ECDC4]/20 transition-all duration-300">
              <Sparkles className="h-4 w-4 text-[#4ECDC4] flex-shrink-0 animate-pulse" />
              <span className="text-xs sm:text-sm text-[#4ECDC4] font-medium">
                Next-Gen AI Healthcare Platform
              </span>
            </div>
          </motion.div>

          {/* Title with Gradient */}
          <motion.h1
            variants={itemVariants}
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight px-4"
          >
            <span className="text-white">Transform Healthcare with </span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B35] via-[#4ECDC4] to-[#FF6B35] bg-[length:200%_auto] animate-gradient-shift">
              AI-Powered Intelligence
            </span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            variants={itemVariants}
            className="text-lg sm:text-xl md:text-2xl text-white/70 mb-12 max-w-3xl mx-auto leading-relaxed px-4"
          >
            {subtitle}
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            variants={itemVariants}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12 px-4"
          >
            {ctaButtons.map((button, index) => (
              <Link key={index} href={button.href} className="w-full sm:w-auto">
                {button.variant === "secondary" ? (
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Button
                      size="lg"
                      className="w-full sm:w-auto bg-transparent border-2 border-white/30 text-white hover:bg-white/10 hover:border-white/50 font-semibold px-8 transition-all min-h-[48px]"
                    >
                      {button.text}
                    </Button>
                  </motion.div>
                ) : (
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Button
                      size="lg"
                      className="w-full sm:w-auto bg-[#FF6B35] hover:bg-[#E55A2B] text-white font-bold px-8 group min-h-[48px] shadow-lg shadow-[#FF6B35]/30 hover:shadow-xl hover:shadow-[#FF6B35]/40 transition-all"
                    >
                      {button.text}
                      <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </motion.div>
                )}
              </Link>
            ))}
          </motion.div>

          {/* Trust Indicators */}
          {trustIndicators && trustIndicators.length > 0 && (
            <motion.div variants={itemVariants} className="mt-16 px-4">
              <p className="text-white/50 text-sm mb-6 uppercase tracking-wider">
                Trusted by Healthcare Organizations
              </p>
              <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-8">
                {trustIndicators.map((indicator, index) => (
                  <motion.div
                    key={index}
                    whileHover={{ scale: 1.1, y: -2 }}
                    className="flex items-center gap-2 text-white/60 hover:text-white/90 transition-colors min-w-[140px] justify-center cursor-default"
                  >
                    <div className="text-[#4ECDC4]">{indicator.icon}</div>
                    <span className="text-sm font-medium">
                      {indicator.text}
                    </span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Floating Dashboard Preview (Optional) */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.6 }}
        className="relative container mx-auto px-4 mt-16"
      >
        <div className="max-w-5xl mx-auto">
          <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl shadow-black/50 backdrop-blur-sm bg-gradient-to-br from-white/5 to-white/10">
            {/* Dashboard Preview Image Placeholder */}
            <div className="aspect-video bg-gradient-to-br from-[#1E3A5F] to-[#2A4A6F] flex items-center justify-center p-8">
              <div className="text-center">
                <Brain className="h-20 w-20 text-[#4ECDC4] mx-auto mb-6 animate-pulse" />
                <h3 className="text-white text-2xl font-bold mb-3">
                  Intelligent Healthcare Dashboard
                </h3>
                <p className="text-white/70 text-lg mb-6 max-w-md mx-auto">
                  Real-time insights, AI-powered analytics, and comprehensive
                  patient management
                </p>
                <div className="flex flex-wrap justify-center gap-4 text-sm text-white/60">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-[#4ECDC4] rounded-full animate-pulse"></div>
                    <span>Live Patient Monitoring</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-[#FF6B35] rounded-full animate-pulse"></div>
                    <span>AI Predictions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-[#4ECDC4] rounded-full animate-pulse"></div>
                    <span>Automated Workflows</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Glow effect */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#FF6B35]/10 via-transparent to-transparent pointer-events-none" />
          </div>
        </div>
      </motion.div>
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
    text: "ISO 27001",
  },
  {
    icon: <CheckCircle className="h-5 w-5" />,
    text: "SOC 2 Type II",
  },
];

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default AnimatedHeroSection;
