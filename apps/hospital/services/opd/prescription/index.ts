/**
 * OPD Prescription Domain Exports
 * Location: apps/hospital/services/opd/prescription/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types).
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components.
 */

// Contract (client-safe)
export * from "./prescription.contract";

// Errors (client-safe)
export * from "./prescription.errors";

// DO NOT export Repository, Service, Helpers, or EPrescription here!
// Import them directly in API routes:
// import { PrescriptionService } from '@/services/opd/prescription/prescription.service'
// import { PrescriptionRepository } from '@/services/opd/prescription/prescription.repository'
