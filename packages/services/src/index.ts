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
export * from './platform/appointment-notification-service'
export * from './platform/subdomain-service'
export * from './platform/tenant-diagnostic-service'
export * from './platform/tenant-diagnostic-service'
export * from './platform/cleanup-orchestration-service'

export * from './platform/tenant-config-service'
export * from './platform/billing-service'
export { LicenseValidationService } from './platform/license-validation-service'

// Integration Services
export * from './integrations/integration-configuration-service'
export * from './integrations/integration-inheritance-service'
export * from './integrations/encryption'

// Integrations Adapters & Types
export * from './integrations/types'
export * from './integrations/adapters'

// Telehealth
export * from './telehealth-service'

// Utils
export * from './utils/calendar'

// API Clients
export * from './api-clients/super-admin-api-client'

// Re-export types from Database (Application Schema)
import { ApplicationTypes, ManagementTypes } from '@healthai/database'

// Infrastructure
export * from './infrastructure/shared-database-client'
export * from './infrastructure/database-configuration-service'
export * from './infrastructure/database-encryption-service'
export * from './infrastructure/database-isolation-service'

export type Appointment = ApplicationTypes.Appointment
export type MedicalRecord = ApplicationTypes.MedicalRecord
export type Patient = ApplicationTypes.Patient
export type PrescriptionOrder = ApplicationTypes.PrescriptionOrder
export type LabResult = ApplicationTypes.LabResult
export type VitalSign = ApplicationTypes.VitalSign
export type User = ApplicationTypes.User
export type Tenant = ManagementTypes.Tenant // Tenant is in Management now
