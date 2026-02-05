/**
 * Attendance Domain Exports
 * Location: apps/hospital/services/attendance/index.ts
 * 
 * NOTE: Only export contract types and constants here.
 * Repository and Service should be imported directly in API routes.
 */

// Contract - Safe for client components
export * from './attendance.contract'

// Errors - Safe for client components
export * from './attendance.errors'

// NOTE: Repository and Service are NOT exported here to prevent
// server-side code from being bundled into client components.
// Import them directly in API routes:
//   import { AttendanceRepository } from '@/services/attendance/attendance.repository'
//   import { AttendanceService } from '@/services/attendance/attendance.service'
