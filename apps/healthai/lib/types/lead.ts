/**
 * Lead Types
 *
 * MANDATORY: Follows @healthai types template
 */

// ============================================================================
// SECTION 1: SCHEMA-GENERATED TYPES (Required)
// ============================================================================

/**
 * Lead type (will match Prisma schema when implemented)
 *
 * Source: Future Prisma schema
 */
export interface LeadFromSchema {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  organizationType: OrganizationType | null;
  organizationName: string | null;
  message: string | null;
  source: string;
  status: LeadStatus;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Newsletter subscription type
 */
export interface NewsletterSubscriptionFromSchema {
  id: string;
  email: string;
  name: string | null;
  status: SubscriptionStatus;
  subscribedAt: Date;
  unsubscribedAt: Date | null;
}

// ============================================================================
// SECTION 3: API RESPONSE TYPES (Required)
// ============================================================================

/**
 * Standard API response wrapper
 */
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

/**
 * Success response
 */
export interface SuccessResponse {
  success: boolean;
  message?: string;
}

/**
 * Lead capture response
 */
export interface LeadCaptureResponse {
  success: boolean;
  leadId: string;
}

// ============================================================================
// SECTION 4: DOMAIN-SPECIFIC TYPES (Optional)
// ============================================================================

/**
 * Organization types
 */
export type OrganizationType =
  | "hospital"
  | "clinic"
  | "diagnostic_center"
  | "specialty_practice"
  | "other";

/**
 * Lead status
 */
export type LeadStatus =
  | "new"
  | "contacted"
  | "qualified"
  | "converted"
  | "lost";

/**
 * Subscription status
 */
export type SubscriptionStatus = "active" | "unsubscribed";

/**
 * UTM parameters
 */
export interface UTMParams {
  source?: string;
  medium?: string;
  campaign?: string;
}

// ============================================================================
// SECTION 5: SERVICE INPUT/OUTPUT TYPES (Required)
// ============================================================================

/**
 * Create lead data (subset of schema - no id, timestamps)
 */
export type CreateLeadData = Omit<
  LeadFromSchema,
  "id" | "createdAt" | "updatedAt" | "status"
>;

/**
 * Update lead data (partial, no id, timestamps)
 */
export type UpdateLeadData = Partial<
  Omit<LeadFromSchema, "id" | "createdAt" | "updatedAt">
>;

/**
 * Create newsletter subscription data
 */
export type CreateNewsletterSubscriptionData = Omit<
  NewsletterSubscriptionFromSchema,
  "id" | "subscribedAt" | "unsubscribedAt" | "status"
>;

// ============================================================================
// SECTION 6: FILTER/QUERY TYPES (Required)
// ============================================================================

/**
 * Lead filters
 */
export interface LeadFilters {
  // Search
  search?: string;

  // Field filters
  status?: LeadStatus;
  organizationType?: OrganizationType;
  source?: string;

  // Date filters
  createdAfter?: Date;
  createdBefore?: Date;

  // Pagination
  page?: number;
  pageSize?: number;

  // Sorting
  sortBy?: keyof LeadFromSchema;
  sortOrder?: "asc" | "desc";
}

// ============================================================================
// SECTION 7: TYPE GUARDS (Optional but Recommended)
// ============================================================================

/**
 * Type guard for Lead
 */
export function isLead(obj: any): obj is LeadFromSchema {
  return (
    typeof obj === "object" &&
    obj !== null &&
    typeof obj.id === "string" &&
    typeof obj.email === "string" &&
    typeof obj.name === "string"
  );
}

/**
 * Type guard for organization type
 */
export function isOrganizationType(value: any): value is OrganizationType {
  return [
    "hospital",
    "clinic",
    "diagnostic_center",
    "specialty_practice",
    "other",
  ].includes(value);
}
