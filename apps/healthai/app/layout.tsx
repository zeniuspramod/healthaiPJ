import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import {
  GoogleAnalytics,
  PlausibleAnalytics,
  AnalyticsProvider,
} from "@/components/analytics";
import {
  OrganizationSchema,
  ProductSchema,
} from "@/components/structured-data";
import { ServiceURLs } from "@healthai/config";

const inter = Inter({ subsets: ["latin"] });

// Viewport configuration (Next.js 16+)
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

// Default metadata for the application
export const metadata: Metadata = {
  metadataBase: new URL(ServiceURLs.healthai.public),
  title: {
    default: "HealthAI - AI-Powered Unified Care Platform",
    template: "%s | HealthAI",
  },
  description:
    "Transform your healthcare organization with HealthAI's comprehensive platform featuring EHR/EMR, telehealth, AI appointment management, and more.",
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
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.ico", sizes: "16x16", type: "image/x-icon" },
      { url: "/favicon.ico", sizes: "32x32", type: "image/x-icon" },
    ],
    apple: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "180x180", type: "image/x-icon" },
    ],
  },
  openGraph: {
    type: "website",
    siteName: "HealthAI",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    creator: "@healthai",
    site: "@healthai",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;

  return (
    <html lang="en">
      <head>
        {/* Structured Data */}
        <OrganizationSchema />
        <ProductSchema />
      </head>
      <body className={`${inter.className} antialiased`}>
        {gaId && <GoogleAnalytics gaId={gaId} />}
        {plausibleDomain && <PlausibleAnalytics domain={plausibleDomain} />}
        <AnalyticsProvider>{children}</AnalyticsProvider>
      </body>
    </html>
  );
}
