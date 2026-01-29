/**
 * FeaturesOverview Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

"use client";

// MANDATORY: Import icons from lucide-react
import { Database, Video, Brain, MessageSquare } from "lucide-react";
import { FeatureCard } from "./FeatureCard";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Feature interface
 */
interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
  link?: string;
}

/**
 * Component props interface
 */
interface FeaturesOverviewProps {
  sectionTitle?: string;
  sectionSubtitle?: string;
  features?: Feature[];
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * Default features configuration
 */
const defaultFeatures: Feature[] = [
  {
    icon: <Database className="w-8 h-8 text-[#FF6B35]" />,
    title: "Comprehensive EHR/EMR",
    description:
      "Centralized patient records with AI-driven insights, diagnostic history, and seamless clinical documentation.",
    link: "/features",
  },
  {
    icon: <Video className="w-8 h-8 text-[#FF6B35]" />,
    title: "Telehealth Platform",
    description:
      "Integrated video consultations, remote patient monitoring, and virtual care capabilities for modern healthcare delivery.",
    link: "/features",
  },
  {
    icon: <Brain className="w-8 h-8 text-[#FF6B35]" />,
    title: "AI Appointment Intelligence",
    description:
      "Smart scheduling with predictive analytics, automated reminders, and virtual voice agents to reduce no-shows.",
    link: "/features",
  },
  {
    icon: <MessageSquare className="w-8 h-8 text-[#FF6B35]" />,
    title: "Multi-Channel Communication",
    description:
      "Unified communication stack with SMS, Email, WhatsApp, and Voice for seamless patient engagement.",
    link: "/features",
  },
];

/**
 * FeaturesOverview Component
 *
 * Purpose: Display main platform features in a grid layout
 *
 * Features:
 * - Grid layout for 4 main features
 * - Icons and descriptions for each feature
 * - Optional section title and subtitle
 * - Responsive design
 * - Links to detailed feature pages
 *
 * Usage:
 * ```tsx
 * <FeaturesOverview
 *   sectionTitle="Platform Features"
 *   sectionSubtitle="Everything you need for modern healthcare"
 * />
 * ```
 */
export function FeaturesOverview({
  sectionTitle,
  sectionSubtitle,
  features = defaultFeatures,
}: FeaturesOverviewProps) {
  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        {(sectionTitle || sectionSubtitle) && (
          <div className="text-center mb-16">
            {sectionTitle && (
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                {sectionTitle}
              </h2>
            )}
            {sectionSubtitle && (
              <p className="text-xl text-white/70 max-w-2xl mx-auto">
                {sectionSubtitle}
              </p>
            )}
          </div>
        )}

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl mx-auto auto-rows-auto">
          {features.map((feature, index) => (
            <FeatureCard
              key={index}
              icon={feature.icon}
              title={feature.title}
              description={feature.description}
              link={feature.link}
              index={index}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default FeaturesOverview;
