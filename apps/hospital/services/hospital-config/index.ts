/**
 * Hospital Config Domain Exports
 *
 * NOTE: Only export client-safe code (contracts, errors, types)
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components
 */

// Contract (client-safe)
export * from "./hospital-config.contract";

// Errors (client-safe)
export * from "./hospital-config.errors";

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { HospitalConfigService } from '@/services/hospital-config/hospital-config.service'
// import { HospitalConfigRepository } from '@/services/hospital-config/hospital-config.repository'
