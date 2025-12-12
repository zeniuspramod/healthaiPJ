import type { User, Patient } from "./types"

// Mock users for authentication
export const mockUsers: User[] = []

// Mock patients for basic testing
export const mockPatients: Patient[] = []

// Mock integrations
export const mockIntegrations: any[] = []
export const mockIntegrationTemplates: any[] = []

// Mock appointments
export const mockAppointments: any[] = []

// Mock staff members
export const mockStaffMembers: any[] = []

// Mock messages
export const mockMessages: any[] = []

// Mock invoices, payments, insurance claims
export const mockInvoices: any[] = []
export const mockPayments: any[] = []
export const mockInsuranceClaims: any[] = []

// Mock surveys
export const mockSurveys: any[] = []
export const mockSurveyResponses: any[] = []

// Mock surgeries and operation theaters
export const mockSurgeries: any[] = []
export const mockOperationTheaters: any[] = []

// Helper functions
export const getPatientById = (id: string) => mockPatients.find(p => p.id === id)
export const getDoctorById = (id: string) => mockUsers.find(u => u.id === id)
export const getOperationTheaterById = (id: string) => mockOperationTheaters.find(ot => ot.id === id)
export const getSurveyResponsesBySurvey = (surveyId: string) => mockSurveyResponses.filter((r: any) => r.surveyId === surveyId)
