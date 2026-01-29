/**
 * FeatureCard Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  link?: string;
  variant?: "default" | "highlighted";
  index?: number;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * FeatureCard Component
 *
 * Purpose: Display feature with icon, title, and description with animations
 *
 * Features:
 * - Icon support with hover animations
 * - Optional link
 * - Multiple variants (default, highlighted)
 * - Smooth hover effects
 * - Stagger animations
 *
 * Usage:
 * ```tsx
 * <FeatureCard
 *   icon={<Database className="w-8 h-8 text-[#FF6B35]" />}
 *   title="Comprehensive EHR"
 *   description="Centralized patient records with AI-driven insights."
 *   link="/features/ehr"
 *   index={0}
 * />
 * ```
 */
export function FeatureCard({
  icon,
  title,
  description,
  link,
  variant = "default",
  index = 0,
}: FeatureCardProps) {
  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Get variant-specific CSS classes
   */
  const variantClasses = {
    default:
      "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20",
    highlighted:
      "bg-[#FF6B35]/10 border-[#FF6B35]/30 hover:bg-[#FF6B35]/20 hover:border-[#FF6B35]/50",
  };

  const baseClasses = `group relative backdrop-blur-sm border rounded-2xl p-8 transition-all duration-300 hover:shadow-2xl h-full flex flex-col ${variantClasses[variant]}`;

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  const content = (
    <>
      {/* Gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#FF6B35]/0 to-[#4ECDC4]/0 group-hover:from-[#FF6B35]/10 group-hover:to-[#4ECDC4]/10 rounded-2xl transition-all duration-300 pointer-events-none" />

      {/* Icon with animation */}
      <motion.div
        className="relative bg-[#FF6B35]/10 w-14 h-14 rounded-xl flex items-center justify-center mb-6 group-hover:bg-[#FF6B35]/20 transition-colors duration-300"
        whileHover={{ scale: 1.1, rotate: 5 }}
        transition={{ type: "spring", stiffness: 300 }}
      >
        {icon}
      </motion.div>

      {/* Title */}
      <h3 className="relative text-xl font-semibold text-white mb-3 group-hover:text-[#4ECDC4] transition-colors duration-300">
        {title}
      </h3>

      {/* Description */}
      <p className="relative text-white/60 leading-relaxed text-sm mb-4 group-hover:text-white/80 transition-colors duration-300 flex-grow">
        {description}
      </p>

      {/* Arrow that slides in on hover */}
      {link && (
        <div className="relative flex items-center text-[#4ECDC4] opacity-0 group-hover:opacity-100 group-hover:translate-x-2 transition-all duration-300">
          <span className="text-sm font-medium">Learn more</span>
          <ArrowRight className="ml-2 h-4 w-4" />
        </div>
      )}
    </>
  );

  if (link) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: 0.5, delay: index * 0.1 }}
        whileHover={{ y: -8 }}
      >
        <Link href={link} className={baseClasses}>
          {content}
        </Link>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      whileHover={{ y: -8 }}
      className={baseClasses}
    >
      {content}
    </motion.div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default FeatureCard;
