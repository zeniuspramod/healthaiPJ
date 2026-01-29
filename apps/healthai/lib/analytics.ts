/**
 * Analytics tracking utility
 * Supports Google Analytics and Plausible Analytics
 */

// Analytics event types
export type AnalyticsEventType =
  | "page_view"
  | "button_click"
  | "form_submit"
  | "form_error"
  | "video_play"
  | "video_pause"
  | "video_complete"
  | "demo_request"
  | "resource_download"
  | "newsletter_subscribe"
  | "lead_capture"
  | "navigation_click"
  | "cta_click"
  | "external_link_click";

// Analytics event data structure
export interface AnalyticsEvent {
  eventType: AnalyticsEventType;
  eventData?: Record<string, any>;
  timestamp?: Date;
}

// Analytics configuration
interface AnalyticsConfig {
  enabled: boolean;
  gaId?: string;
  plausibleDomain?: string;
  debug?: boolean;
}

// Get analytics configuration from environment
const getConfig = (): AnalyticsConfig => {
  return {
    enabled:
      process.env.NODE_ENV === "production" ||
      process.env.NEXT_PUBLIC_ANALYTICS_DEBUG === "true",
    gaId: process.env.NEXT_PUBLIC_GA_ID,
    plausibleDomain: process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN,
    debug: process.env.NEXT_PUBLIC_ANALYTICS_DEBUG === "true",
  };
};

// Google Analytics tracking
declare global {
  interface Window {
    gtag?: (
      command: string,
      targetId: string | Date,
      config?: Record<string, any>,
    ) => void;
    plausible?: (
      eventName: string,
      options?: { props?: Record<string, any> },
    ) => void;
  }
}

/**
 * Track a page view
 */
export const trackPageView = (url: string, title?: string) => {
  const config = getConfig();

  if (!config.enabled) {
    if (config.debug) {
      // eslint-disable-next-line no-console
      console.log("[Analytics Debug] Page View:", { url, title });
    }
    return;
  }

  // Google Analytics
  if (config.gaId && typeof window !== "undefined" && window.gtag) {
    window.gtag("config", config.gaId, {
      page_path: url,
      page_title: title,
    });
  }

  // Plausible Analytics
  if (
    config.plausibleDomain &&
    typeof window !== "undefined" &&
    window.plausible
  ) {
    window.plausible("pageview", {
      props: { path: url, title },
    });
  }

  if (config.debug) {
    // eslint-disable-next-line no-console
    console.log("[Analytics] Page View:", { url, title });
  }
};

/**
 * Track a custom event
 */
export const trackEvent = (
  eventType: AnalyticsEventType,
  eventData?: Record<string, any>,
) => {
  const config = getConfig();

  if (!config.enabled) {
    if (config.debug) {
      // eslint-disable-next-line no-console
      console.log("[Analytics Debug] Event:", { eventType, eventData });
    }
    return;
  }

  // Google Analytics
  if (config.gaId && typeof window !== "undefined" && window.gtag) {
    window.gtag("event", eventType, {
      ...eventData,
      event_category: getCategoryFromEventType(eventType),
      event_label: eventData?.label || eventType,
    });
  }

  // Plausible Analytics
  if (
    config.plausibleDomain &&
    typeof window !== "undefined" &&
    window.plausible
  ) {
    window.plausible(eventType, {
      props: eventData,
    });
  }

  if (config.debug) {
    // eslint-disable-next-line no-console
    console.log("[Analytics] Event:", { eventType, eventData });
  }
};

/**
 * Track a conversion event
 */
export const trackConversion = (
  conversionType: string,
  value?: number,
  currency?: string,
  metadata?: Record<string, any>,
) => {
  const config = getConfig();

  if (!config.enabled) {
    if (config.debug) {
      // eslint-disable-next-line no-console
      console.log("[Analytics Debug] Conversion:", {
        conversionType,
        value,
        currency,
        metadata,
      });
    }
    return;
  }

  // Google Analytics conversion tracking
  if (config.gaId && typeof window !== "undefined" && window.gtag) {
    window.gtag("event", "conversion", {
      send_to: config.gaId,
      value: value,
      currency: currency || "USD",
      transaction_id: metadata?.transactionId,
      ...metadata,
    });
  }

  // Also track as regular event
  trackEvent("form_submit", {
    conversion_type: conversionType,
    value,
    currency,
    ...metadata,
  });

  if (config.debug) {
    // eslint-disable-next-line no-console
    console.log("[Analytics] Conversion:", {
      conversionType,
      value,
      currency,
      metadata,
    });
  }
};

/**
 * Track button click
 */
export const trackButtonClick = (
  buttonLabel: string,
  buttonLocation: string,
  metadata?: Record<string, any>,
) => {
  trackEvent("button_click", {
    button_label: buttonLabel,
    button_location: buttonLocation,
    ...metadata,
  });
};

