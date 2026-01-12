/**
 * Integration tests for Appointments API
 * 
 * Tests the complete appointment management API functionality
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { GET, POST } from '../../../app/api/appointments/route'
import { NextRequest } from 'next/server'
import { getApplicationClient } from '@healthai/database'
import { validateSession } from '@healthai/services'

// Mock platform dependencies
vi.mock('@healthai/database', () => ({
  getApplicationClient: vi.fn(() => ({
    appointment: {
      findMany: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    patient: {
      findUnique: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
  })),
}))

vi.mock('@healthai/services', () => ({
  validateSession: vi.fn(),
}))

describe('Appointments API Integration Tests', () => {
  const mockSession = {
    user: {
      id: 'user-1',
      tenantId: 'tenant-1',
      email: 'doctor@hospital.com',
      role: 'doctor',
    },
    tenantId: 'tenant-1',
  }

  const mockPatient = {
    id: 'patient-1',
    firstName: 'John',
    lastName: 'Doe',
    mrn: 'HSP-000001',
    tenantId: 'tenant-1',
  }

  const mockDoctor = {
    id: 'user-1',
    firstName: 'Dr. Jane',
    lastName: 'Smith',
    role: 'doctor',
    tenantId: 'tenant-1',
  }

  const mockAppointment = {
    id: 'appointment-1',
    tenantId: 'tenant-1',
    patientId: 'patient-1',
    doctorId: 'user-1',
    appointmentDate: new Date('2024-12-10T10:00:00Z'),
    duration: 30,
    type: 'consultation',
    status: 'scheduled',
    reasonForVisit: 'Regular checkup',
    patient: mockPatient,
    doctor: mockDoctor,
  }

  let mockDb: any

  beforeEach(() => {
    vi.clearAllMocks()
    
    mockDb = {
      appointment: {
        findMany: vi.fn(),
        create: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      patient: {
        findUnique: vi.fn(),
      },
      user: {
        findUnique: vi.fn(),
      },
    }
    
    vi.mocked(validateSession).mockResolvedValue(mockSession as any)
    vi.mocked(getApplicationClient).mockReturnValue(mockDb)
  })

  describe('GET /api/appointments', () => {
    it('should return appointments for authenticated user', async () => {
      mockDb.appointment.findMany.mockResolvedValue([mockAppointment])

      const request = new NextRequest('http://localhost:3001/api/appointments')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.appointments).toHaveLength(1)
      expect(data.appointments[0].id).toBe('appointment-1')
      expect(getApplicationClient).toHaveBeenCalledWith('tenant-1')
    })

    it('should filter appointments by date range', async () => {
      mockDb.appointment.findMany.mockResolvedValue([mockAppointment])

      const request = new NextRequest(
        'http://localhost:3001/api/appointments?startDate=2024-12-01&endDate=2024-12-31'
      )
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            appointmentDate: {
              gte: expect.any(Date),
              lte: expect.any(Date),
            },
          }),
        })
      )
    })

    it('should filter appointments by doctor', async () => {
      mockDb.appointment.findMany.mockResolvedValue([mockAppointment])

      const request = new NextRequest(
        'http://localhost:3001/api/appointments?doctorId=user-1'
      )
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            doctorId: 'user-1',
          }),
        })
      )
    })

    it('should filter appointments by patient', async () => {
      mockDb.appointment.findMany.mockResolvedValue([mockAppointment])

      const request = new NextRequest(
        'http://localhost:3001/api/appointments?patientId=patient-1'
      )
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            patientId: 'patient-1',
          }),
        })
      )
    })

    it('should filter appointments by status', async () => {
      mockDb.appointment.findMany.mockResolvedValue([mockAppointment])

      const request = new NextRequest(
        'http://localhost:3001/api/appointments?status=scheduled'
      )
      const response = await GET(request)

      expect(response.status).toBe(200)
      expect(mockDb.appointment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'scheduled',
          }),
        })
      )
    })

    it('should return 401 for unauthenticated requests', async () => {
      vi.mocked(validateSession).mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3001/api/appointments')
      const response = await GET(request)

      expect(response.status).toBe(401)
    })

    it('should handle database errors gracefully', async () => {
      mockDb.appointment.findMany.mockRejectedValue(new Error('Database error'))

      const request = new NextRequest('http://localhost:3001/api/appointments')
      const response = await GET(request)

      expect(response.status).toBe(500)
    })
  })

  describe('POST /api/appointments', () => {
    const validAppointmentData = {
      patientId: 'patient-1',
      doctorId: 'user-1',
      appointmentDate: '2024-12-10T10:00:00Z',
      duration: 30,
      type: 'consultation',
      reasonForVisit: 'Regular checkup',
    }

    it('should create appointment with valid data', async () => {
      mockDb.patient.findUnique.mockResolvedValue(mockPatient)
      mockDb.user.findUnique.mockResolvedValue(mockDoctor)
      mockDb.appointment.create.mockResolvedValue(mockAppointment)

      const request = new NextRequest('http://localhost:3001/api/appointments', {
        method: 'POST',
        body: JSON.stringify(validAppointmentData),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data.appointment.id).toBe('appointment-1')
      expect(mockDb.appointment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            tenantId: 'tenant-1',
            patientId: 'patient-1',
            doctorId: 'user-1',
          }),
        })
      )
    })

    it('should validate required fields', async () => {
      const invalidData = {
        patientId: 'patient-1',
        // Missing required fields
      }

      const request = new NextRequest('http://localhost:3001/api/appointments', {
        method: 'POST',
        body: JSON.stringify(invalidData),
      })

      const response = await POST(request)

      expect(response.status).toBe(400)
    })

    it('should validate patient exists in same tenant', async () => {
      mockDb.patient.findUnique.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3001/api/appointments', {
        method: 'POST',
        body: JSON.stringify(validAppointmentData),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toContain('Patient not found')
    })

    it('should validate doctor exists in same tenant', async () => {
      mockDb.patient.findUnique.mockResolvedValue(mockPatient)
      mockDb.user.findUnique.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3001/api/appointments', {
        method: 'POST',
        body: JSON.stringify(validAppointmentData),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toContain('Doctor not found')
    })

    it('should validate appointment date is in the future', async () => {
      const pastAppointmentData = {
        ...validAppointmentData,
        appointmentDate: '2020-01-01T10:00:00Z',
      }

      const request = new NextRequest('http://localhost:3001/api/appointments', {
        method: 'POST',
        body: JSON.stringify(pastAppointmentData),
      })

      const response = await POST(request)

      expect(response.status).toBe(400)
    })

    it('should validate duration is positive', async () => {
      const invalidDurationData = {
        ...validAppointmentData,
        duration: -30,
      }

      const request = new NextRequest('http://localhost:3001/api/appointments', {
        method: 'POST',
        body: JSON.stringify(invalidDurationData),
      })

      const response = await POST(request)

      expect(response.status).toBe(400)
    })

    it('should check for appointment conflicts', async () => {
      mockDb.patient.findUnique.mockResolvedValue(mockPatient)
      mockDb.user.findUnique.mockResolvedValue(mockDoctor)
      
      // Mock conflict detection
      mockDb.appointment.findMany.mockResolvedValue([mockAppointment])

      const request = new NextRequest('http://localhost:3001/api/appointments', {
        method: 'POST',
        body: JSON.stringify(validAppointmentData),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(409)
      expect(data.error).toContain('conflict')
    })

    it('should return 401 for unauthenticated requests', async () => {
      vi.mocked(validateSession).mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3001/api/appointments', {
        method: 'POST',
        body: JSON.stringify(validAppointmentData),
      })

      const response = await POST(request)

      expect(response.status).toBe(401)
    })

    it('should handle malformed JSON gracefully', async () => {
      const request = new NextRequest('http://localhost:3001/api/appointments', {
        method: 'POST',
        body: 'invalid json',
      })

      const response = await POST(request)

      expect(response.status).toBe(400)
    })

    it('should enforce tenant isolation', async () => {
      // Patient from different tenant
      const otherTenantPatient = {
        ...mockPatient,
        tenantId: 'other-tenant',
      }
      
      mockDb.patient.findUnique.mockResolvedValue(otherTenantPatient)

      const request = new NextRequest('http://localhost:3001/api/appointments', {
        method: 'POST',
        body: JSON.stringify(validAppointmentData),
      })

      const response = await POST(request)

      expect(response.status).toBe(404)
    })
  })
})