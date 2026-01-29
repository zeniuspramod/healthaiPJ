/**
 * DetailedFeature Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

import Image from "next/image";
// MANDATORY: Import icons from lucide-react
import { Play } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface DetailedFeatureProps {
  title: string;
  description: string;
  benefits: string[];
  screenshot?: string;
  demoVideo?: string;
  useCases: string[];
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * DetailedFeature Component
 *
 * Purpose: Display a single feature with comprehensive details
 *
 * Features:
 * - Title and description
 * - Benefits list
 * - Use cases
 * - Optional screenshot
 * - Optional demo video
 *
 * Usage:
 * ```tsx
 * <DetailedFeature
 *   title="Patient Records Management"
 *   description="Comprehensive patient record system..."
 *   benefits={["Centralized records", "Quick access"]}
 *   useCases={["Hospital admissions", "Clinic visits"]}
 *   screenshot="/screenshots/ehr.png"
 * />
 * ```
 */
export function DetailedFeature({
  title,
  description,
  benefits,
  screenshot,
  demoVideo,
  useCases,
}: DetailedFeatureProps) {
  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-sm">
      <h3 className="text-2xl font-bold text-white mb-4">{title}</h3>
      <p className="text-white/70 text-lg mb-6">{description}</p>

      {/* Media Section */}
      {(screenshot || demoVideo) && (
        <div className="mb-6">
          {screenshot && (
            <div className="relative rounded-xl overflow-hidden border border-white/10">
              <Image
                src={screenshot}
                alt={`${title} screenshot`}
                width={1200}
                height={800}
                className="w-full h-auto"
                loading="lazy"
              />
            </div>
          )}

          {demoVideo && (
            <div className="mt-4">
              <a
                href={demoVideo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#FF6B35] hover:bg-[#E55A2B] text-white rounded-lg transition-colors font-medium"
              >
                <Play className="w-5 h-5" />
                Watch Demo Video
              </a>
            </div>
          )}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Benefits */}
        {benefits.length > 0 && (
          <div>
            <h4 className="text-lg font-semibold text-[#4ECDC4] mb-3">
              Key Benefits
            </h4>
            <ul className="space-y-2">
              {benefits.map((benefit, index) => (
                <li
                  key={index}
                  className="text-white/70 flex items-start gap-2"
                >
                  <span className="text-[#4ECDC4] font-bold mt-1">✓</span>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Use Cases */}
        {useCases.length > 0 && (
          <div>
            <h4 className="text-lg font-semibold text-[#FF6B35] mb-3">
              Use Cases
            </h4>
            <ul className="space-y-2">
              {useCases.map((useCase, index) => (
                <li
                  key={index}
                  className="text-white/70 flex items-start gap-2"
                >
                  <span className="text-[#FF6B35] font-bold mt-1">→</span>
                  <span>{useCase}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default DetailedFeature;
