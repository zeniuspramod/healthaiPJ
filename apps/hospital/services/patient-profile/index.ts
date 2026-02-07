/**
 * Patient Profile Domain Exports
 * Location: apps/hospital/services/patient-profile/index.ts
 *
 * NOTE: Only export client-safe code (contracts, types).
 * Repository and Service must be imported directly in API routes.
 */

// Contract (client-safe)
export * from "./profile.contract";

// Error type guard (client-safe)
export { isProfileError } from "./profile.service";

// DO NOT export Repository or Service here!
// import { PatientProfileService } from '@/services/patient-profile/profile.service'
