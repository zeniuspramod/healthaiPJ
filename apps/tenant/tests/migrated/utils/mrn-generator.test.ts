/**
 * Tests for MRN Generation Utility
 * 
 * Migrated from existing tenant portal and adapted for platform integration
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { generateMRN, isValidMRNFormat, isMRNUnique } from '../../../lib/utils/mrn-generator'
import { getApplicationClient } from '@healthai/database'

// Mock platform database client
vi.mock('@healthai/database', () => ({
  getApplicationClient: vi.fn(() => ({
    patient: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
    },
  })),
}))

describe('MRN Generator', () => {
  let mockDb: any

  beforeEach(() => {
    vi.clearAllMocks()
    
    mockDb = {
      patient: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
      },
    }
    
    vi.mocked(getApplicationClient).mockReturnValue(mockDb)
  })

  describe('generateMRN', () => {
    it('should generate MRN with tenant-specific prefix for new tenant', async () => {
      // Mock: No existing patients
      mockDb.patient.findFirst.mockResolvedValue(null)

      const mrn = await generateMRN('tenant-1', 'City Hospital')
      
      expect(mrn).toMatch(/^[A-Z0-9]{3}-\d{6}$/)
      expect(mrn).toBe('CTY-000001')
      expect(getApplicationClient).toHaveBeenCalledWith('tenant-1')
    })

    it('should increment sequence number for existing patients', async () => {
      // Mock: Last patient has MRN CTY-000005
      mockDb.patient.findFirst.mockResolvedValue({
        mrn: 'CTY-000005',
      })

      const mrn = await generateMRN('tenant-1', 'City Hospital')
      
      expect(mrn).toBe('CTY-000006')
    })

    it('should handle tenant names with few consonants', async () => {
      mockDb.patient.findFirst.mockResolvedValue(null)

      const mrn = await generateMRN('tenant-2', 'Aaa')
      
      expect(mrn).toMatch(/^[A-Z0-9]{3}-\d{6}$/)
      expect(mrn).toBe('AAA-000001')
    })

    it('should generate different prefixes for different tenants', async () => {
      mockDb.patient.findFirst.mockResolvedValue(null)

      const mrn1 = await generateMRN('tenant-1', 'General Hospital')
      const mrn2 = await generateMRN('tenant-2', 'Medical Clinic')
      
      expect(mrn1.split('-')[0]).not.toBe(mrn2.split('-')[0])
    })

    it('should pad sequence numbers with zeros', async () => {
      mockDb.patient.findFirst.mockResolvedValue({
        mrn: 'HSP-000099',
      })

      const mrn = await generateMRN('tenant-1', 'Hospital')
      
      expect(mrn).toBe('HSP-000100')
    })

    it('should use platform database client for different tenants', async () => {
      mockDb.patient.findFirst.mockResolvedValue(null)

      await generateMRN('tenant-123', 'Test Hospital')
      
      expect(getApplicationClient).toHaveBeenCalledWith('tenant-123')
    })

    it('should handle very long tenant names', async () => {
      mockDb.patient.findFirst.mockResolvedValue(null)

      const mrn = await generateMRN('tenant-1', 'Very Long Hospital Name With Many Words')
      
      expect(mrn).toMatch(/^[A-Z0-9]{3}-\d{6}$/)
      expect(mrn.split('-')[0]).toHaveLength(3)
    })

    it('should handle tenant names with special characters', async () => {
      mockDb.patient.findFirst.mockResolvedValue(null)

      const mrn = await generateMRN('tenant-1', 'St. Mary\'s Hospital & Clinic')
      
      expect(mrn).toMatch(/^[A-Z0-9]{3}-\d{6}$/)
      expect(mrn.split('-')[0]).toHaveLength(3)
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

    it('should handle edge cases', () => {
      expect(isValidMRNFormat('')).toBe(false) // Empty string
      expect(isValidMRNFormat('   ')).toBe(false) // Whitespace
      expect(isValidMRNFormat('HSP-')).toBe(false) // Missing number
      expect(isValidMRNFormat('-000001')).toBe(false) // Missing prefix
    })
  })

  describe('isMRNUnique', () => {
    it('should return true if MRN does not exist', async () => {
      mockDb.patient.findUnique.mockResolvedValue(null)

      const isUnique = await isMRNUnique('HSP-000001', 'tenant-1')
      
      expect(isUnique).toBe(true)
      expect(getApplicationClient).toHaveBeenCalledWith('tenant-1')
    })

    it('should return false if MRN already exists', async () => {
      mockDb.patient.findUnique.mockResolvedValue({
        id: 'patient-1',
      })

      const isUnique = await isMRNUnique('HSP-000001', 'tenant-1')
      
      expect(isUnique).toBe(false)
    })

    it('should check uniqueness within tenant scope', async () => {
      mockDb.patient.findUnique.mockResolvedValue(null)

      await isMRNUnique('HSP-000001', 'tenant-123')
      
      expect(mockDb.patient.findUnique).toHaveBeenCalledWith({
        where: {
          mrn_tenantId: {
            mrn: 'HSP-000001',
            tenantId: 'tenant-123',
          },
        },
      })
    })

    it('should handle database errors gracefully', async () => {
      mockDb.patient.findUnique.mockRejectedValue(new Error('Database error'))

      await expect(isMRNUnique('HSP-000001', 'tenant-1')).rejects.toThrow('Database error')
    })
  })
})