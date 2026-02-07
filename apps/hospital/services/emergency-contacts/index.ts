/**
 * Emergency Contact Domain Exports
 * Location: apps/hospital/services/emergency-contacts/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types).
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components.
 */

// Contract (client-safe)
export * from "./emergency-contact.contract";

// Errors (client-safe)
export * from "./emergency-contact.errors";

// Helpers (client-safe response mapper and error handler)
export {
  toEmergencyContactResponse,
  handleEmergencyContactError,
} from "./emergency-contact.helpers";

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { EmergencyContactService } from '@/services/emergency-contacts/emergency-contact.service'
// import { EmergencyContactRepository } from '@/services/emergency-contacts/emergency-contact.repository'
