/**
 * Staff Provisioning Domain Exports
 * Location: apps/hospital/services/staff-provisioning/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types)
 * Service must be imported directly in API routes
 * to avoid bundling server-side code in client components
 */

// Contract (client-safe)
export * from "./staff-provisioning.contract";

// Errors (client-safe)
export * from "./staff-provisioning.errors";

// DO NOT export Service here!
// Import it directly in API routes:
// import { StaffProvisioningService } from '@/services/staff-provisioning/staff-provisioning.service'
