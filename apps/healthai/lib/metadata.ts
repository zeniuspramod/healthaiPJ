/**
 * SEO Metadata Utilities
 *
 * Centralized metadata configuration for all pages
 * Implements Requirements 13.2, 13.3 (SEO and Discoverability)
 */

import { Metadata } from "next";
import { ServiceURLs } from "@healthai/config";

// Base URL from centralized configuration
const BASE_URL = ServiceURLs.healthai.public;

// Default metadata shared across all pages
const defaultMetadata = {
  metadataBase: new URL(BASE_URL),
  applicationName: "HealthAI",
  authors: [{ name: "Zenius IT Services" }],
  generator: "Next.js",
  keywords: [
    "healthcare management software",
    "hospital management system",
    "EHR software",
    "EMR system",
    "telehealth platform",
    "medical practice management",
    "diagnostic center software",
    "AI healthcare",
    "healthcare technology",
    "HIPAA compliant",
  ],
  creator: "Zenius IT Services",
  publisher: "Zenius IT Services",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large" as const,
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
  },
};

interface PageMetadataConfig {
  title: string;
  description: string;
  keywords?: string[];
  ogImage?: string;
  canonical?: string;
  noIndex?: boolean;
}

/**
 * Generate complete metadata for a page
 */
export function generatePageMetadata(config: PageMetadataConfig): Metadata {
  const {
    title,
    description,
    keywords = [],
    ogImage = `${BASE_URL}/og-image.png`,
    canonical,
    noIndex = false,
  } = config;

  const fullTitle = `${title} | HealthAI`;
  const canonicalUrl = canonical || BASE_URL;

  return {
    ...defaultMetadata,
    title: fullTitle,
    description,
    keywords: [...defaultMetadata.keywords, ...keywords],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      url: canonicalUrl,
      title: fullTitle,
      description,
      siteName: "HealthAI",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImage],
      creator: "@healthai",
      site: "@healthai",
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
        }
      : defaultMetadata.robots,
  };
}

/**
 * Predefined metadata for all pages
 */
export const pageMetadata = {
  home: generatePageMetadata({
    title: "AI-Powered Unified Care Platform for Hospitals & Clinics",
    description:
      "Transform your healthcare organization with HealthAI's comprehensive platform featuring EHR/EMR, telehealth, AI appointment management, virtual voice agents, and more. Trusted by 500+ healthcare organizations.",
    keywords: [
      "unified care platform",
      "AI healthcare platform",
      "hospital software",
      "clinic management",
    ],
    canonical: BASE_URL,
  }),

  features: generatePageMetadata({
    title: "Features - Comprehensive Healthcare Platform",
    description:
      "Explore HealthAI's powerful features: EHR/EMR, telehealth, AI voice agents, diagnostic integration, pharmacy management, and analytics. See how we transform healthcare delivery.",
    keywords: [
      "healthcare features",
      "EHR features",
      "telehealth features",
      "AI appointment scheduling",
      "LIMS integration",
    ],
    canonical: `${BASE_URL}/features`,
  }),

  pricing: generatePageMetadata({
    title: "Pricing Plans - Affordable Healthcare Software",
    description:
      "Flexible pricing for hospitals, clinics, and diagnostic centers. Start with our Starter plan or get custom enterprise pricing. 30-day free trial available. No credit card required.",
    keywords: [
      "healthcare software pricing",
      "EHR pricing",
      "hospital software cost",
      "medical software pricing",
    ],
    canonical: `${BASE_URL}/pricing`,
  }),

  contact: generatePageMetadata({
    title: "Contact Us - Get in Touch",
    description:
      "Contact our sales team to learn more about HealthAI and schedule a demo. We're here to help transform your healthcare organization. Response within 24 hours.",
    keywords: [
      "contact healthcare software",
      "schedule demo",
      "healthcare sales",
    ],
    canonical: `${BASE_URL}/contact`,
  }),

  about: generatePageMetadata({
    title: "About Us - Healthcare Technology Leaders",
    description:
      "Learn about Zenius IT Services and our mission to transform healthcare through innovative technology. Meet our team and discover our commitment to healthcare excellence.",
    keywords: [
      "about healthai",
      "healthcare technology company",
      "zenius it services",
    ],
    canonical: `${BASE_URL}/about`,
  }),

  resources: generatePageMetadata({
    title: "Resources & Insights - Healthcare Technology Blog",
    description:
      "Explore our collection of blog posts, whitepapers, case studies, and guides on healthcare technology, EHR implementation, telehealth, and industry best practices.",
    keywords: [
      "healthcare blog",
      "healthcare whitepapers",
      "case studies",
      "healthcare guides",
      "healthcare insights",
    ],
    canonical: `${BASE_URL}/resources`,
  }),

  // Authentication pages (noIndex to prevent indexing)
  login: generatePageMetadata({
    title: "Sign In",
    description: "Sign in to access your HealthAI portal.",
    noIndex: true,
    canonical: `${BASE_URL}/login`,
  }),

  signup: generatePageMetadata({
    title: "Sign Up",
    description: "Create your HealthAI account.",
    noIndex: true,
    canonical: `${BASE_URL}/signup`,
  }),

  forgotPassword: generatePageMetadata({
    title: "Forgot Password",
    description: "Reset your HealthAI password.",
    noIndex: true,
    canonical: `${BASE_URL}/forgot-password`,
  }),

  resetPassword: generatePageMetadata({
    title: "Reset Password",
    description: "Set a new password for your HealthAI account.",
    noIndex: true,
    canonical: `${BASE_URL}/reset-password`,
  }),

  activate: generatePageMetadata({
    title: "Activate Account",
    description: "Activate your HealthAI account.",
    noIndex: true,
    canonical: `${BASE_URL}/activate`,
  }),
};
