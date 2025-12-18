// Multi-tenant and User Types
export type UserRole = "super_admin" | "admin" | "doctor" | "nurse" | "receptionist" | "patient"

export interface Tenant {
  id: string
  name: string
  type: "hospital" | "clinic" | "practice"
  address: string
  phone: string
  email: string
  logo?: string
  settings: {
    timezone: string
    workingHours: {
      start: string
      end: string
    }
    appointmentDuration: number // in minutes
  }
  createdAt: Date
}

export interface User {
  id: string
  tenantId: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
  phone: string
  avatar?: string
  isActive: boolean
  createdAt: Date
}

// Patient and Medical Records
export interface Patient {
  id: string
  tenantId: string
  mrn: string // Medical Record Number
  firstName: string
  lastName: string
  dateOfBirth: Date
  gender: "male" | "female" | "other"
  email: string
  phone: string
  address: string
  city?: string
  state?: string
  zipCode?: string
  country?: string
  photoUrl?: string
  communicationChannel?: string
  preferredCommunicationMethod?: string
  primaryLanguage?: string
  advanceDirectives?: string
  familyHistory?: any
  emergencyContactName: string
  emergencyContactRelationship: string
  emergencyContactPhone: string
  insuranceProvider?: string
  insurancePolicyNumber?: string
  insuranceGroupNumber?: string
  bloodType?: string
  allergies: string[]
  chronicConditions: string[]
  createdAt: Date
  updatedAt: Date
  vitalSigns?: VitalSign[]
  careGaps?: CareGap[]
  reminders?: Reminder[]
}

export interface CareGap {
  id: string
  title: string
  description: string
  status: "open" | "closed" | "addressed"
  dueDate?: Date
  priority: "low" | "medium" | "high"
}

export interface Reminder {
  id: string
  title: string
  description?: string
  type: string
  priority: string
  channel: string
  recurrence?: string
  dueDate: string
  status: string
}

