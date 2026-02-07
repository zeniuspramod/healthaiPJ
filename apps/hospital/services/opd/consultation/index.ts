/**
 * OPD Consultation Domain Exports
 * Location: apps/hospital/services/opd/consultation/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types).
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components.
 */

// Contract (client-safe)
export * from "./consultation.contract";

// Errors (client-safe)
export * from "./consultation.errors";

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { ConsultationService } from '@/services/opd/consultation/consultation.service'
// import { ConsultationRepository } from '@/services/opd/consultation/consultation.repository'
