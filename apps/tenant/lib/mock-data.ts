import type { User, Patient } from "./types"

// Define types for mock data
export interface MockIntegration {
  id: string
  name: string
  provider: string
  category: string
  status: string
}

export interface MockIntegrationTemplate {
  id: string
  name: string
  provider: string
  category: string
  description: string
}

export interface MockAppointment {
  id: string
  patientId: string
  doctorId: string
  date: Date
  status: string
}

export interface MockStaffMember {
  id: string
  name: string
  role: string
  department: string
}

export interface MockMessage {
  id: string
  patientId: string
  content: string
  channel: string
  status: string
}

export interface MockInvoice {
  id: string
  patientId: string
  amount: number
  status: string
}

export interface MockPayment {
  id: string
  invoiceId: string
  amount: number
  method: string
}

export interface MockInsuranceClaim {
  id: string
  patientId: string
  claimNumber: string
  status: string
}

export interface MockSurvey {
  id: string
  title: string
  type: string
  status: string
}

export interface MockSurveyResponse {
  id: string
  surveyId: string
  patientId: string
  responses: unknown[]
}

export interface MockSurgery {
  id: string
  patientId: string
  surgeonId: string
  procedureName: string
  status: string
}

export interface MockOperationTheater {
  id: string
  name: string
  otNumber: string
  status: string
}

// Mock users for authentication
export const mockUsers: User[] = []

// Mock patients for basic testing
export const mockPatients: Patient[] = []

// Mock integrations
export const mockIntegrations: MockIntegration[] = []
export const mockIntegrationTemplates: MockIntegrationTemplate[] = []

// Mock appointments
export const mockAppointments: MockAppointment[] = []

// Mock staff members
export const mockStaffMembers: MockStaffMember[] = []

// Mock messages
export const mockMessages: MockMessage[] = []

// Mock invoices, payments, insurance claims
export const mockInvoices: MockInvoice[] = []
export const mockPayments: MockPayment[] = []
export const mockInsuranceClaims: MockInsuranceClaim[] = []

// Mock surveys
export const mockSurveys: MockSurvey[] = []
export const mockSurveyResponses: MockSurveyResponse[] = []

// Mock surgeries and operation theaters
export const mockSurgeries: MockSurgery[] = []
export const mockOperationTheaters: MockOperationTheater[] = []

// Helper functions
export const getPatientById = (id: string) => mockPatients.find((p) => p.id === id)
export const getDoctorById = (id: string) => mockUsers.find((u) => u.id === id)
export const getOperationTheaterById = (id: string) => mockOperationTheaters.find((ot) => ot.id === id)
export const getSurveyResponsesBySurvey = (surveyId: string) =>
  mockSurveyResponses.filter((r) => r.surveyId === surveyId)
