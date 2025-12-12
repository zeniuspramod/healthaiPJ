/**
 * Integration tests for Patient API
 * Tests MRN generation and validation in patient creation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { POST } from './route'
import { NextRequest } from 'next/server'
import prisma from '@/lib/db'
import { auth } from '@/auth'

// Mock dependencies
vi.mock('@/lib/db', () => ({
  default: {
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
  },
}))

vi.mock('@/auth', () => ({
  auth: vi.fn(),
}))

describe('POST /api/patients', () => {
  const mockSession = {
    user: {
      id: 'user-1',
      tenantId: 'tenant-1',
      email: 'doctor@hospital.com',
      role: 'doctor',
    },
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

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(auth).mockResolvedValue(mockSession as any)
    vi.mocked(prisma.tenant.findUnique).mockResolvedValue(mockTenant as any)
  })

  it('should auto-generate MRN when not provided', async () => {
    // Mock: No existing patients
    vi.mocked(prisma.patient.findFirst).mockResolvedValue(null)
    vi.mocked(prisma.patient.findUnique).mockResolvedValue(null)
    
    const mockCreatedPatient = {
      id: 'patient-1',
      ...validPatientData,
      mrn: 'CTY-000001',
      tenantId: 'tenant-1',
    }
    vi.mocked(prisma.patient.create).mockResolvedValue(mockCreatedPatient as any)

    const request = new NextRequest('http://localhost:3000/api/patients', {
      method: 'POST',
      body: JSON.stringify(validPatientData),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data.mrn).toMatch(/^[A-Z0-9]{3}-\d{6}$/)
    expect(prisma.patient.create).toHaveBeenCalled()
  })

  it('should accept valid custom MRN', async () => {
    const customMRN = 'HSP-123456'
    
    // Mock: MRN is unique
    vi.mocked(prisma.patient.findUnique).mockResolvedValue(null)
    
    const mockCreatedPatient = {
      id: 'patient-1',
      ...validPatientData,
      mrn: customMRN,
      tenantId: 'tenant-1',
    }
    vi.mocked(prisma.patient.create).mockResolvedValue(mockCreatedPatient as any)

    const request = new NextRequest('http://localhost:3000/api/patients', {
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
  })

  it('should reject invalid MRN format', async () => {
    const request = new NextRequest('http://localhost:3000/api/patients', {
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
    vi.mocked(prisma.patient.findUnique).mockResolvedValue({
      id: 'existing-patient',
      mrn: duplicateMRN,
    } as any)

    const request = new NextRequest('http://localhost:3000/api/patients', {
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
    vi.mocked(prisma.patient.findFirst).mockResolvedValue({
      mrn: 'CTY-000005',
    } as any)
    vi.mocked(prisma.patient.findUnique).mockResolvedValue(null)
    
    const mockCreatedPatient = {
      id: 'patient-2',
      ...validPatientData,
      mrn: 'CTY-000006',
      tenantId: 'tenant-1',
    }
    vi.mocked(prisma.patient.create).mockResolvedValue(mockCreatedPatient as any)

    const request = new NextRequest('http://localhost:3000/api/patients', {
      method: 'POST',
      body: JSON.stringify(validPatientData),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data.mrn).toBe('CTY-000006')
  })
})