/**
 * Track CTA click
 */
export const trackCTAClick = (
  ctaLabel: string,
  ctaLocation: string,
  ctaType: "primary" | "secondary",
  metadata?: Record<string, any>,
) => {
  trackEvent("cta_click", {
    cta_label: ctaLabel,
    cta_location: ctaLocation,
    cta_type: ctaType,
    ...metadata,
  });
};

/**
 * Track form submission
 */
export const trackFormSubmit = (
  formName: string,
  formLocation: string,
  success: boolean,
  metadata?: Record<string, any>,
) => {
  trackEvent("form_submit", {
    form_name: formName,
    form_location: formLocation,
    success,
    ...metadata,
  });

  // Track as conversion if successful
  if (success) {
    trackConversion(formName, undefined, undefined, {
      form_location: formLocation,
      ...metadata,
    });
  }
};

/**
 * Track form error
 */
export const trackFormError = (
  formName: string,
  errorField: string,
  errorMessage: string,
  metadata?: Record<string, any>,
) => {
  trackEvent("form_error", {
    form_name: formName,
    error_field: errorField,
    error_message: errorMessage,
    ...metadata,
  });
};

/**
 * Track video interaction
 */
export const trackVideoPlay = (
  videoTitle: string,
  videoLocation: string,
  metadata?: Record<string, any>,
) => {
  trackEvent("video_play", {
    video_title: videoTitle,
    video_location: videoLocation,
    ...metadata,
  });
};

export const trackVideoPause = (
  videoTitle: string,
  currentTime: number,
  metadata?: Record<string, any>,
) => {
  trackEvent("video_pause", {
    video_title: videoTitle,
    current_time: currentTime,
    ...metadata,
  });
};

export const trackVideoComplete = (
  videoTitle: string,
  duration: number,
  metadata?: Record<string, any>,
) => {
  trackEvent("video_complete", {
    video_title: videoTitle,
    duration,
    ...metadata,
  });
};

/**
 * Track resource download
 */
export const trackResourceDownload = (
  resourceTitle: string,
  resourceType: string,
  metadata?: Record<string, any>,
) => {
  trackEvent("resource_download", {
    resource_title: resourceTitle,
    resource_type: resourceType,
    ...metadata,
  });
};

/**
 * Track navigation click
 */
export const trackNavigationClick = (
  linkLabel: string,
  linkDestination: string,
  metadata?: Record<string, any>,
) => {
  trackEvent("navigation_click", {
    link_label: linkLabel,
    link_destination: linkDestination,
    ...metadata,
  });
};

/**
 * Track external link click
 */
export const trackExternalLinkClick = (
  linkLabel: string,
  linkUrl: string,
  metadata?: Record<string, any>,
) => {
  trackEvent("external_link_click", {
    link_label: linkLabel,
    link_url: linkUrl,
    ...metadata,
  });
};

/**
 * Get UTM parameters from URL
 */
export const getUTMParams = (): Record<string, string> => {
  if (typeof window === "undefined") return {};

  const params = new URLSearchParams(window.location.search);
  const utmParams: Record<string, string> = {};

  const utmKeys = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
  ];

  utmKeys.forEach((key) => {
    const value = params.get(key);
    if (value) {
      utmParams[key] = value;
    }
  });

  return utmParams;
};

/**
 * Store UTM parameters in session storage
 */
export const storeUTMParams = () => {
  if (typeof window === "undefined") return;

  const utmParams = getUTMParams();

  if (Object.keys(utmParams).length > 0) {
    sessionStorage.setItem("utm_params", JSON.stringify(utmParams));
  }
};

/**
 * Get stored UTM parameters
 */
export const getStoredUTMParams = (): Record<string, string> => {
  if (typeof window === "undefined") return {};

  const stored = sessionStorage.getItem("utm_params");
  return stored ? JSON.parse(stored) : {};
};

/**
 * Helper function to get event category from event type
 */
const getCategoryFromEventType = (eventType: AnalyticsEventType): string => {
  const categoryMap: Record<string, string> = {
    page_view: "Navigation",
    button_click: "Engagement",
    form_submit: "Conversion",
    form_error: "Error",
    video_play: "Media",
    video_pause: "Media",
    video_complete: "Media",
    demo_request: "Conversion",
    resource_download: "Conversion",
    newsletter_subscribe: "Conversion",
    lead_capture: "Conversion",
    navigation_click: "Navigation",
    cta_click: "Engagement",
    external_link_click: "Engagement",
  };

  return categoryMap[eventType] || "Other";
};

/**
 * Initialize analytics on page load
 */
export const initAnalytics = () => {
  // Store UTM parameters if present
  storeUTMParams();

  // Track initial page view
  if (typeof window !== "undefined") {
    trackPageView(window.location.pathname, document.title);
  }
};
