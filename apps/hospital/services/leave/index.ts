/**
 * Leave Domain Exports
 * Location: apps/hospital/services/leave/index.ts
 * 
 * NOTE: Only export client-safe code (contracts, errors, types)
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components
 */

// Contract (client-safe)
export * from './leave.contract'

// Errors (client-safe)
export * from './leave.errors'

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { LeaveService } from '@/services/leave/leave.service'
// import { LeaveRepository } from '@/services/leave/leave.repository'
