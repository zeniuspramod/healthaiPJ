/**
 * TestimonialsSection Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

import { Testimonial } from "./Testimonial";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Testimonial data interface
 */
interface TestimonialData {
  quote: string;
  author: string;
  role: string;
  organization: string;
  photo?: string;
  organizationLogo?: string;
}

/**
 * Component props interface
 */
interface TestimonialsSectionProps {
  sectionTitle?: string;
  sectionSubtitle?: string;
  testimonials?: TestimonialData[];
  layout?: "grid" | "carousel";
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * Default testimonials configuration
 */
const defaultTestimonials: TestimonialData[] = [
  {
    quote:
      "HealthAI has transformed how we manage patient care. The AI-powered scheduling reduced our no-shows by 40% in just three months.",
    author: "Dr. Rajesh Kumar",
    role: "Chief Medical Officer",
    organization: "City General Hospital",
  },
  {
    quote:
      "The integrated EHR and telehealth platform made it seamless to transition to hybrid care. Our patient satisfaction scores have never been higher.",
    author: "Dr. Priya Sharma",
    role: "Medical Director",
    organization: "HealthCare Plus Clinic",
  },
  {
    quote:
      "The diagnostic LIMS integration has streamlined our lab operations. Sample tracking and result delivery are now completely automated.",
    author: "Dr. Amit Patel",
    role: "Laboratory Director",
    organization: "Advanced Diagnostics Center",
  },
  {
    quote:
      "Campaign management tools helped us reach more patients. We saw a 60% increase in health screening participation within the first quarter.",
    author: "Ms. Sneha Reddy",
    role: "Operations Manager",
    organization: "Wellness Hospital Group",
  },
  {
    quote:
      "The multi-channel communication system keeps our patients engaged. Automated reminders via WhatsApp and SMS have been game-changing.",
    author: "Dr. Vikram Singh",
    role: "Practice Owner",
    organization: "Family Care Medical Center",
  },
  {
    quote:
      "Implementation was smooth and the support team was exceptional. We were up and running in less than two weeks with minimal disruption.",
    author: "Mr. Arjun Mehta",
    role: "IT Director",
    organization: "Metro Hospital Network",
  },
];

/**
 * TestimonialsSection Component
 *
 * Purpose: Display customer testimonials in grid or carousel layout
 *
 * Features:
 * - Grid layout for multiple testimonials
 * - Optional carousel layout (future enhancement)
 * - Customer logos and photos
 * - Responsive design (1 col mobile, 2 cols tablet, 3 cols desktop)
 *
 * Usage:
 * ```tsx
 * <TestimonialsSection
 *   sectionTitle="What Our Customers Say"
 *   sectionSubtitle="Trusted by healthcare organizations worldwide"
 *   layout="grid"
 * />
 * ```
 */
export function TestimonialsSection({
  sectionTitle = "What Our Customers Say",
  sectionSubtitle = "Trusted by healthcare organizations worldwide",
  testimonials = defaultTestimonials,
  layout = "grid",
}: TestimonialsSectionProps) {
  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            {sectionTitle}
          </h2>
          <p className="text-xl text-white/70 max-w-2xl mx-auto">
            {sectionSubtitle}
          </p>
        </div>

        {/* Testimonials Grid */}
        {layout === "grid" && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
            {testimonials.map((testimonial, index) => (
              <Testimonial
                key={index}
                quote={testimonial.quote}
                author={testimonial.author}
                role={testimonial.role}
                organization={testimonial.organization}
                photo={testimonial.photo}
                organizationLogo={testimonial.organizationLogo}
              />
            ))}
          </div>
        )}

        {/* Carousel Layout - Future Enhancement */}
        {layout === "carousel" && (
          <div className="max-w-4xl mx-auto">
            <p className="text-white/50 text-center">
              Carousel layout coming soon. Using grid layout for now.
            </p>
            <div className="grid md:grid-cols-2 gap-8 mt-8">
              {testimonials.slice(0, 2).map((testimonial, index) => (
                <Testimonial
                  key={index}
                  quote={testimonial.quote}
                  author={testimonial.author}
                  role={testimonial.role}
                  organization={testimonial.organization}
                  photo={testimonial.photo}
                  organizationLogo={testimonial.organizationLogo}
                />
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

export default TestimonialsSection;
