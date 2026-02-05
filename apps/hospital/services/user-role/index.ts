/**
 * UserRole Domain Exports
 * Location: apps/hospital/services/user-role/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types)
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components
 */

// Contract (client-safe)
export * from "./user-role.contract";

// Errors (client-safe)
export * from "./user-role.errors";

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { UserRoleService } from '@/services/user-role/user-role.service'
// import { UserRoleRepository } from '@/services/user-role/user-role.repository'
