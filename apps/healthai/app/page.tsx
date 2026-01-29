import { Metadata } from "next";
import {
  Navigation,
  Footer,
  HeroSection,
  defaultTrustIndicators,
  TrustBanner,
  FeaturesOverview,
  PlatformCapabilities,
  AnimatedStats,
  TestimonialsSection,
  CTASection,
} from "@/components/marketing";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata.home;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
      {/* Navigation */}
      <Navigation sticky={true} transparent={false} />

      {/* Hero Section */}
      <HeroSection
        title="Transform Healthcare with AI-Powered Intelligence"
        subtitle="A comprehensive ecosystem integrating EHR, In-Patient & Out-Patient care, Telehealth, and intelligent Campaign Management. Empowering providers with data-driven insights."
        ctaButtons={[
          { text: "Request Demo", href: "/contact", variant: "primary" },
          { text: "Explore Features", href: "/features", variant: "secondary" },
        ]}
        trustIndicators={defaultTrustIndicators}
      />

      {/* Trust Banner */}
      <TrustBanner title="Trusted by Leading Healthcare Organizations" />

      {/* Features Overview */}
      <FeaturesOverview
        sectionTitle="Comprehensive Platform for Modern Healthcare"
        sectionSubtitle="Everything you need to deliver superior care and operational excellence"
      />

      {/* Platform Capabilities */}
      <PlatformCapabilities
        sectionTitle="Complete Healthcare Suite"
        sectionSubtitle="Integrated solutions for every aspect of healthcare delivery"
      />

      {/* Animated Stats */}
      <AnimatedStats
        sectionTitle="Trusted by Healthcare Professionals Worldwide"
        sectionSubtitle="Join thousands of organizations delivering better care with HealthAI"
      />

      {/* Testimonials */}
      <TestimonialsSection
        sectionTitle="What Our Customers Say"
        sectionSubtitle="Hear from healthcare organizations transforming their operations"
        layout="grid"
      />

      {/* Final CTA */}
      <div className="container mx-auto px-4 py-16">
        <CTASection
          title="Ready to Transform Your Healthcare Organization?"
          description="Schedule a demo to see how HealthAI can help you deliver better care, improve efficiency, and grow your practice."
          primaryButton={{ text: "Request Demo", href: "/contact" }}
          secondaryButton={{ text: "Talk to Sales", href: "/contact" }}
          variant="gradient"
        />
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}
