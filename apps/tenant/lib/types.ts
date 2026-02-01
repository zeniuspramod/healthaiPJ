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
  familyHistory?: Record<string, unknown>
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
  aiInsights?: Record<string, unknown>[]
  journeyStages?: Record<string, unknown>[]
  appointments?: Appointment[]
  medicalRecords?: MedicalRecord[]
  treatmentPlans?: TreatmentPlan[]
  invoices?: Invoice[]
  prescriptionOrders?: PrescriptionOrder[]
  labOrders?: LabOrder[]
  symptomLogs?: Record<string, unknown>[]
  consents?: Record<string, unknown>[]
  surveyResponses?: Record<string, unknown>[]
  conditions?: Record<string, unknown>[]
  insurancePolicies?: Record<string, unknown>[]
  surgeries?: Record<string, unknown>[]
  lifestyle?: Record<string, unknown>
  socialDeterminants?: Record<string, unknown>
  mentalHealthAssessments?: Record<string, unknown>[]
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
  symptoms: string[]
  diagnosis: string
  treatment: string
  prescriptions: Prescription[]
  vitalSigns: {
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
  appointmentDate: Date
  duration: number // in minutes
  reasonForVisit: string
  symptoms?: string[]
  notes?: string
  metadata?: {
    completionData?: {
      diagnosis: string
      prescription: string
      remarks: string
      followUpRequired: boolean
      followUpNotes: string
    }
    completedAt?: string
    [key: string]: any
  }
  roomNumber?: string
  telehealth?: {
    meetingUrl: string
    meetingId: string
  }
  createdAt: Date
  updatedAt: Date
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

// Comprehensive Staff Management Types
export interface StaffMember extends User {
  employeeId: string
  department: string
  position: string
  specialization?: string
  licenseNumber?: string
  licenseExpiry?: Date
  qualifications: string[]
  certifications: Certification[]
  experience: number // years
  joinDate: Date
  employmentType: "full-time" | "part-time" | "contract" | "temporary"
  salary?: number
  emergencyContact: {
    name: string
    relationship: string
    phone: string
  }
  address: string
  dateOfBirth: Date
  bloodType?: string
  skills: string[]
  languages: string[]
  performanceRating?: number // 0-5
  lastReviewDate?: Date
}

export interface Certification {
  id: string
  name: string
  issuingOrganization: string
  issueDate: Date
  expiryDate?: Date
  certificateNumber: string
  status: "active" | "expired" | "pending-renewal"
}

export interface Department {
  id: string
  tenantId: string
  name: string
  description: string
  headOfDepartment: string
  staffCount: number
  budget?: number
  location: string
  phone: string
  email: string
  createdAt: Date
}

export interface Specialist extends StaffMember {
  role: "doctor"
  specialization: string
  subspecialties: string[]
  boardCertifications: string[]
  consultationFee: number
  followUpFee: number
  availability: DoctorAvailability[]
  acceptingNewPatients: boolean
  rating?: number
  totalConsultations: number
  yearsOfExperience: number
}

export interface OnCallSchedule {
  id: string
  tenantId: string
  specialistId: string
  specialistName: string
  specialization: string
  startDateTime: Date
  endDateTime: Date
  status: "scheduled" | "active" | "completed" | "cancelled"
  priority: "primary" | "backup"
  contactNumber: string
  notes?: string
  createdAt: Date
}

export interface Shift {
  id: string
  tenantId: string
  staffId: string
  staffName: string
  role: UserRole
  department: string
  shiftDate: Date
  startTime: string // HH:mm
  endTime: string // HH:mm
  shiftType: "morning" | "afternoon" | "night" | "rotating"
  status: "scheduled" | "in-progress" | "completed" | "cancelled" | "no-show"
  breakDuration: number // minutes
  actualStartTime?: Date
  actualEndTime?: Date
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export interface ShiftTemplate {
  id: string
  tenantId: string
  name: string
  department: string
  role: UserRole
  startTime: string
  endTime: string
  shiftType: "morning" | "afternoon" | "night" | "rotating"
  breakDuration: number
  daysOfWeek: number[] // 0-6
  isActive: boolean
}

export interface LeaveRequest {
  id: string
  tenantId: string
  staffId: string
  staffName: string
  leaveType: "sick" | "vacation" | "personal" | "emergency" | "maternity" | "paternity"
  startDate: Date
  endDate: Date
  days: number
  reason: string
  status: "pending" | "approved" | "rejected" | "cancelled"
  approvedBy?: string
  approvalDate?: Date
  rejectionReason?: string
  createdAt: Date
  updatedAt: Date
}

export interface Attendance {
  id: string
  tenantId: string
  staffId: string
  date: Date
  checkInTime?: Date
  checkOutTime?: Date
  status: "present" | "absent" | "late" | "half-day" | "on-leave"
  workHours?: number
  notes?: string
  createdAt: Date
}

export type MessageStatus = "read" | "unread" | "sent" | "delivered" | "failed"

export interface Message {
  id: string
  tenantId: string
  patientId: string
  channel: MessageChannel
  status: MessageStatus
  subject?: string
  content: string
  sentAt: Date
  deliveredAt?: Date
  readAt?: Date
}

// Analytics
export interface OperationalMetrics {
  tenantId: string
  date: Date
  totalAppointments: number
  completedAppointments: number
  cancelledAppointments: number
  noShows: number
  averageWaitTime: number // in minutes
  patientSatisfaction: number // 0-5 rating
  revenue: number
}

// AI Features
export interface AISymptomAnalysis {
  id: string
  patientId: string
  symptoms: string[]
  analysis: {
    possibleConditions: {
      condition: string
      probability: number
      severity: "low" | "medium" | "high" | "critical"
    }[]
    recommendedActions: string[]
    urgencyLevel: "routine" | "urgent" | "emergency"
  }
  createdAt: Date
}

export interface AIScheduleSuggestion {
  doctorId: string
  suggestedSlots: {
    date: Date
    time: string
    confidence: number
  }[]
  reasoning: string
}

// Inpatient Management
export type AdmissionStatus = "admitted" | "in-treatment" | "discharged" | "transferred"
export type BedStatus = "available" | "occupied" | "maintenance" | "reserved"
export type WardType = "general" | "icu" | "emergency" | "maternity" | "pediatric" | "surgical"

export interface Ward {
  id: string
  tenantId: string
  name: string
  type: WardType
  floor: number
  capacity: number
  occupiedBeds: number
  nurseInCharge: string
  phone: string
}

export interface Bed {
  id: string
  tenantId: string
  wardId: string
  bedNumber: string
  status: BedStatus
  features: string[] // e.g., "Ventilator", "Cardiac Monitor"
  dailyRate: number
}

export interface Admission {
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  bedId?: string
  admissionDate: Date
  dischargeDate?: Date
  status: AdmissionStatus
  admissionType: "emergency" | "planned" | "transfer"
  diagnosis: string
  symptoms: string[]
  treatmentPlan: string
  notes: string
  estimatedDischargeDate?: Date
  createdAt: Date
  updatedAt: Date
}

export interface BedAssignment {
  id: string
  tenantId: string
  admissionId: string
  bedId: string
  assignedDate: Date
  releasedDate?: Date
  notes?: string
}

// Outpatient Management
export type ConsultationStatus = "waiting" | "in-consultation" | "completed" | "cancelled"
export type VisitType = "new" | "follow-up" | "emergency"

export interface OutpatientVisit {
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  visitDate: Date
  visitType: VisitType
  status: ConsultationStatus
  queueNumber: number
  checkInTime: Date
  consultationStartTime?: Date
  consultationEndTime?: Date
  chiefComplaint: string
  symptoms: string[]
  vitalSigns?: {
    bloodPressure: string
    heartRate: number
    temperature: number
    respiratoryRate: number
    oxygenSaturation: number
    weight?: number
  }
  diagnosis?: string
  prescriptions?: Prescription[]
  labOrders?: string[]
  followUpDate?: Date
  notes?: string
  consultationFee: number
  createdAt: Date
  updatedAt: Date
}

export interface ConsultationQueue {
  id: string
  tenantId: string
  doctorId: string
  date: Date
  visits: OutpatientVisit[]
  currentQueueNumber: number
}

// Billing & Revenue Cycle Management
export type InvoiceStatus = "draft" | "pending" | "paid" | "partially-paid" | "overdue" | "cancelled"
export type PaymentMethod = "cash" | "card" | "insurance" | "bank-transfer" | "check"
export type PaymentStatus = "pending" | "completed" | "failed" | "refunded"
export type ClaimStatus = "draft" | "submitted" | "under-review" | "approved" | "rejected" | "paid"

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

export interface InsuranceClaim {
  id: string
  tenantId: string
  patientId: string
  invoiceId: string
  claimNumber: string
  insuranceProvider: string
  policyNumber: string
  claimAmount: number
  approvedAmount?: number
  status: ClaimStatus
  submittedDate: Date
  reviewedDate?: Date
  paidDate?: Date
  rejectionReason?: string
  notes?: string
  createdAt: Date
  updatedAt: Date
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
export type StockStatus = "in-stock" | "low-stock" | "out-of-stock" | "expired"

export interface Medication {
  id: string
  tenantId: string
  name: string
  genericName: string
  category: MedicationCategory
  manufacturer: string
  dosageForm: string // tablet, capsule, syrup, injection, etc.
  strength: string
  unitPrice: number
  stockQuantity: number
  reorderLevel: number
  expiryDate: Date
  batchNumber: string
  status: StockStatus
  description?: string
  sideEffects?: string[]
  contraindications?: string[]
  createdAt: Date
  updatedAt: Date
}

export interface PrescriptionOrder {
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  prescriptionDate: Date
  status: PrescriptionStatus
  medications: PrescriptionMedication[]
  notes?: string
  dispensedBy?: string
  dispensedDate?: Date
  createdAt: Date
  updatedAt: Date
}

export interface PrescriptionMedication {
  medicationId: string
  medicationName: string
  dosage: string
  frequency: string
  duration: string
  quantity: number
  instructions: string
  dispensedQuantity?: number
}

export interface PharmacyTransaction {
  id: string
  tenantId: string
  prescriptionOrderId: string
  patientId: string
  transactionDate: Date
  items: PharmacyTransactionItem[]
  subtotal: number
  tax: number
  total: number
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  createdAt: Date
}

export interface PharmacyTransactionItem {
  medicationId: string
  medicationName: string
  quantity: number
  unitPrice: number
  total: number
}

export interface StockMovement {
  id: string
  tenantId: string
  medicationId: string
  movementType: "purchase" | "dispensed" | "returned" | "expired" | "adjustment"
  quantity: number
  previousStock: number
  newStock: number
  reference?: string
  notes?: string
  createdAt: Date
}

// Laboratory & Diagnostics
export type TestCategory =
  | "hematology"
  | "biochemistry"
  | "microbiology"
  | "immunology"
  | "pathology"
  | "radiology"
  | "other"
export type TestStatus = "ordered" | "sample-collected" | "in-progress" | "completed" | "cancelled"
export type SampleType = "blood" | "urine" | "stool" | "tissue" | "swab" | "other"
export type ResultStatus = "pending" | "preliminary" | "final" | "amended" | "cancelled"
export type CriticalFlag = "normal" | "abnormal" | "critical-low" | "critical-high"

export interface LabTest {
  id: string
  tenantId: string
  code: string
  name: string
  category: TestCategory
  sampleType: SampleType
  description: string
  normalRange?: string
  unit?: string
  turnaroundTime: number // in hours
  price: number
  requiresFasting: boolean
  instructions?: string
  createdAt: Date
  updatedAt: Date
}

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

export interface LabSample {
  id: string
  tenantId: string
  labOrderId: string
  sampleNumber: string
  sampleType: SampleType
  collectionDate: Date
  collectedBy: string
  receivedDate?: Date
  receivedBy?: string
  status: "collected" | "received" | "processing" | "completed" | "rejected"
  rejectionReason?: string
  notes?: string
  createdAt: Date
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
  results: TestResultItem[]
  interpretation?: string
  criticalValues: boolean
  reviewedBy?: string
  reviewedDate?: Date
  reportedBy: string
  reportedDate: Date
  createdAt: Date
  updatedAt: Date
}

export interface TestResultItem {
  parameter: string
  value: string
  unit: string
  normalRange: string
  flag: CriticalFlag
  notes?: string
}

export interface ImagingOrder {
  id: string
  tenantId: string
  orderNumber: string
  patientId: string
  doctorId: string
  orderDate: Date
  imagingType: "x-ray" | "ct-scan" | "mri" | "ultrasound" | "pet-scan" | "other"
  bodyPart: string
  status: TestStatus
  priority: "routine" | "urgent" | "stat"
  clinicalIndication: string
  scheduledDate?: Date
  completedDate?: Date
  radiologistId?: string
  findings?: string
  impression?: string
  createdAt: Date
  updatedAt: Date
}

// Treatment Planning & Clinical Pathways
export type TreatmentPlanStatus = "draft" | "active" | "on-hold" | "completed" | "discontinued"
export type PathwayStatus = "not-started" | "in-progress" | "completed" | "deviated"
export type GoalStatus = "not-started" | "in-progress" | "achieved" | "not-achieved"
export type TaskStatus = "pending" | "in-progress" | "completed" | "cancelled" | "overdue"

export interface TreatmentPlan {
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  diagnosis: string
  startDate: Date
  endDate?: Date
  status: TreatmentPlanStatus
  goals: TreatmentGoal[]
  interventions: TreatmentIntervention[]
  medications: PlanMedication[]
  careTeam: CareTeamMember[]
  notes?: string
  reviewDate?: Date
  createdAt: Date
  updatedAt: Date
}

export interface TreatmentGoal {
  id: string
  description: string
  targetDate: Date
  status: GoalStatus
  progress: number // 0-100
  notes?: string
}

export interface TreatmentIntervention {
  id: string
  type: "procedure" | "therapy" | "counseling" | "monitoring" | "lifestyle" | "other"
  description: string
  frequency: string
  duration: string
  assignedTo?: string
  status: TaskStatus
  notes?: string
}

export interface PlanMedication {
  medicationId: string
  medicationName: string
  dosage: string
  frequency: string
  startDate: Date
  endDate?: Date
  indication: string
  status: "active" | "discontinued" | "completed"
}

export interface CareTeamMember {
  userId: string
  name: string
  role: string
  specialization?: string
  responsibilities: string[]
}

export interface ClinicalPathway {
  id: string
  tenantId: string
  name: string
  condition: string
  description: string
  phases: PathwayPhase[]
  isActive: boolean
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

export interface PathwayPhase {
  id: string
  name: string
  description: string
  durationDays: number
  tasks: PathwayTask[]
  milestones: string[]
}

export interface PathwayTask {
  id: string
  description: string
  type: "assessment" | "intervention" | "medication" | "lab-test" | "imaging" | "consultation" | "education"
  dayNumber: number
  assignedRole: string
  isRequired: boolean
}

export interface PatientPathway {
  id: string
  tenantId: string
  patientId: string
  pathwayId: string
  pathwayName: string
  startDate: Date
  expectedEndDate: Date
  actualEndDate?: Date
  status: PathwayStatus
  currentPhase: number
  completedTasks: string[]
  deviations: PathwayDeviation[]
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export interface PathwayDeviation {
  id: string
  date: Date
  reason: string
  action: string
  recordedBy: string
}

export interface ProgressNote {
  id: string
  tenantId: string
  patientId: string
  treatmentPlanId?: string
  authorId: string
  authorName: string
  authorRole: string
  noteDate: Date
  noteType: "progress" | "assessment" | "consultation" | "discharge" | "other"
  subjective?: string
  objective?: string
  assessment?: string
  plan?: string
  notes: string
  createdAt: Date
  updatedAt: Date
}

// Surgery & OT Management
export type SurgeryStatus = "scheduled" | "pre-op" | "in-progress" | "completed" | "cancelled" | "postponed"
export type SurgeryType = "elective" | "emergency" | "urgent"
export type AnesthesiaType = "general" | "regional" | "local" | "sedation"
export type OTStatus = "available" | "occupied" | "maintenance" | "reserved"

export interface OperationTheater {
  id: string
  tenantId: string
  name: string
  otNumber: string
  floor: number
  status: OTStatus
  equipment: string[]
  specialization?: string[]
  capacity: number
  dailyRate: number
}

export interface Surgery {
  id: string
  tenantId: string
  patientId: string
  surgeonId: string
  otId: string
  surgeryType: SurgeryType
  procedureName: string
  procedureCode?: string
  scheduledDate: Date
  estimatedDuration: number // in minutes
  actualStartTime?: Date
  actualEndTime?: Date
  status: SurgeryStatus
  anesthesiaType: AnesthesiaType
  anesthesiologistId?: string
  surgicalTeam: SurgicalTeamMember[]
  preOpAssessment?: PreOpAssessment
  postOpCare?: PostOpCare
  complications?: string[]
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export interface SurgicalTeamMember {
  userId: string
  name: string
  role: "surgeon" | "assistant-surgeon" | "anesthesiologist" | "nurse" | "technician"
  specialization?: string
}

export interface PreOpAssessment {
  assessmentDate: Date
  assessedBy: string
  vitalSigns: {
    bloodPressure: string
    heartRate: number
    temperature: number
    respiratoryRate: number
    oxygenSaturation: number
  }
  labResults: string[]
  imagingResults: string[]
  medicalHistory: string
  allergies: string[]
  currentMedications: string[]
  fastingStatus: boolean
  consentSigned: boolean
  riskAssessment: "low" | "medium" | "high"
  notes?: string
}

export interface PostOpCare {
  recoveryStartTime: Date
  recoveryEndTime?: Date
  vitalSigns: {
    bloodPressure: string
    heartRate: number
    temperature: number
    respiratoryRate: number
    oxygenSaturation: number
    painLevel: number // 0-10
  }[]
  medications: string[]
  complications?: string[]
  dischargeInstructions?: string
  followUpDate?: Date
  notes?: string
}

export interface OTSchedule {
  id: string
  tenantId: string
  otId: string
  date: Date
  surgeries: Surgery[]
  maintenanceSlots?: {
    startTime: Date
    endTime: Date
    reason: string
  }[]
}

// Survey Management
export type SurveyStatus = "draft" | "active" | "completed" | "archived"
export type SurveyType =
  | "satisfaction"
  | "pain-assessment"
  | "quality-of-life"
  | "pre-visit"
  | "post-visit"
  | "discharge"
  | "custom"
export type QuestionType = "multiple-choice" | "rating" | "text" | "yes-no" | "scale"

export interface Survey {
  id: string
  tenantId: string
  title: string
  description: string
  type: SurveyType
  status: SurveyStatus
  questions: SurveyQuestion[]
  targetAudience: "all-patients" | "specific-condition" | "post-procedure" | "custom"
  createdBy: string
  createdAt: Date
  updatedAt: Date
}

export interface SurveyQuestion {
  id: string
  question: string
  type: QuestionType
  required: boolean
  options?: string[] // for multiple-choice
  scaleMin?: number // for scale questions
  scaleMax?: number
  scaleLabels?: { min: string; max: string }
}

export interface SurveyResponse {
  id: string
  tenantId: string
  surveyId: string
  patientId: string
  responses: QuestionResponse[]
  completedAt: Date
  score?: number
  notes?: string
}

export interface QuestionResponse {
  questionId: string
  question: string
  answer: string | number
  type: QuestionType
}

export interface SurveyAnalytics {
  surveyId: string
  totalResponses: number
  averageScore?: number
  completionRate: number
  responsesByQuestion: {
    questionId: string
    question: string
    responses: { answer: string; count: number }[]
  }[]
}

// Integration Hub types for managing system integrations
export type IntegrationCategory =
  | "communication"
  | "ai-model"
  | "external-system"
  | "insurance"
  | "email"
  | "sso-auth"
  | "payment"
  | "other"

export type IntegrationStatus = "active" | "inactive" | "error" | "configuring"

export interface Integration {
  id: string
  tenantId: string
  name: string
  provider: string
  category: IntegrationCategory
  description: string
  status: IntegrationStatus
  isConfigured: boolean
  logo?: string
  config: IntegrationConfig
  healthCheck?: {
    lastChecked: Date
    status: "healthy" | "degraded" | "down"
    responseTime?: number
    errorMessage?: string
  }
  usage?: {
    requestsToday: number
    requestsThisMonth: number
    lastUsed?: Date
  }
  createdAt: Date
  updatedAt: Date
}

export interface IntegrationConfig {
  [key: string]: string | number | boolean | undefined
  // Common fields
  apiKey?: string
  apiSecret?: string
  apiUrl?: string
  webhookUrl?: string
  // Communication specific
  senderId?: string
  accountSid?: string
  authToken?: string
  phoneNumber?: string
  // AI Model specific
  model?: string
  temperature?: number
  maxTokens?: number
  // SSO specific
  clientId?: string
  clientSecret?: string
  redirectUri?: string
  domain?: string
  // Email specific
  smtpHost?: string
  smtpPort?: number
  username?: string
  password?: string
  fromEmail?: string
  fromName?: string
  // Insurance specific
  providerId?: string
  payerId?: string
  submitterNpi?: string
  // External System specific
  endpoint?: string
  authType?: "api-key" | "oauth" | "basic" | "none"
}

export interface IntegrationTemplate {
  id: string
  name: string
  provider: string
  category: IntegrationCategory
  description: string
  logo?: string
  configFields: IntegrationConfigField[]
  documentation?: string
  isPopular: boolean
}

export interface IntegrationConfigField {
  key: string
  label: string
  type: "text" | "password" | "number" | "url" | "select" | "boolean"
  required: boolean
  placeholder?: string
  description?: string
  options?: { label: string; value: string }[]
  defaultValue?: string | number | boolean
}

// Referral Management types
export type ReferralStatus = "pending" | "accepted" | "rejected" | "completed" | "cancelled"
export type ReferralPriority = "routine" | "urgent" | "emergency"
export type ReferralType = "specialist" | "facility" | "diagnostic" | "therapy"

export interface Referral {
  id: string
  tenantId: string
  patientId: string
  referringDoctorId: string
  referringDoctorName: string
  referralType: ReferralType
  referToSpecialist?: string
  referToFacility?: string
  referToSpecialization?: string
  priority: ReferralPriority
  status: ReferralStatus
  reason: string
  clinicalSummary: string
  diagnosis: string
  relevantHistory: string[]
  currentMedications: string[]
  attachments?: string[]
  requestedDate: Date
  appointmentDate?: Date
  responseDate?: Date
  responseNotes?: string
  followUpRequired: boolean
  createdAt: Date
  updatedAt: Date
}

// Triage Management types
export type TriageLevel =
  | "level-1-resuscitation"
  | "level-2-emergent"
  | "level-3-urgent"
  | "level-4-less-urgent"
  | "level-5-non-urgent"
export type TriageStatus = "waiting" | "in-assessment" | "assigned" | "admitted" | "discharged"

export interface TriageAssessment {
  id: string
  tenantId: string
  patientId: string
  arrivalTime: Date
  triageTime: Date
  triageNurseId: string
  triageNurseName: string
  chiefComplaint: string
  symptoms: string[]
  vitalSigns: {
    bloodPressure: string
    heartRate: number
    temperature: number
    respiratoryRate: number
    oxygenSaturation: number
    painLevel: number // 0-10
    consciousness: "alert" | "verbal" | "pain" | "unresponsive"
  }
  triageLevel: TriageLevel
  status: TriageStatus
  allergies: string[]
  currentMedications: string[]
  medicalHistory: string[]
  assignedDoctorId?: string
  assignedDoctorName?: string
  assignedTime?: Date
  waitTime?: number // in minutes
  disposition?: "admitted" | "discharged" | "transferred" | "left-without-treatment"
  dispositionTime?: Date
  notes: string
  createdAt: Date
  updatedAt: Date
}

export interface TriageQueue {
  id: string
  tenantId: string
  date: Date
  assessments: TriageAssessment[]
  statistics: {
    totalPatients: number
    byTriageLevel: Record<TriageLevel, number>
    averageWaitTime: number
    longestWaitTime: number
  }
}

type MessageChannel = "email" | "sms" | "in-app"
