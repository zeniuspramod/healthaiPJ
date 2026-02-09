/**
 * Role Domain Exports
 * Location: apps/hospital/services/role/index.ts
 * 
 * NOTE: Only export client-safe code (contracts, errors, types)
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components
 */

// Contract (client-safe)
export * from './role.contract'

// Errors (client-safe)
export * from './role.errors'

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { RoleService } from '@/services/role/role.service'
// import { RoleRepository } from '@/services/role/role.repository'
