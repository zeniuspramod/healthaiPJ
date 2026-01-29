"use client";

import Script from "next/script";

interface PlausibleAnalyticsProps {
  domain: string;
}

/**
 * Plausible Analytics component
 * Loads Plausible Analytics script for privacy-friendly tracking
 */
export function PlausibleAnalytics({ domain }: PlausibleAnalyticsProps) {
  if (!domain) {
    return null;
  }

  return (
    <Script
      defer
      data-domain={domain}
      // eslint-disable-next-line no-restricted-syntax
      src="https://plausible.io/js/script.js"
      strategy="afterInteractive"
    />
  );
}
