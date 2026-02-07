/**
 * Appointment Domain Exports
 * Location: apps/hospital/services/appointments/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types, helpers).
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components.
 */

// Contract (client-safe)
export * from "./appointment.contract";

// Errors (client-safe)
export * from "./appointment.errors";

// Helpers (client-safe)
export * from "./appointment.helpers";

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { AppointmentService } from '@/services/appointments/appointment.service'
// import { AppointmentRepository } from '@/services/appointments/appointment.repository'
