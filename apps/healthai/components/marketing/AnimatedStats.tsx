/**
 * AnimatedStats Component
 *
 * Animated statistics section with counting numbers
 */

"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Building2, Users, Clock, HeadphonesIcon } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

interface Stat {
  icon: React.ReactNode;
  value: number;
  suffix: string;
  label: string;
  color: string;
}

interface AnimatedStatsProps {
  sectionTitle?: string;
  sectionSubtitle?: string;
}

// ============================================================================
// SECTION 2: STATS DATA
// ============================================================================

const stats: Stat[] = [
  {
    icon: <Building2 className="h-8 w-8" />,
    value: 500,
    suffix: "+",
    label: "Healthcare Organizations",
    color: "#FF6B35",
  },
  {
    icon: <Users className="h-8 w-8" />,
    value: 50000,
    suffix: "+",
    label: "Patients Served Daily",
    color: "#4ECDC4",
  },
  {
    icon: <Clock className="h-8 w-8" />,
    value: 99.9,
    suffix: "%",
    label: "Platform Uptime",
    color: "#FF6B35",
  },
  {
    icon: <HeadphonesIcon className="h-8 w-8" />,
    value: 24,
    suffix: "/7",
    label: "Support Available",
    color: "#4ECDC4",
  },
];

// ============================================================================
// SECTION 3: COUNTER HOOK
// ============================================================================

function useCounter(
  end: number,
  duration: number = 2000,
  shouldStart: boolean = false,
) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!shouldStart) return;

    let startTime: number;
    let animationFrame: number;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);

      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      setCount(Math.floor(easeOutQuart * end));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        setCount(end);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrame);
  }, [end, duration, shouldStart]);

  return count;
}

// ============================================================================
// SECTION 4: STAT CARD COMPONENT
// ============================================================================

function StatCard({ stat, index }: { stat: Stat; index: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const count = useCounter(stat.value, 2000, isInView);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.6, delay: index * 0.1 }}
      className="text-center group"
    >
      {/* Icon */}
      <motion.div
        className="inline-flex items-center justify-center mb-4"
        style={{ color: stat.color }}
        whileHover={{ scale: 1.1, rotate: 5 }}
        transition={{ type: "spring", stiffness: 300 }}
      >
        <div className="p-4 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 group-hover:bg-white/10 group-hover:border-white/20 transition-all duration-300">
          {stat.icon}
        </div>
      </motion.div>

      {/* Number */}
      <div className="text-5xl md:text-6xl font-bold text-white mb-2">
        {count === stat.value ? (
          <span>
            {stat.value.toLocaleString()}
            <span style={{ color: stat.color }}>{stat.suffix}</span>
          </span>
        ) : (
          <span>{count.toLocaleString()}</span>
        )}
      </div>

      {/* Label */}
      <div className="text-white/70 text-sm md:text-base font-medium">
        {stat.label}
      </div>
    </motion.div>
  );
}

// ============================================================================
// SECTION 5: MAIN COMPONENT
// ============================================================================

/**
 * AnimatedStats Component
 *
 * Purpose: Display key metrics with animated counters
 *
 * Features:
 * - Animated number counting
 * - Scroll-triggered animations
 * - Icon animations on hover
 * - Responsive grid layout
 *
 * Usage:
 * ```tsx
 * <AnimatedStats
 *   sectionTitle="Trusted Worldwide"
 *   sectionSubtitle="Join thousands of healthcare professionals"
 * />
 * ```
 */
export function AnimatedStats({
  sectionTitle = "Trusted by Healthcare Professionals Worldwide",
  sectionSubtitle = "Join thousands of organizations delivering better care",
}: AnimatedStatsProps) {
  return (
    <section className="py-16 md:py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#1E3A5F]/30 to-transparent" />

      <div className="relative container mx-auto px-4">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4">
            {sectionTitle}
          </h2>
          <p className="text-lg md:text-xl text-white/70 max-w-2xl mx-auto">
            {sectionSubtitle}
          </p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
          {stats.map((stat, index) => (
            <StatCard key={index} stat={stat} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default AnimatedStats;
