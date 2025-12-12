import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from './route'

// Mock the middleware and database helpers
vi.mock('@/lib/middleware/external-api-auth', () => ({
  protectExternalApiRoute: vi.fn((handler) => handler),
  requireCaller: vi.fn(() => (handler: any) => handler),
  rateLimit: vi.fn(() => (handler: any) => handler),
  combineExternalMiddleware: vi.fn((...middlewares) => (handler: any) => handler),
}))

vi.mock('@/lib/middleware/database-helpers', () => ({
  findManyTenantFiltered: vi.fn(),
  findFirstTenantFiltered: vi.fn(),
}))

// Mock Prisma Client
const mockPrismaClient = {
  patient: {
    findUnique: vi.fn(),
  },
  $disconnect: vi.fn(),
}

vi.mock('@prisma/client', () => ({
  PrismaClient: vi.fn().mockImplementation(() => mockPrismaClient),
}))

const { findManyTenantFiltered, findFirstTenantFiltered } = await import('@/lib/middleware/database-helpers')

describe('GET /api/external/patients/[id]/appointments', () => {
  const mockPatient = {
    id: 'patient-123',
    tenantId: 'tenant-456',
    firstName: 'John',
    lastName: 'Doe',
    mrn: 'MRN-001',
  }

  const mockAppointments = [
    {
      id: 'appt-1',
      patientId: 'patient-123',
      doctorId: 'doctor-1',
      appointmentDate: new Date('2023-12-15T10:00:00Z'),
      duration: 30,
      type: 'consultation',
      status: 'scheduled',
      reasonForVisit: 'Regular checkup',
      doctor: {
        id: 'doctor-1',
        firstName: 'Dr. Jane',
        lastName: 'Smith',
        role: 'doctor',
      },
      telehealthSession: null,
    },
    {
      id: 'appt-2',
      patientId: 'patient-123',
      doctorId: 'doctor-2',
      appointmentDate: new Date('2023-12-20T14:00:00Z'),
      duration: 45,
      type: 'follow-up',
      status: 'completed',
      reasonForVisit: 'Follow-up visit',
      doctor: {
        id: 'doctor-2',
        firstName: 'Dr. Bob',
        lastName: 'Johnson',
        role: 'doctor',
      },
      telehealthSession: {
        id: 'session-1',
        provider: 'daily',
        status: 'completed',
        roomUrl: 'https://example.daily.co/room',
      },
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should return appointments for a valid patient', async () => {
    mockPrismaClient.patient.findUnique.mockResolvedValue(mockPatient)
    vi.mocked(findManyTenantFiltered).mockResolvedValueOnce(mockAppointments).mockResolvedValueOnce(mockAppointments)

    const request = new NextRequest('http://localhost:3001/api/external/patients/patient-123/appointments')
    
    const response = await GET(request, { authenticatedCaller: 'patient-portal' } as any)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(data.data.appointments).toHaveLength(2)
    expect(data.data.patient.id).toBe('patient-123')
    expect(data.data.total).toBe(2)
  })

  it('should filter appointments by status', async () => {
    const scheduledAppointments = [mockAppointments[0]]
    
    mockPrismaClient.patient.findUnique.mockResolvedValue(mockPatient)
    vi.mocked(findManyTenantFiltered).mockResolvedValueOnce(scheduledAppointments).mockResolvedValueOnce(scheduledAppointments)

    const request = new NextRequest('http://localhost:3001/api/external/patients/patient-123/appointments?status=scheduled')
    
    const response = await GET(request, { authenticatedCaller: 'patient-portal' } as any)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(data.data.appointments).toHaveLength(1)
    expect(data.data.appointments[0].status).toBe('scheduled')
  })

  it('should filter appointments by date range', async () => {
    mockPrismaClient.patient.findUnique.mockResolvedValue(mockPatient)
    vi.mocked(findManyTenantFiltered).mockResolvedValueOnce(mockAppointments).mockResolvedValueOnce(mockAppointments)

    const request = new NextRequest('http://localhost:3001/api/external/patients/patient-123/appointments?from=2023-12-14&to=2023-12-16')
    
    const response = await GET(request, { authenticatedCaller: 'patient-portal' } as any)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    
    // Verify that findManyTenantFiltered was called with date filters
    expect(findManyTenantFiltered).toHaveBeenCalledWith(
      mockPatient.tenantId,
      'appointment',
      expect.objectContaining({
        where: expect.objectContaining({
          appointmentDate: expect.objectContaining({
            gte: expect.any(Date),
            lte: expect.any(Date),
          }),
        }),
      })
    )
  })

  it('should return 404 for non-existent patient', async () => {
    mockPrismaClient.patient.findUnique.mockResolvedValue(null)

    const request = new NextRequest('http://localhost:3001/api/external/patients/non-existent/appointments')
    
    const response = await GET(request, { authenticatedCaller: 'patient-portal' } as any)
    const data = await response.json()

    expect(response.status).toBe(404)
    expect(data.success).toBe(false)
    expect(data.error.code).toBe('PATIENT_NOT_FOUND')
  })

  it('should return 400 for missing patient ID', async () => {
    const request = new NextRequest('http://localhost:3001/api/external/patients//appointments')
    
    const response = await GET(request, { authenticatedCaller: 'patient-portal' } as any)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.success).toBe(false)
    expect(data.error.code).toBe('INVALID_PATIENT_ID')
  })

  it('should respect limit parameter', async () => {
    mockPrismaClient.patient.findUnique.mockResolvedValue(mockPatient)
    vi.mocked(findManyTenantFiltered).mockResolvedValueOnce([mockAppointments[0]]).mockResolvedValueOnce(mockAppointments)

    const request = new NextRequest('http://localhost:3001/api/external/patients/patient-123/appointments?limit=1')
    
    const response = await GET(request, { authenticatedCaller: 'patient-portal' } as any)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    
    // Verify that findManyTenantFiltered was called with take: 1
    expect(findManyTenantFiltered).toHaveBeenCalledWith(
      mockPatient.tenantId,
      'appointment',
      expect.objectContaining({
        take: 1,
      })
    )
  })

  it('should enforce maximum limit of 100', async () => {
    mockPrismaClient.patient.findUnique.mockResolvedValue(mockPatient)
    vi.mocked(findManyTenantFiltered).mockResolvedValueOnce(mockAppointments).mockResolvedValueOnce(mockAppointments)

    const request = new NextRequest('http://localhost:3001/api/external/patients/patient-123/appointments?limit=200')
    
    const response = await GET(request, { authenticatedCaller: 'patient-portal' } as any)
    
    // Verify that findManyTenantFiltered was called with take: 100 (max limit)
    expect(findManyTenantFiltered).toHaveBeenCalledWith(
      mockPatient.tenantId,
      'appointment',
      expect.objectContaining({
        take: 100,
      })
    )
  })
})