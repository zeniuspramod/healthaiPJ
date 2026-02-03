/**
 * Tenant Service Utility Functions
 *
 * Shared utilities used across tenant services
 */

import type { Tenant } from "./tenant-types";

// ============================================================================
// TIMEZONE UTILITIES
// ============================================================================

/**
 * Determine timezone based on country
 *
 * @param tenant - Tenant record
 * @returns Timezone string (e.g., 'Asia/Kolkata', 'Europe/London', 'UTC')
 */
export function determineTimezone(tenant: Tenant): string {
  // Use tenant's timezone if explicitly set
  if (tenant.timezone) {
    return tenant.timezone;
  }

  // Determine from country
  const countryUpper = tenant.country?.toUpperCase() || "USA";

  if (countryUpper === "INDIA" || countryUpper === "IN") {
    return "Asia/Kolkata";
  }

  if (
    countryUpper === "UK" ||
    countryUpper === "UNITED KINGDOM" ||
    countryUpper === "GB"
  ) {
    return "Europe/London";
  }

  // Default to UTC
  return "UTC";
}

// ============================================================================
// REGION MAPPING
// ============================================================================

/**
 * Map country to region for dental clinics
 *
 * @param country - Country code or name
 * @returns Region string ('north_america', 'europe', 'india')
 */
export function mapRegion(country: string | null | undefined): string {
  if (!country) {
    return "north_america"; // default
  }

  const countryUpper = country.toUpperCase();

  if (countryUpper === "INDIA" || countryUpper === "IN") {
    return "india";
  }

  if (
    countryUpper === "UK" ||
    countryUpper === "UNITED KINGDOM" ||
    countryUpper === "GB"
  ) {
    return "europe";
  }

  if (
    countryUpper === "USA" ||
    countryUpper === "US" ||
    countryUpper === "CANADA" ||
    countryUpper === "CA"
  ) {
    return "north_america";
  }

  // Default
  return "north_america";
}

// ============================================================================
// PLAN LIMIT UTILITIES
// ============================================================================

/**
 * Get user limit based on subscription plan type
 *
 * @param planType - Plan type (free, basic, professional, enterprise)
 * @returns Maximum number of users
 */
export function getPlanUserLimit(planType: string): number {
  const limits: Record<string, number> = {
    free: 5,
    basic: 25,
    professional: 100,
    enterprise: 500,
  };
  return limits[planType] || 10; // default
}

/**
 * Get storage limit (in MB) based on subscription plan type
 *
 * @param planType - Plan type (free, basic, professional, enterprise)
 * @returns Storage quota in MB
 */
export function getPlanStorageLimit(planType: string): number {
  const limits: Record<string, number> = {
    free: 1024, // 1GB
    basic: 10240, // 10GB
    professional: 51200, // 50GB
    enterprise: 512000, // 500GB
  };
  return limits[planType] || 1024; // default 1GB
}

// ============================================================================
// DATE UTILITIES
// ============================================================================

/**
 * Calculate subscription end date based on billing cycle
 *
 * @param startDate - Subscription start date
 * @param billingCycle - Billing cycle (monthly, quarterly, annual, annually)
 * @returns End date
 */
export function calculateEndDate(startDate: Date, billingCycle: string): Date {
  const endDate = new Date(startDate);

  if (billingCycle === "monthly") {
    endDate.setMonth(endDate.getMonth() + 1);
  } else if (billingCycle === "quarterly") {
    endDate.setMonth(endDate.getMonth() + 3);
  } else if (billingCycle === "annual" || billingCycle === "annually") {
    endDate.setFullYear(endDate.getFullYear() + 1);
  }

  return endDate;
}

// ============================================================================
// VALIDATION UTILITIES
// ============================================================================

/**
 * Validate email format
 *
 * @param email - Email address
 * @returns True if valid
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate phone format (basic validation)
 *
 * @param phone - Phone number
 * @returns True if valid
 */
export function validatePhone(phone: string): boolean {
  // Basic validation: at least 10 digits
  const digitsOnly = phone.replace(/\D/g, "");
  return digitsOnly.length >= 10;
}

// ============================================================================
// STATUS TRANSITION VALIDATION
// ============================================================================

/**
 * Valid status transitions
 */
export const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
  trial: ["active", "suspended", "deactivated"],
  active: ["suspended", "deactivated"],
  suspended: ["active", "deactivated"],
  deactivated: ["active"], // Can reactivate
};

/**
 * Check if status transition is valid
 *
 * @param currentStatus - Current status
 * @param newStatus - New status
 * @returns True if transition is valid
 */
export function isValidStatusTransition(
  currentStatus: string,
  newStatus: string,
): boolean {
  const validTransitions = VALID_STATUS_TRANSITIONS[currentStatus];
  return validTransitions ? validTransitions.includes(newStatus) : false;
}
