/**
 * StaffMember Domain Exports
 * Location: apps/hospital/services/staff-member/index.ts
 * 
 * NOTE: Only export client-safe code (contracts, errors, types)
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components
 */

// Contract (client-safe)
export * from './staff-member.contract'

// Errors (client-safe)
export * from './staff-member.errors'

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { StaffMemberService } from '@/services/staff-member/staff-member.service'
// import { StaffMemberRepository } from '@/services/staff-member/staff-member.repository'
