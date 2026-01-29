// Marketing configuration for the healthai portal

import { ServiceURLs } from "@healthai/config";

export const marketingConfig = {
  // Lead capture settings
  leadCapture: {
    enabled: process.env.LEAD_CAPTURE_ENABLED === "true",
    notificationEmail:
      process.env.LEAD_NOTIFICATION_EMAIL || "sales@example.com",
  },

  // Analytics settings
  analytics: {
    enabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true",
    gaId: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "",
  },

  // Super Admin API integration
  superAdmin: {
    apiUrl: process.env.SUPER_ADMIN_API_BASE_URL || ServiceURLs.superAdmin.api,
    apiKey: process.env.SUPER_ADMIN_API_KEY || "",
  },

  // Brand colors
  colors: {
    primary: "#FF6B35", // Orange
    secondary: "#1E3A5F", // Dark Blue
    accent: "#4ECDC4", // Teal
  },
};

export type MarketingConfig = typeof marketingConfig;
