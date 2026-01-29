/**
 * TrustBanner Component
 *
 * Animated logo carousel with certifications
 */

"use client";

import { motion } from "framer-motion";
import { Shield, Award, CheckCircle, Lock, Globe, Zap } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

interface TrustItem {
  icon: React.ReactNode;
  label: string;
}

interface TrustBannerProps {
  title?: string;
}

// ============================================================================
// SECTION 2: TRUST ITEMS DATA
// ============================================================================

const trustItems: TrustItem[] = [
  { icon: <Shield className="h-6 w-6" />, label: "HIPAA Compliant" },
  { icon: <Award className="h-6 w-6" />, label: "ISO 27001 Certified" },
  { icon: <CheckCircle className="h-6 w-6" />, label: "SOC 2 Type II" },
  { icon: <Lock className="h-6 w-6" />, label: "GDPR Ready" },
  { icon: <Globe className="h-6 w-6" />, label: "99.9% Uptime SLA" },
  { icon: <Zap className="h-6 w-6" />, label: "24/7 Support" },
];

// ============================================================================
// SECTION 3: MAIN COMPONENT
// ============================================================================

/**
 * TrustBanner Component
 *
 * Purpose: Display trust indicators and certifications
 *
 * Features:
 * - Animated scroll effect
 * - Hover interactions
 * - Responsive design
 * - Infinite loop
 *
 * Usage:
 * ```tsx
 * <TrustBanner title="Trusted by Leading Healthcare Organizations" />
 * ```
 */
export function TrustBanner({
  title = "Trusted by Leading Healthcare Organizations",
}: TrustBannerProps) {
  // Duplicate items for seamless infinite scroll
  const duplicatedItems = [...trustItems, ...trustItems];

  return (
    <section className="py-12 md:py-16 relative overflow-hidden border-y border-white/10">
      {/* Background */}
      <div className="absolute inset-0 bg-white/5 backdrop-blur-sm" />

      <div className="relative container mx-auto px-4">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <p className="text-white/50 text-sm uppercase tracking-wider font-medium">
            {title}
          </p>
        </motion.div>

        {/* Scrolling Container */}
        <div className="relative">
          {/* Gradient Overlays */}
          <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-[#1E3A5F] to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-[#1E3A5F] to-transparent z-10 pointer-events-none" />

          {/* Scrolling Items */}
          <div className="overflow-hidden">
            <motion.div
              className="flex gap-8 md:gap-12"
              animate={{
                x: [0, -50 * trustItems.length * 8], // Adjust based on item width
              }}
              transition={{
                x: {
                  repeat: Infinity,
                  repeatType: "loop",
                  duration: 30,
                  ease: "linear",
                },
              }}
            >
              {duplicatedItems.map((item, index) => (
                <motion.div
                  key={index}
                  className="flex-shrink-0 flex items-center gap-3 px-6 py-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-300 cursor-default group"
                  whileHover={{ scale: 1.05, y: -2 }}
                >
                  <div className="text-[#4ECDC4] group-hover:text-[#FF6B35] transition-colors duration-300">
                    {item.icon}
                  </div>
                  <span className="text-white/80 font-medium text-sm whitespace-nowrap group-hover:text-white transition-colors duration-300">
                    {item.label}
                  </span>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default TrustBanner;
