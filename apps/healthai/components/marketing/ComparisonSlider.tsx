/**
 * ComparisonSlider Component
 *
 * MANDATORY: Follows @healthai/ui component template
 * Design: Interactive before/after comparison slider
 */

"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
// MANDATORY: Import icons from lucide-react
import { MoveHorizontal, X, Check } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface ComparisonSliderProps {
  id: string;
  title: string;
  description: string;
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  improvements: {
    before: string;
    after: string;
  }[];
  stats?: {
    metric: string;
    improvement: string;
  }[];
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * ComparisonSlider Component
 *
 * Purpose: Interactive before/after comparison with draggable slider
 *
 * Features:
 * - Draggable slider divider
 * - Before/after image comparison
 * - Improvement metrics
 * - Stats display
 * - Touch and mouse support
 *
 * Usage:
 * ```tsx
 * <ComparisonSlider
 *   id="appointment-scheduling"
 *   title="AI-Powered Scheduling"
 *   description="See the transformation..."
 *   beforeImage="/before.png"
 *   afterImage="/after.png"
 *   improvements={[{before: "Manual", after: "Automated"}]}
 * />
 * ```
 */
export function ComparisonSlider({
  id,
  title,
  description,
  beforeImage,
  afterImage,
  beforeLabel = "Before",
  afterLabel = "After",
  improvements,
  stats,
}: ComparisonSliderProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle slider movement
   */
  const handleMove = (clientX: number) => {
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = (x / rect.width) * 100;

    // Clamp between 0 and 100
    const clampedPercentage = Math.min(Math.max(percentage, 0), 100);
    setSliderPosition(clampedPercentage);
  };

  /**
   * Handle mouse move
   */
  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;
    handleMove(e.clientX);
  };

  /**
   * Handle touch move
   */
  const handleTouchMove = (e: TouchEvent) => {
    if (!isDragging) return;
    handleMove(e.touches[0].clientX);
  };

  /**
   * Handle drag start
   */
  const handleDragStart = () => {
    setIsDragging(true);
  };

  /**
   * Handle drag end
   */
  const handleDragEnd = () => {
    setIsDragging(false);
  };

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (Required)
  // ==========================================================================

  /**
   * Add global event listeners for dragging
   */
  useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleDragEnd);
      window.addEventListener("touchmove", handleTouchMove);
      window.addEventListener("touchend", handleDragEnd);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleDragEnd);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleDragEnd);
    };
  }, [isDragging]);

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <section id={id} className="py-20 scroll-mt-20">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            {title}
          </h2>
          <p className="text-xl text-white/70">{description}</p>
        </div>

        {/* Comparison Slider */}
        <div className="max-w-5xl mx-auto mb-12">
          <div
            ref={containerRef}
            className="relative rounded-2xl overflow-hidden border-2 border-white/10 shadow-2xl cursor-col-resize select-none"
            onMouseDown={handleDragStart}
            onTouchStart={handleDragStart}
          >
            {/* After Image (Full) */}
            <div className="relative w-full aspect-video">
              <Image
                src={afterImage}
                alt={`${title} - ${afterLabel}`}
                fill
                className="object-cover"
                loading="lazy"
              />
              {/* After Label */}
              <div className="absolute top-4 right-4 bg-[#4ECDC4] text-white px-4 py-2 rounded-lg font-semibold shadow-lg">
                {afterLabel}
              </div>
            </div>

            {/* Before Image (Clipped) */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
            >
              <div className="relative w-full h-full">
                <Image
                  src={beforeImage}
                  alt={`${title} - ${beforeLabel}`}
                  fill
                  className="object-cover"
                  loading="lazy"
                />
                {/* Before Label */}
                <div className="absolute top-4 left-4 bg-white/10 backdrop-blur-sm text-white px-4 py-2 rounded-lg font-semibold border border-white/20">
                  {beforeLabel}
                </div>
              </div>
            </div>

            {/* Slider Handle */}
            <div
              className="absolute top-0 bottom-0 w-1 bg-white cursor-col-resize"
              style={{ left: `${sliderPosition}%` }}
            >
              {/* Handle Circle */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-white rounded-full shadow-xl flex items-center justify-center">
                <MoveHorizontal className="w-6 h-6 text-[#1E3A5F]" />
              </div>
            </div>
          </div>

          {/* Instruction */}
          <p className="text-center text-white/50 text-sm mt-4">
            ← Drag the slider to compare →
          </p>
        </div>

        {/* Improvements Grid */}
        <div className="max-w-5xl mx-auto mb-12">
          <div className="grid md:grid-cols-2 gap-6">
            {improvements.map((improvement, index) => (
              <div
                key={index}
                className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6"
              >
                <div className="grid grid-cols-2 gap-4">
                  {/* Before */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <X className="w-5 h-5 text-red-400" />
                      <span className="text-sm font-semibold text-white/60">
                        Before
                      </span>
                    </div>
                    <p className="text-white/80">{improvement.before}</p>
                  </div>

                  {/* After */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Check className="w-5 h-5 text-[#4ECDC4]" />
                      <span className="text-sm font-semibold text-[#4ECDC4]">
                        After
                      </span>
                    </div>
                    <p className="text-white">{improvement.after}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stats */}
        {stats && stats.length > 0 && (
          <div className="max-w-5xl mx-auto">
            <div className="grid md:grid-cols-3 gap-6">
              {stats.map((stat, index) => (
                <div
                  key={index}
                  className="bg-gradient-to-br from-[#FF6B35]/20 to-[#FF6B35]/5 backdrop-blur-sm border border-[#FF6B35]/30 rounded-xl p-6 text-center"
                >
                  <div className="text-4xl font-bold text-[#FF6B35] mb-2">
                    {stat.improvement}
                  </div>
                  <div className="text-white/70">{stat.metric}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default ComparisonSlider;
