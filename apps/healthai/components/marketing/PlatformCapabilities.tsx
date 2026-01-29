/**
 * PlatformCapabilities Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

"use client";

import { ModuleCard } from "./ModuleCard";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Module interface
 */
interface Module {
  title: string;
  description: string;
  icon?: string;
  link?: string;
}

/**
 * Component props interface
 */
interface PlatformCapabilitiesProps {
  sectionTitle?: string;
  sectionSubtitle?: string;
  modules?: Module[];
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * Default modules configuration
 */
const defaultModules: Module[] = [
  {
    title: "🏥 Smart Hospital",
    description:
      "Complete automation for admissions, billing, ward management, and resource allocation.",
  },
  {
    title: "🧪 Diagnostic LIMS",
    description:
      "Advanced sample processing with automated machine interfacing and result delivery.",
  },
  {
    title: "💊 Pharmacy & Inventory",
    description:
      "Stock management, e-prescriptions, automated reordering, and pharmacy integration.",
  },
  {
    title: "📢 Communications",
    description:
      "Integrated SMS, Email, and WhatsApp for patient engagement and appointment reminders.",
  },
  {
    title: "👥 Campaign Manager",
    description:
      "Targeted health campaigns, lead tracking analytics, and patient acquisition tools.",
  },
  {
    title: "🤖 AI Clinical Support",
    description:
      "Predictive analytics, decision support for clinicians, and intelligent appointment scheduling.",
  },
  {
    title: "📊 Analytics & Reporting",
    description:
      "Real-time dashboards, custom reports, and data-driven insights for better decision making.",
  },
  {
    title: "🔐 Security & Compliance",
    description:
      "HIPAA compliant, role-based access control, audit trails, and data encryption.",
  },
];

/**
 * PlatformCapabilities Component
 *
 * Purpose: Showcase platform modules in a grid layout
 *
 * Features:
 * - Grid layout for 6+ platform modules
 * - Hover effects and transitions
 * - Optional section title and subtitle
 * - Responsive design (2 cols on tablet, 3 cols on desktop)
 *
 * Usage:
 * ```tsx
 * <PlatformCapabilities
 *   sectionTitle="Complete Healthcare Suite"
 *   sectionSubtitle="Everything you need to deliver superior care"
 * />
 * ```
 */
export function PlatformCapabilities({
  sectionTitle = "Complete Healthcare Suite",
  sectionSubtitle = "Everything you need to deliver superior care and operational excellence.",
  modules = defaultModules,
}: PlatformCapabilitiesProps) {
  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              {sectionTitle}
            </h2>
            <p className="text-xl text-white/70 max-w-2xl mx-auto">
              {sectionSubtitle}
            </p>
          </div>

          {/* Modules Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {modules.map((module, index) => (
              <ModuleCard
                key={index}
                title={module.title}
                description={module.description}
                icon={module.icon}
                link={module.link}
                index={index}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default PlatformCapabilities;
