/**
 * Integration tests for Patient API
 * Tests MRN generation and validation in patient creation
 * 
 * Migrated from existing tenant portal and adapted for platform integration
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { POST } from '../../../app/api/patients/route'
import { NextRequest } from 'next/server'
import { getApplicationClient } from '@healthai/database'
import { validateSession } from '@healthai/services'

// Mock platform dependencies
vi.mock('@healthai/database', () => ({
  getApplicationClient: vi.fn(() => ({
    patient: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
    },
    tenant: {
      findUnique: vi.fn(),
    },
  })),
}))

vi.mock('@healthai/services', () => ({
  validateSession: vi.fn(),
}))

describe('POST /api/patients', () => {
  const mockSession = {
    user: {
      id: 'user-1',
      tenantId: 'tenant-1',
      email: 'doctor@hospital.com',
      role: 'doctor',
    },
    tenantId: 'tenant-1',
  }

  const mockTenant = {
    id: 'tenant-1',
    name: 'City Hospital',
  }

  const validPatientData = {
    firstName: 'John',
    lastName: 'Doe',
    dateOfBirth: '1990-01-01',
    gender: 'male',
    email: 'john.doe@example.com',
    phone: '+1234567890',
    address: '123 Main St',
    emergencyContactName: 'Jane Doe',
    emergencyContactRelationship: 'Spouse',
    emergencyContactPhone: '+1234567891',
  }

  let mockDb: any

  beforeEach(() => {
    vi.clearAllMocks()
    
    mockDb = {
      patient: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        count: vi.fn(),
        findMany: vi.fn(),
      },
      tenant: {
        findUnique: vi.fn(),
      },
    }
    
    vi.mocked(validateSession).mockResolvedValue(mockSession as any)
    vi.mocked(getApplicationClient).mockReturnValue(mockDb)
    mockDb.tenant.findUnique.mockResolvedValue(mockTenant)
  })

  it('should auto-generate MRN when not provided', async () => {
    // Mock: No existing patients
    mockDb.patient.findFirst.mockResolvedValue(null)
    mockDb.patient.findUnique.mockResolvedValue(null)
    
    const mockCreatedPatient = {
      id: 'patient-1',
      ...validPatientData,
      mrn: 'CTY-000001',
      tenantId: 'tenant-1',
    }
    mockDb.patient.create.mockResolvedValue(mockCreatedPatient)

    const request = new NextRequest('http://localhost:3001/api/patients', {
      method: 'POST',
      body: JSON.stringify(validPatientData),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data.mrn).toMatch(/^[A-Z0-9]{3}-\d{6}$/)
    expect(mockDb.patient.create).toHaveBeenCalled()
    expect(getApplicationClient).toHaveBeenCalledWith('tenant-1')
  })

  it('should accept valid custom MRN', async () => {
    const customMRN = 'HSP-123456'
    
    // Mock: MRN is unique
    mockDb.patient.findUnique.mockResolvedValue(null)
    
    const mockCreatedPatient = {
      id: 'patient-1',
      ...validPatientData,
      mrn: customMRN,
      tenantId: 'tenant-1',
    }
    mockDb.patient.create.mockResolvedValue(mockCreatedPatient)

    const request = new NextRequest('http://localhost:3001/api/patients', {
      method: 'POST',
      body: JSON.stringify({
        ...validPatientData,
        mrn: customMRN,
      }),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data.mrn).toBe(customMRN)
    expect(validateSession).toHaveBeenCalledWith(request)
  })

  it('should reject invalid MRN format', async () => {
    const request = new NextRequest('http://localhost:3001/api/patients', {
      method: 'POST',
      body: JSON.stringify({
        ...validPatientData,
        mrn: 'INVALID-MRN',
      }),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBeDefined()
  })

  it('should reject duplicate MRN', async () => {
    const duplicateMRN = 'HSP-000001'
    
    // Mock: MRN already exists
    mockDb.patient.findUnique.mockResolvedValue({
      id: 'existing-patient',
      mrn: duplicateMRN,
    })

    const request = new NextRequest('http://localhost:3001/api/patients', {
      method: 'POST',
      body: JSON.stringify({
        ...validPatientData,
        mrn: duplicateMRN,
      }),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(409)
    expect(data.error).toBeDefined()
    expect(data.error.message).toContain('MRN already exists')
    expect(data.error.code).toBe('DUPLICATE_MRN')
  })

  it('should increment MRN sequence for existing tenant', async () => {
    // Mock: Last patient has MRN CTY-000005
    mockDb.patient.findFirst.mockResolvedValue({
      mrn: 'CTY-000005',
    })
    mockDb.patient.findUnique.mockResolvedValue(null)
    
    const mockCreatedPatient = {
      id: 'patient-2',
      ...validPatientData,
      mrn: 'CTY-000006',
      tenantId: 'tenant-1',
    }
    mockDb.patient.create.mockResolvedValue(mockCreatedPatient)

    const request = new NextRequest('http://localhost:3001/api/patients', {
      method: 'POST',
      body: JSON.stringify(validPatientData),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data.mrn).toBe('CTY-000006')
  })

  it('should handle unauthorized requests', async () => {
    vi.mocked(validateSession).mockResolvedValue(null)

    const request = new NextRequest('http://localhost:3001/api/patients', {
      method: 'POST',
      body: JSON.stringify(validPatientData),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(401)
    expect(data.error).toBe('Unauthorized')
  })
})