export interface VitalSign {
  id: string
  tenantId: string
  patientId: string
  recordedAt: Date
  bloodPressureSystolic?: number
  bloodPressureDiastolic?: number
  heartRate?: number
  temperature?: number
  weight?: number
  height?: number
  bmi?: number
  oxygenSaturation?: number
  painLevel?: number
  respiratoryRate?: number
  recordedBy: string
  recordedByName?: string
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export interface MedicalRecord {
  id: string
  patientId: string
  tenantId: string
  visitDate: Date
  doctorId: string
  chiefComplaint: string
  symptoms: string | null
  diagnosis: string
  prescription: string | null
  // Treatment is not in schema, removing or mapping
  // treatment: string 
  vitalSigns?: {
    temperature?: number
    bloodPressure?: string
    heartRate?: number
    respiratoryRate?: number
    oxygenSaturation?: number
    weight?: number
    height?: number
  }
  notes: string
  followUpDate?: Date
  createdAt: Date
  // Expanded fields
  doctor?: {
    firstName: string
    lastName: string
    role: string
  }
}

export interface Prescription {
  id: string
  medication: string
  dosage: string
  frequency: string
  duration: string
  instructions: string
}

// Appointments
export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "checked-in"
  | "in-progress"
  | "completed"
  | "cancelled"
  | "no-show"
export type AppointmentType = "in-person" | "telehealth" | "follow-up" | "emergency"

export interface Appointment {
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  type: AppointmentType
  status: AppointmentStatus
  scheduledDate: Date
  // Alias for legacy support or FE preference
  appointmentDate?: Date
  duration: number // in minutes
  reason: string
  // Alias
  reasonForVisit?: string
  symptoms?: string[]
  notes?: string
  roomNumber?: string
  telehealth?: {
    meetingUrl: string
    meetingId: string
  }
  createdAt: Date
  updatedAt: Date
  // Expanded fields
  doctor?: {
    firstName: string
    lastName: string
    role: string
    specialization?: string
  }
}

// Doctor/Staff
export interface Doctor extends User {
  role: "doctor"
  specialization: string
  licenseNumber: string
  qualifications: string[]
  experience: number // years
  availability: DoctorAvailability[]
  consultationFee: number
}

export interface DoctorAvailability {
  dayOfWeek: number // 0-6 (Sunday-Saturday)
  slots: {
    start: string // HH:mm format
    end: string
  }[]
}

// Pharmacy & Medication Management
export type MedicationCategory =
  | "antibiotic"
  | "analgesic"
  | "antihypertensive"
  | "antidiabetic"
  | "antihistamine"
  | "other"
export type PrescriptionStatus = "pending" | "dispensed" | "partially-dispensed" | "cancelled"

export interface PrescriptionOrder {
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  medicationCode: string
  medicationName: string
  medicationId?: string | null
  dosage: string
  frequency: string
  duration: string
  quantity: number
  refills: number
  instructions: string
  status: PrescriptionStatus
  prescribedDate: Date
  dispensedBy?: string
  dispensedDate?: Date
  createdAt: Date
  updatedAt: Date
  // Expanded fields
  doctor?: {
    firstName: string
    lastName: string
    role: string
  }
}

// Removed PrescriptionMedication as it is not used in the schema
// export interface PrescriptionMedication ...

// Laboratory & Diagnostics
export type TestStatus = "ordered" | "sample-collected" | "in-progress" | "completed" | "cancelled"
export type ResultStatus = "pending" | "preliminary" | "final" | "amended" | "cancelled" | "completed" | "in-progress" | "sample-collected"
export type CriticalFlag = "normal" | "abnormal" | "critical-low" | "critical-high"

export interface LabOrder {
  id: string
  tenantId: string
  orderNumber: string
  patientId: string
  doctorId: string
  orderDate: Date
  status: TestStatus
  priority: "routine" | "urgent" | "stat"
  tests: LabOrderTest[]
  clinicalNotes?: string
  sampleCollectedBy?: string
  sampleCollectionDate?: Date
  expectedCompletionDate?: Date
  createdAt: Date
  updatedAt: Date
}

export interface LabOrderTest {
  testId: string
  testName: string
  testCode: string
  status: TestStatus
  sampleId?: string
}

export interface LabResult {
  id: string
  tenantId: string
  labOrderId: string
  testId: string
  testName: string
  patientId: string
  resultDate: Date
  status: ResultStatus
  resultItems: TestResultItem[]
  interpretation?: string
  criticalValues: boolean
  reviewedBy?: string
  reviewedDate?: Date
  reportedBy: string
  reportedDate: Date
  createdAt: Date
  updatedAt: Date
  // Expanded fields
  doctor?: {
    firstName: string
    lastName: string
  }
}

export interface TestResultItem {
  parameter: string
  value: string
  unit: string
  normalRange: string
  flag: CriticalFlag
  notes?: string
}

// Messages
export type MessageStatus = "read" | "unread" | "sent" | "delivered" | "failed"
export type MessageChannel = "email" | "sms" | "in-app"

export interface Message {
  id: string
  tenantId: string
  senderId: string
  receiverId: string
  channel: MessageChannel
  status: MessageStatus
  subject?: string
  content: string
  attachments?: string[]
  threadId?: string
  sentAt: Date
  deliveredAt?: Date
  readAt?: Date
  createdAt: Date
  updatedAt: Date
}

// Billing
export type InvoiceStatus = "draft" | "pending" | "paid" | "partially-paid" | "overdue" | "cancelled"
export type PaymentMethod = "cash" | "card" | "insurance" | "bank-transfer" | "check"
export type PaymentStatus = "pending" | "completed" | "failed" | "refunded"

export interface Invoice {
  id: string
  tenantId: string
  patientId: string
  invoiceNumber: string
  invoiceDate: Date
  dueDate: Date
  status: InvoiceStatus
  items: InvoiceItem[]
  subtotal: number
  tax: number
  discount: number
  total: number
  amountPaid: number
  amountDue: number
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export interface InvoiceItem {
  id: string
  description: string
  category: "consultation" | "procedure" | "medication" | "lab-test" | "imaging" | "room-charge" | "other"
  quantity: number
  unitPrice: number
  total: number
}

export interface Payment {
  id: string
  tenantId: string
  invoiceId: string
  patientId: string
  amount: number
  method: PaymentMethod
  status: PaymentStatus
  transactionId?: string
  paymentDate: Date
  notes?: string
  createdAt: Date
}

// Time slot for appointment scheduling
export interface TimeSlot {
  start: Date
  end: Date
  available: boolean
}

// DTOs for API requests
export interface ScheduleAppointmentDto {
  doctorId: string
  patientId: string
  scheduledDate: Date
  duration: number
  reason: string
  type: AppointmentType
  symptoms?: string[]
  notes?: string
}

// Patient Portal Specific Types
export interface PatientUser {
  id: string
  email: string
  firstName: string
  lastName: string
  name: string
  role: 'patient'
  tenantId: string
  patientId: string
  portal: 'patient'
  avatar?: string
}

export interface PatientSession {
  user: PatientUser
}

export interface PatientContext {
  patientId: string
  tenantId: string
  userId: string
  email: string
  name: string
}