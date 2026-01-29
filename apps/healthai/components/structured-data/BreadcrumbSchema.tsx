/**
 * Breadcrumb Schema Component
 *
 * Implements Schema.org BreadcrumbList structured data
 * Requirement 13.5: Add structured data markup
 */

import { ServiceURLs } from "@healthai/config";

interface BreadcrumbItem {
  name: string;
  url: string;
}

interface BreadcrumbSchemaProps {
  items: BreadcrumbItem[];
}

export function BreadcrumbSchema({ items }: BreadcrumbSchemaProps) {
  const baseUrl = ServiceURLs.healthai.public;

  const schema = {
    // eslint-disable-next-line no-restricted-syntax
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${baseUrl}${item.url}`,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * Predefined breadcrumb configurations for common pages
 */
export const breadcrumbConfigs = {
  features: [
    { name: "Home", url: "/" },
    { name: "Features", url: "/features" },
  ],
  pricing: [
    { name: "Home", url: "/" },
    { name: "Pricing", url: "/pricing" },
  ],
  contact: [
    { name: "Home", url: "/" },
    { name: "Contact", url: "/contact" },
  ],
  about: [
    { name: "Home", url: "/" },
    { name: "About", url: "/about" },
  ],
  resources: [
    { name: "Home", url: "/" },
    { name: "Resources", url: "/resources" },
  ],
};
