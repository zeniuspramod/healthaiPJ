/**
 * Social History Domain Exports
 * Location: apps/hospital/services/social-history/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types).
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components.
 */

// Contract (client-safe)
export * from "./social-history.contract";

// Errors (client-safe)
export * from "./social-history.errors";

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { SocialHistoryService } from '@/services/social-history/social-history.service'
// import { SocialHistoryRepository } from '@/services/social-history/social-history.repository'
