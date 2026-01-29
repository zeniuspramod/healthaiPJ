"use client";

import Link from "next/link";
import { trackNavigationClick, trackExternalLinkClick } from "@/lib/analytics";
import { ComponentProps } from "react";

interface TrackedLinkProps extends ComponentProps<typeof Link> {
  trackingLabel: string;
  trackingMetadata?: Record<string, any>;
}

/**
 * TrackedLink Component
 *
 * A link component that automatically tracks clicks in analytics
 */
export function TrackedLink({
  trackingLabel,
  trackingMetadata,
  href,
  onClick,
  children,
  ...props
}: TrackedLinkProps) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const destination = typeof href === "string" ? href : href.pathname || "";
    const isExternal = destination.startsWith("http");

    // Track the click
    if (isExternal) {
      trackExternalLinkClick(trackingLabel, destination, trackingMetadata);
    } else {
      trackNavigationClick(trackingLabel, destination, trackingMetadata);
    }

    // Call original onClick if provided
    onClick?.(e);
  };

  return (
    <Link href={href} onClick={handleClick} {...props}>
      {children}
    </Link>
  );
}
