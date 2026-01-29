/**
 * Pricing Utilities
 *
 * Handles geo-location based pricing and currency detection
 */

export interface PricingTier {
  id: string;
  name: string;
  description: string;
  priceUSD: number | "Custom";
  priceINR: number | "Custom";
  features: string[];
  highlighted?: boolean;
  ctaText?: string;
}

export interface CurrencyInfo {
  code: "USD" | "INR";
  symbol: string;
  country: string;
}

/**
 * Detect user's currency based on geo-location
 * Uses Cloudflare headers or browser timezone as fallback
 */
export async function detectCurrency(): Promise<CurrencyInfo> {
  try {
    // Try to get country from Cloudflare headers (if deployed on Cloudflare)
    const response = await fetch("/api/geo-location");
    if (response.ok) {
      const data = await response.json();
      if (data.country === "IN") {
        return {
          code: "INR",
          symbol: "₹",
          country: "India",
        };
      }
    }
  } catch (error) {
    // Fallback to timezone detection
    // eslint-disable-next-line no-console
    console.log("Geo-location API not available, using timezone fallback");
  }

  // Fallback: Check timezone
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (timezone.includes("Asia/Kolkata") || timezone.includes("Asia/Calcutta")) {
    return {
      code: "INR",
      symbol: "₹",
      country: "India",
    };
  }

  // Default to USD
  return {
    code: "USD",
    symbol: "$",
    country: "United States",
  };
}

/**
 * Get pricing tiers with appropriate currency
 */
export function getPricingTiers(currency: "USD" | "INR"): Array<{
  id: string;
  name: string;
  description: string;
  price: number | string;
  currency: string;
  features: string[];
  highlighted: boolean;
  ctaText: string;
}> {
  const tiers: PricingTier[] = [
    {
      id: "starter",
      name: "Starter",
      description: "Perfect for small clinics and practices",
      priceUSD: 299,
      priceINR: 24999,
      features: [
        "Up to 5 providers",
        "Basic EHR/EMR system",
        "Appointment scheduling",
        "Patient portal access",
        "Email support",
        "Basic reporting & analytics",
        "Mobile app access",
      ],
      highlighted: false,
      ctaText: "Start Free Trial",
    },
    {
      id: "professional",
      name: "Professional",
      description: "Ideal for growing healthcare organizations",
      priceUSD: 799,
      priceINR: 64999,
      features: [
        "Up to 25 providers",
        "Advanced EHR/EMR system",
        "Telehealth integration",
        "AI appointment intelligence",
        "Multi-channel communication",
        "Priority support (24/7)",
        "Advanced analytics & reporting",
        "Custom integrations",
        "API access",
      ],
      highlighted: true,
      ctaText: "Start Free Trial",
    },
    {
      id: "enterprise",
      name: "Enterprise",
      description: "For hospitals and large healthcare systems",
      priceUSD: "Custom",
      priceINR: "Custom",
      features: [
        "Unlimited providers",
        "Complete platform access",
        "Diagnostic center integration",
        "Pharmacy management",
        "AI voice agents",
        "Dedicated account manager",
        "Custom workflows & templates",
        "White-label options",
        "SLA guarantees (99.9% uptime)",
        "On-premise deployment option",
      ],
      highlighted: false,
      ctaText: "Contact Sales",
    },
  ];

  return tiers.map((tier) => ({
    id: tier.id,
    name: tier.name,
    description: tier.description,
    price: currency === "INR" ? tier.priceINR : tier.priceUSD,
    currency,
    features: tier.features,
    highlighted: tier.highlighted || false,
    ctaText: tier.ctaText || "Get Started",
  }));
}

/**
 * Format price with currency
 */
export function formatPrice(
  price: number | string,
  currency: "USD" | "INR",
): string {
  if (typeof price === "string") {
    return price;
  }

  if (currency === "INR") {
    return `₹${price.toLocaleString("en-IN")}`;
  } else {
    return `$${price.toLocaleString("en-US")}`;
  }
}
