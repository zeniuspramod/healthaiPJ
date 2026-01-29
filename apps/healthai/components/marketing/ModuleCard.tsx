/**
 * ModuleCard Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

"use client";

import Link from "next/link";
import { motion } from "framer-motion";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface ModuleCardProps {
  title: string;
  description: string;
  icon?: string;
  link?: string;
  index?: number;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * ModuleCard Component
 *
 * Purpose: Display platform module with title, icon, and description with animations
 *
 * Features:
 * - Icon/emoji support
 * - Hover effects and transitions
 * - Optional link to module details
 * - Scroll-triggered animations
 * - Responsive design
 *
 * Usage:
 * ```tsx
 * <ModuleCard
 *   title="🏥 Smart Hospital"
 *   description="Complete automation for admissions, billing, and resource allocation."
 *   link="/features/hospital"
 *   index={0}
 * />
 * ```
 */
export function ModuleCard({
  title,
  description,
  icon,
  link,
  index = 0,
}: ModuleCardProps) {
  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  const content = (
    <>
      {/* Gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#FF6B35]/0 to-[#4ECDC4]/0 group-hover:from-[#FF6B35]/5 group-hover:to-[#4ECDC4]/5 rounded-lg transition-all duration-300 pointer-events-none" />

      <h4 className="relative text-lg font-semibold text-white mb-2 flex items-center gap-2 group-hover:text-[#4ECDC4] transition-colors duration-300">
        {icon && <span className="text-2xl">{icon}</span>}
        {title}
      </h4>
      <p className="relative text-sm text-white/60 leading-relaxed group-hover:text-white/80 transition-colors duration-300">
        {description}
      </p>
    </>
  );

  const baseClasses =
    "group relative bg-white/5 backdrop-blur-sm border border-white/10 p-6 rounded-lg hover:bg-white/10 hover:border-white/20 transition-all duration-300 hover:shadow-xl";

  if (link) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: 0.5, delay: index * 0.1 }}
        whileHover={{ y: -4, scale: 1.02 }}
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
      whileHover={{ y: -4, scale: 1.02 }}
      className={baseClasses}
    >
      {content}
    </motion.div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default ModuleCard;
