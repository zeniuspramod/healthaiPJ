/**
 * Department Domain Exports
 * Location: apps/hospital/services/department/index.ts
 * 
 * NOTE: Only export client-safe code (contracts, errors, types)
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components
 */

// Contract (client-safe)
export * from './department.contract'

// Errors (client-safe)
export * from './department.errors'

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { DepartmentService } from '@/services/department/department.service'
// import { DepartmentRepository } from '@/services/department/department.repository'
