/**
 * Tests for MRN Generation Utility
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { generateMRN, isValidMRNFormat, isMRNUnique } from './mrn-generator'
import prisma from '@/lib/db'

// Mock Prisma
vi.mock('@/lib/db', () => ({
  default: {
    patient: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}))

describe('MRN Generator', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('generateMRN', () => {
    it('should generate MRN with tenant-specific prefix for new tenant', async () => {
      // Mock: No existing patients
      vi.mocked(prisma.patient.findFirst).mockResolvedValue(null)

      const mrn = await generateMRN('tenant-1', 'City Hospital')
      
      expect(mrn).toMatch(/^[A-Z0-9]{3}-\d{6}$/)
      expect(mrn).toBe('CTY-000001')
    })

    it('should increment sequence number for existing patients', async () => {
      // Mock: Last patient has MRN CTY-000005
      vi.mocked(prisma.patient.findFirst).mockResolvedValue({
        mrn: 'CTY-000005',
      } as any)

      const mrn = await generateMRN('tenant-1', 'City Hospital')
      
      expect(mrn).toBe('CTY-000006')
    })

    it('should handle tenant names with few consonants', async () => {
      vi.mocked(prisma.patient.findFirst).mockResolvedValue(null)

      const mrn = await generateMRN('tenant-2', 'Aaa')
      
      expect(mrn).toMatch(/^[A-Z0-9]{3}-\d{6}$/)
      expect(mrn).toBe('AAA-000001')
    })

    it('should generate different prefixes for different tenants', async () => {
      vi.mocked(prisma.patient.findFirst).mockResolvedValue(null)

      const mrn1 = await generateMRN('tenant-1', 'General Hospital')
      const mrn2 = await generateMRN('tenant-2', 'Medical Clinic')
      
      expect(mrn1.split('-')[0]).not.toBe(mrn2.split('-')[0])
    })

    it('should pad sequence numbers with zeros', async () => {
      vi.mocked(prisma.patient.findFirst).mockResolvedValue({
        mrn: 'HSP-000099',
      } as any)

      const mrn = await generateMRN('tenant-1', 'Hospital')
      
      expect(mrn).toBe('HSP-000100')
    })
  })

  describe('isValidMRNFormat', () => {
    it('should validate correct MRN format', () => {
      expect(isValidMRNFormat('HSP-000001')).toBe(true)
      expect(isValidMRNFormat('ABC-123456')).toBe(true)
      expect(isValidMRNFormat('XYZ-999999')).toBe(true)
    })

    it('should reject invalid MRN formats', () => {
      expect(isValidMRNFormat('HSP000001')).toBe(false) // Missing hyphen
      expect(isValidMRNFormat('HS-000001')).toBe(false) // Too short prefix
      expect(isValidMRNFormat('HSPT-000001')).toBe(false) // Too long prefix
      expect(isValidMRNFormat('HSP-00001')).toBe(false) // Too short number
      expect(isValidMRNFormat('HSP-0000001')).toBe(false) // Too long number
      expect(isValidMRNFormat('hsp-000001')).toBe(false) // Lowercase
      expect(isValidMRNFormat('HSP-ABC123')).toBe(false) // Letters in number
    })
  })

  describe('isMRNUnique', () => {
    it('should return true if MRN does not exist', async () => {
      vi.mocked(prisma.patient.findUnique).mockResolvedValue(null)

      const isUnique = await isMRNUnique('HSP-000001')
      
      expect(isUnique).toBe(true)
    })

    it('should return false if MRN already exists', async () => {
      vi.mocked(prisma.patient.findUnique).mockResolvedValue({
        id: 'patient-1',
      } as any)

      const isUnique = await isMRNUnique('HSP-000001')
      
      expect(isUnique).toBe(false)
    })
  })
})
