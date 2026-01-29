/**
 * Organization Schema Component
 *
 * Implements Schema.org Organization structured data
 * Requirement 13.5: Add structured data markup
 */

import { ServiceURLs } from "@healthai/config";

export function OrganizationSchema() {
  const baseUrl = ServiceURLs.healthai.public;

  const schema = {
    // eslint-disable-next-line no-restricted-syntax
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Zenius IT Services - HealthAI",
    alternateName: "HealthAI",
    url: baseUrl,
    logo: `${baseUrl}/logo.png`,
    description:
      "AI-powered unified care platform for healthcare organizations. Comprehensive EHR/EMR, telehealth, AI appointment management, and more.",
    foundingDate: "2020",
    address: {
      "@type": "PostalAddress",
      streetAddress: "123 Healthcare Drive, Suite 100",
      addressLocality: "San Francisco",
      addressRegion: "CA",
      postalCode: "94102",
      addressCountry: "US",
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: "+1-555-123-4567",
        contactType: "sales",
        email: "sales@healthai.example.com",
        areaServed: "US",
        availableLanguage: ["English", "Hindi"],
      },
      {
        "@type": "ContactPoint",
        telephone: "+1-555-123-4567",
        contactType: "customer support",
        email: "support@healthai.example.com",
        areaServed: "US",
        availableLanguage: ["English", "Hindi"],
      },
    ],
    sameAs: [
      // eslint-disable-next-line no-restricted-syntax
      "https://www.linkedin.com/company/healthai",
      // eslint-disable-next-line no-restricted-syntax
      "https://twitter.com/healthai",
      // eslint-disable-next-line no-restricted-syntax
      "https://www.facebook.com/healthai",
      // eslint-disable-next-line no-restricted-syntax
      "https://www.youtube.com/healthai",
    ],
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.8",
      reviewCount: "150",
      bestRating: "5",
      worstRating: "1",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
