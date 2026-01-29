"use client";

import { Button } from "@healthai/ui";
import { trackButtonClick, trackCTAClick } from "@/lib/analytics";
import { ComponentProps } from "react";

interface TrackedButtonProps extends ComponentProps<typeof Button> {
  trackingLabel: string;
  trackingLocation: string;
  trackingType?: "button" | "cta";
  ctaType?: "primary" | "secondary";
  trackingMetadata?: Record<string, any>;
}

/**
 * TrackedButton Component
 *
 * A button component that automatically tracks clicks in analytics
 */
export function TrackedButton({
  trackingLabel,
  trackingLocation,
  trackingType = "button",
  ctaType = "primary",
  trackingMetadata,
  onClick,
  children,
  ...props
}: TrackedButtonProps) {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Track the click
    if (trackingType === "cta") {
      trackCTAClick(trackingLabel, trackingLocation, ctaType, trackingMetadata);
    } else {
      trackButtonClick(trackingLabel, trackingLocation, trackingMetadata);
    }

    // Call original onClick if provided
    onClick?.(e);
  };

  return (
    <Button onClick={handleClick} {...props}>
      {children}
    </Button>
  );
}
