/**
 * FeatureShowcase Component
 *
 * MANDATORY: Follows @healthai/ui component template
 * Design: Scroll-triggered side-by-side layout with alternating image positions
 */

"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
// MANDATORY: Import UI components from shared package
import { Button } from "@healthai/ui";
// MANDATORY: Import icons from lucide-react
import { Play, CheckCircle2, ArrowRight } from "lucide-react";
import { getLoadingStrategy, IMAGE_QUALITY } from "@/lib/image-utils";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface FeatureShowcaseProps {
  id: string;
  title: string;
  description: string;
  benefits: string[];
  screenshot: string;
  demoVideo?: string;
  imagePosition?: "left" | "right";
  stats?: {
    label: string;
    value: string;
  }[];
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * FeatureShowcase Component
 *
 * Purpose: Display feature with scroll-triggered animations and side-by-side layout
 *
 * Features:
 * - Scroll-triggered fade-in animations
 * - Alternating image positions (left/right)
 * - Large screenshot display
 * - Benefits list with checkmarks
 * - Optional demo video link
 * - Optional stats display
 *
 * Usage:
 * ```tsx
 * <FeatureShowcase
 *   id="patient-records"
 *   title="Comprehensive Patient Records"
 *   description="Centralized EHR system..."
 *   benefits={["Benefit 1", "Benefit 2"]}
 *   screenshot="/screenshots/ehr.png"
 *   imagePosition="left"
 * />
 * ```
 */
export function FeatureShowcase({
  id,
  title,
  description,
  benefits,
  screenshot,
  demoVideo,
  imagePosition = "left",
  stats,
}: FeatureShowcaseProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (Required)
  // ==========================================================================

  /**
   * Intersection Observer for scroll-triggered animations
   */
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      {
        threshold: 0.2,
        rootMargin: "0px 0px -100px 0px",
      },
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => {
      if (sectionRef.current) {
        observer.unobserve(sectionRef.current);
      }
    };
  }, []);

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Get animation classes based on visibility and position
   */
  const getAnimationClasses = (side: "image" | "content") => {
    const baseClasses = "transition-all duration-1000 ease-out";

    if (!isVisible) {
      if (side === "image") {
        return `${baseClasses} opacity-0 ${imagePosition === "left" ? "-translate-x-12" : "translate-x-12"}`;
      } else {
        return `${baseClasses} opacity-0 ${imagePosition === "left" ? "translate-x-12" : "-translate-x-12"}`;
      }
    }

    return `${baseClasses} opacity-100 translate-x-0`;
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  const imageContent = (
    <div className={`flex-1 ${getAnimationClasses("image")}`}>
      <div className="relative rounded-2xl overflow-hidden border-2 border-white/10 shadow-2xl">
        <Image
          src={screenshot}
          alt={`${title} screenshot`}
          width={1200}
          height={800}
          quality={IMAGE_QUALITY.high}
          loading="lazy"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 50vw"
          className="w-full h-auto"
        />
        {/* Overlay gradient for depth */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E3A5F]/20 to-transparent pointer-events-none" />
      </div>

      {/* Stats overlay if provided */}
      {stats && stats.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-4">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 text-center"
            >
              <div className="text-2xl sm:text-3xl font-bold text-[#FF6B35] mb-1">
                {stat.value}
              </div>
              <div className="text-xs sm:text-sm text-white/60">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const contentSection = (
    <div
      className={`flex-1 flex flex-col justify-center ${getAnimationClasses("content")}`}
    >
      <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4 sm:mb-6 leading-tight">
        {title}
      </h2>

      <p className="text-lg sm:text-xl text-white/70 mb-6 sm:mb-8 leading-relaxed">
        {description}
      </p>

      {/* Benefits List */}
      <div className="space-y-3 sm:space-y-4 mb-6 sm:mb-8">
        {benefits.map((benefit, index) => (
          <div
            key={index}
            className="flex items-start gap-3 group"
            style={{
              transitionDelay: isVisible ? `${index * 100}ms` : "0ms",
            }}
          >
            <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-[#4ECDC4] flex-shrink-0 mt-1 group-hover:scale-110 transition-transform" />
            <span className="text-white/80 text-base sm:text-lg">
              {benefit}
            </span>
          </div>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4">
        {demoVideo && (
          <a
            href={demoVideo}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto"
          >
            <Button className="w-full sm:w-auto bg-[#FF6B35] hover:bg-[#E55A2B] text-white font-semibold px-6 py-6 text-base sm:text-lg min-h-[48px]">
              <Play className="w-5 h-5 mr-2" />
              Watch Demo
            </Button>
          </a>
        )}
        <Button className="w-full sm:w-auto bg-transparent border-2 border-white/30 text-white hover:bg-white/10 hover:border-white/50 font-semibold px-6 py-6 text-base sm:text-lg transition-all min-h-[48px]">
          Learn More
          <ArrowRight className="w-5 h-5 ml-2" />
        </Button>
      </div>
    </div>
  );

  return (
    <section ref={sectionRef} id={id} className="py-20 scroll-mt-20">
      <div className="container mx-auto px-4">
        <div
          className={`flex flex-col ${imagePosition === "left" ? "lg:flex-row" : "lg:flex-row-reverse"} gap-12 lg:gap-16 items-center`}
        >
          {imageContent}
          {contentSection}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default FeatureShowcase;
