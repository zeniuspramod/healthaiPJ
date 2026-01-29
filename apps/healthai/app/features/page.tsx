import { Metadata } from "next";
import Link from "next/link";
// MANDATORY: Import UI components from shared package
import { Button } from "@healthai/ui";
// MANDATORY: Import icons from lucide-react
import {
  Database,
  Video,
  Brain,
  MessageSquare,
  Microscope,
  Pill,
  BarChart3,
  ArrowDown,
} from "lucide-react";
import {
  Navigation,
  Footer,
  FeatureShowcase,
  ComparisonSlider,
  CTASection,
} from "@/components/marketing";
import { pageMetadata } from "@/lib/metadata";
import {
  BreadcrumbSchema,
  breadcrumbConfigs,
} from "@/components/structured-data";

/* eslint-disable no-restricted-syntax */
// External CDN URLs (Unsplash, YouTube) are allowed for demo content

export const metadata: Metadata = pageMetadata.features;

export default function FeaturesPageV2() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
      {/* Structured Data */}
      <BreadcrumbSchema items={breadcrumbConfigs.features} />

      <Navigation sticky={true} />

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="container mx-auto px-4 py-32 text-center">
          {/* Animated background elements */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-20 left-10 w-72 h-72 bg-[#FF6B35]/10 rounded-full blur-3xl animate-pulse" />
            <div className="absolute bottom-20 right-10 w-96 h-96 bg-[#4ECDC4]/10 rounded-full blur-3xl animate-pulse delay-1000" />
          </div>

          <div className="relative z-10 max-w-5xl mx-auto">
            <h1 className="text-6xl md:text-7xl font-bold text-white mb-8 leading-tight">
              Transform Healthcare
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B35] to-[#4ECDC4]">
                With AI-Powered Innovation
              </span>
            </h1>

            <p className="text-2xl text-white/70 mb-12 max-w-3xl mx-auto">
              Discover how HealthAI revolutionizes patient care, streamlines
              operations, and delivers measurable results for healthcare
              organizations.
            </p>

            <div className="flex flex-wrap justify-center gap-4 mb-16">
              <Link href="#ehr">
                <Button className="bg-[#FF6B35] hover:bg-[#E55A2B] text-white font-semibold px-8 py-6 text-lg">
                  Explore Features
                  <ArrowDown className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Link href="/contact">
                <Button className="bg-transparent border-2 border-white/30 text-white hover:bg-white/10 hover:border-white/50 font-semibold px-8 py-6 text-lg transition-all">
                  Request Demo
                </Button>
              </Link>
            </div>

            {/* Trust Indicators */}
            <div className="flex flex-wrap justify-center gap-8 text-white/60">
              <div className="text-center">
                <div className="text-3xl font-bold text-white mb-1">500+</div>
                <div className="text-sm">Healthcare Organizations</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-white mb-1">1M+</div>
                <div className="text-sm">Patients Served</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-white mb-1">99.9%</div>
                <div className="text-sm">Uptime SLA</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Divider */}
      <div className="container mx-auto px-4">
        <div className="h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      </div>

      {/* Feature Showcases - Alternating Layout */}

      {/* EHR/EMR System */}
      <FeatureShowcase
        id="ehr"
        title="Comprehensive EHR/EMR System"
        description="Centralized electronic health records with complete patient history, clinical documentation, and seamless care coordination across your entire organization."
        benefits={[
          "Single source of truth for all patient data",
          "Real-time updates across departments",
          "HIPAA-compliant secure storage",
          "AI-powered clinical summaries",
          "Integrated with all major systems",
        ]}
        screenshot="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200&h=800&fit=crop"
        demoVideo="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
        imagePosition="left"
        stats={[
          { label: "Faster Documentation", value: "40%" },
          { label: "Error Reduction", value: "65%" },
        ]}
      />

      {/* Comparison: Appointment Scheduling */}
      <ComparisonSlider
        id="appointment-comparison"
        title="AI-Powered Appointment Intelligence"
        description="See how AI transforms appointment scheduling from a manual, error-prone process to an intelligent, automated system."
        beforeImage="https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=1200&h=800&fit=crop"
        afterImage="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&h=800&fit=crop"
        beforeLabel="Manual Scheduling"
        afterLabel="AI-Powered"
        improvements={[
          {
            before: "Manual calendar management",
            after: "Intelligent auto-scheduling",
          },
          {
            before: "High no-show rates (30%)",
            after: "Predictive no-show prevention",
          },
          {
            before: "Phone-only booking",
            after: "Multi-channel booking (SMS, Web, Voice)",
          },
          {
            before: "No reminder system",
            after: "Automated smart reminders",
          },
        ]}
        stats={[
          { metric: "Reduction in No-Shows", improvement: "50%" },
          { metric: "Faster Booking", improvement: "70%" },
          { metric: "Staff Time Saved", improvement: "60%" },
        ]}
      />

      {/* Telehealth Platform */}
      <FeatureShowcase
        id="telehealth"
        title="Enterprise Telehealth Platform"
        description="HD video consultations with integrated clinical tools, virtual waiting rooms, and seamless EHR integration for comprehensive remote care delivery."
        benefits={[
          "HIPAA-compliant HD video platform",
          "Screen sharing and annotation tools",
          "Integrated prescription and lab ordering",
          "Session recording for documentation",
          "Multi-device support (desktop, tablet, mobile)",
        ]}
        screenshot="https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=1200&h=800&fit=crop"
        demoVideo="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
        imagePosition="right"
        stats={[
          { label: "Patient Satisfaction", value: "95%" },
          { label: "Cost Reduction", value: "45%" },
        ]}
      />

      {/* Virtual Voice Agents */}
      <FeatureShowcase
        id="voice-agents"
        title="AI Virtual Voice Agents"
        description="24/7 intelligent voice agents that handle appointment booking, patient inquiries, prescription refills, and follow-ups with natural conversation flow."
        benefits={[
          "24/7 patient support availability",
          "Multi-language support (10+ languages)",
          "Natural conversation understanding",
          "Seamless handoff to human staff",
          "Reduce call center workload by 70%",
        ]}
        screenshot="https://images.unsplash.com/photo-1531746790731-6c087fecd65a?w=1200&h=800&fit=crop"
        imagePosition="left"
        stats={[
          { label: "Calls Handled", value: "10K+/mo" },
          { label: "Response Time", value: "<5s" },
        ]}
      />

      {/* Comparison: Communication */}
      <ComparisonSlider
        id="communication-comparison"
        title="Multi-Channel Patient Communication"
        description="Transform from fragmented, single-channel communication to a unified, intelligent multi-channel engagement platform."
        beforeImage="https://images.unsplash.com/photo-1423666639041-f56000c27a9a?w=1200&h=800&fit=crop"
        afterImage="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&h=800&fit=crop"
        beforeLabel="Traditional"
        afterLabel="HealthAI"
        improvements={[
          {
            before: "Phone calls only",
            after: "SMS, Email, WhatsApp, Voice",
          },
          {
            before: "Manual message sending",
            after: "Automated campaigns",
          },
          {
            before: "No delivery tracking",
            after: "Real-time analytics",
          },
          {
            before: "Generic messages",
            after: "Personalized content",
          },
        ]}
        stats={[
          { metric: "Message Delivery Rate", improvement: "98%" },
          { metric: "Patient Engagement", improvement: "+85%" },
          { metric: "Staff Time Saved", improvement: "75%" },
        ]}
      />

      {/* Diagnostic Integration */}
      <FeatureShowcase
        id="diagnostics"
        title="Laboratory Information Management"
        description="Complete LIMS integration with end-to-end sample tracking, automated result delivery, and quality control management for clinical laboratories."
        benefits={[
          "Barcode-based sample tracking",
          "Automated result delivery to patients",
          "Quality control and compliance",
          "Integration with analyzers",
          "Regulatory reporting automation",
        ]}
        screenshot="https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=1200&h=800&fit=crop"
        demoVideo="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
        imagePosition="right"
        stats={[
          { label: "Faster TAT", value: "35%" },
          { label: "Error Reduction", value: "80%" },
        ]}
      />

      {/* Pharmacy Management */}
      <FeatureShowcase
        id="pharmacy"
        title="Electronic Prescription System"
        description="Digital prescription system with comprehensive drug database, interaction checking, formulary management, and direct pharmacy transmission."
        benefits={[
          "Eliminate prescription errors",
          "Real-time drug interaction alerts",
          "Formulary checking and alternatives",
          "Direct transmission to pharmacies",
          "Controlled substance tracking",
        ]}
        screenshot="https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=1200&h=800&fit=crop"
        imagePosition="left"
        stats={[
          { label: "Prescription Errors", value: "-95%" },
          { label: "Processing Time", value: "-60%" },
        ]}
      />

      {/* Analytics & Reporting */}
      <FeatureShowcase
        id="analytics"
        title="Advanced Analytics & Reporting"
        description="Real-time dashboards and comprehensive reports for operational metrics, clinical quality measures, and population health insights."
        benefits={[
          "Real-time operational dashboards",
          "Clinical quality measure tracking",
          "Population health analytics",
          "Revenue cycle insights",
          "Customizable report builder",
        ]}
        screenshot="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&h=800&fit=crop"
        demoVideo="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
        imagePosition="right"
        stats={[
          { label: "Data-Driven Decisions", value: "100%" },
          { label: "Report Generation", value: "<1min" },
        ]}
      />

      {/* Final CTA */}
      <section className="py-20">
        <CTASection
          title="Ready to Transform Your Healthcare Organization?"
          description="Join 500+ healthcare organizations using HealthAI to deliver better patient care and streamline operations."
          primaryButton={{
            text: "Request a Demo",
            href: "/contact",
          }}
          secondaryButton={{
            text: "View Pricing",
            href: "/pricing",
          }}
        />
      </section>

      <Footer />
    </div>
  );
}
