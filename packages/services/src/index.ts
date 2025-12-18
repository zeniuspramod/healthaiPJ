export * from './patient-service'
export * from './appointment-service'
export * from './utils/mrn-generator'
export * from './auth-service'
export * from './medical-record-service'

// Platform Services
export * from './platform/tenant-service'
export * from './platform/audit-service'
export * from './platform/tenant-hierarchy-service'
export * from './platform/administrator-provisioning-service'
export * from './platform/tenant-notification-service'
export * from './platform/subdomain-service'
export * from './platform/tenant-diagnostic-service'
export * from './platform/cleanup-orchestration-service'

// Infrastructure Services
export * from './infrastructure/database-configuration-service'
export * from './infrastructure/database-isolation-service'
export * from './infrastructure/database-encryption-service'
export * from './infrastructure/shared-database-client'
export * from './infrastructure/postgres-cleanup-service'

// Integrations
export * from './integrations/types'
export * from './integrations/email/resend'
export * from './integrations/email/sendgrid'

// Re-export types from Database (Application Schema)
import { ApplicationTypes, ManagementTypes } from '@healthai/database'

export type Appointment = ApplicationTypes.Appointment
export type MedicalRecord = ApplicationTypes.MedicalRecord
export type Patient = ApplicationTypes.Patient
export type PrescriptionOrder = ApplicationTypes.PrescriptionOrder
export type LabResult = ApplicationTypes.LabResult
export type VitalSign = ApplicationTypes.VitalSign
export type User = ApplicationTypes.User
export type Tenant = ManagementTypes.Tenant // Tenant is in Management now
