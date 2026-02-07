/**
 * OPD Vitals Domain Exports
 * Location: apps/hospital/services/opd/vitals/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types).
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components.
 */

// Contract (client-safe)
export * from "./vitals.contract";

// Errors (client-safe)
export * from "./vitals.errors";

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { VitalsService } from '@/services/opd/vitals/vitals.service'
// import { VitalsRepository } from '@/services/opd/vitals/vitals.repository'
