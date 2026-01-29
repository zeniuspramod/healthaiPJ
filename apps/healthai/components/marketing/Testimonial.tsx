/**
 * Testimonial Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

import Image from "next/image";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface TestimonialProps {
  quote: string;
  author: string;
  role: string;
  organization: string;
  photo?: string;
  organizationLogo?: string;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * Testimonial Component
 *
 * Purpose: Display customer testimonial with author information
 *
 * Features:
 * - Quote display with styling
 * - Author information (name, role, organization)
 * - Optional photo and organization logo
 * - Responsive design
 *
 * Usage:
 * ```tsx
 * <Testimonial
 *   quote="HealthAI has transformed how we manage patient care."
 *   author="Dr. Jane Smith"
 *   role="Chief Medical Officer"
 *   organization="City Hospital"
 * />
 * ```
 */
export function Testimonial({
  quote,
  author,
  role,
  organization,
  photo,
  organizationLogo,
}: TestimonialProps) {
  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================
  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 hover:bg-white/10 transition-all">
      {/* Quote */}
      <div className="mb-6">
        <svg
          className="h-8 w-8 text-[#FF6B35] mb-4"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
        </svg>
        <p className="text-white/80 text-lg leading-relaxed italic">{quote}</p>
      </div>

      {/* Author Info */}
      <div className="flex items-center gap-4">
        {photo && (
          <div className="relative w-12 h-12 rounded-full overflow-hidden bg-white/10">
            <Image src={photo} alt={author} fill className="object-cover" />
          </div>
        )}
        <div className="flex-1">
          <p className="text-white font-semibold">{author}</p>
          <p className="text-white/60 text-sm">{role}</p>
          <p className="text-white/50 text-sm">{organization}</p>
        </div>
        {organizationLogo && (
          <div className="relative w-16 h-8">
            <Image
              src={organizationLogo}
              alt={organization}
              fill
              className="object-contain opacity-60"
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default Testimonial;
