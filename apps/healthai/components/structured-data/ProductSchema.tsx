/**
 * Product/SoftwareApplication Schema Component
 *
 * Implements Schema.org SoftwareApplication structured data
 * Requirement 13.5: Add structured data markup
 */

import { ServiceURLs } from "@healthai/config";

export function ProductSchema() {
  const baseUrl = ServiceURLs.healthai.public;

  const schema = {
    // eslint-disable-next-line no-restricted-syntax
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "HealthAI Platform",
    applicationCategory: "HealthApplication",
    applicationSubCategory: "Healthcare Management Software",
    operatingSystem: "Web",
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "USD",
      lowPrice: "99",
      highPrice: "999",
      offerCount: "3",
      priceSpecification: [
        {
          "@type": "UnitPriceSpecification",
          price: "99",
          priceCurrency: "USD",
          name: "Starter Plan",
          billingDuration: "P1M",
        },
        {
          "@type": "UnitPriceSpecification",
          price: "299",
          priceCurrency: "USD",
          name: "Professional Plan",
          billingDuration: "P1M",
        },
        {
          "@type": "UnitPriceSpecification",
          price: "999",
          priceCurrency: "USD",
          name: "Enterprise Plan",
          billingDuration: "P1M",
        },
      ],
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.8",
      reviewCount: "150",
      bestRating: "5",
      worstRating: "1",
    },
    description:
      "Comprehensive healthcare management platform featuring EHR/EMR, telehealth, AI-powered appointment scheduling, virtual voice agents, diagnostic integration, and multi-channel patient communication.",
    featureList: [
      "Electronic Health Records (EHR/EMR)",
      "Telehealth Platform",
      "AI Appointment Intelligence",
      "Virtual Voice Agents",
      "Multi-Channel Communication (SMS, Email, WhatsApp, Voice)",
      "Laboratory Information Management System (LIMS)",
      "Electronic Prescription System",
      "Analytics & Reporting",
      "Patient Portal",
      "HIPAA Compliance",
    ],
    screenshot: `${baseUrl}/screenshots/dashboard.png`,
    softwareVersion: "2.0",
    releaseNotes:
      "Latest version with enhanced AI capabilities and improved user experience",
    provider: {
      "@type": "Organization",
      name: "Zenius IT Services",
      url: baseUrl,
    },
    softwareRequirements: "Modern web browser (Chrome, Firefox, Safari, Edge)",
    permissions: "HIPAA-compliant data access and storage",
    countriesSupported: ["US", "IN"],
    availableLanguage: ["English", "Hindi"],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
