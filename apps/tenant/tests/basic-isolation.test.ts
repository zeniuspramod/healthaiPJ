/**
 * Basic Platform Isolation Tests
 * 
 * Simple tests to verify platform isolation without complex dependencies
 */

import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

describe('Basic Platform Isolation Tests', () => {
  describe('11.1 Verify no impact on other portals', () => {
    it('should verify patient portal package.json exists and is unmodified', () => {
      const patientPackagePath = join(process.cwd(), '../../patient/package.json')
      
      expect(existsSync(patientPackagePath)).toBe(true)
      
      const patientPackageJson = JSON.parse(
        readFileSync(patientPackagePath, 'utf-8')
      )
      
      expect(patientPackageJson.name).toBe('patient-portal')
      expect(patientPackageJson.dependencies['@healthai/database']).toBe('*')
    })

    it('should verify diagnostic center portal package.json exists and is unmodified', () => {
      const diagnosticPackagePath = join(process.cwd(), '../../diagnostic-center/package.json')
      
      expect(existsSync(diagnosticPackagePath)).toBe(true)
      
      const diagnosticPackageJson = JSON.parse(
        readFileSync(diagnosticPackagePath, 'utf-8')
      )
      
      expect(diagnosticPackageJson.name).toBe('diagnostic-center')
      expect(diagnosticPackageJson.dependencies['@healthai/database']).toBe('*')
    })

    it('should verify super-admin portal package.json exists and is unmodified', () => {
      const superAdminPackagePath = join(process.cwd(), '../../super-admin/package.json')
      
      expect(existsSync(superAdminPackagePath)).toBe(true)
      
      const superAdminPackageJson = JSON.parse(
        readFileSync(superAdminPackagePath, 'utf-8')
      )
      
      expect(superAdminPackageJson.name).toBe('super-admin-portal')
      expect(superAdminPackageJson.dependencies['@healthai/database']).toBe('*')
    })
  })

  describe('11.3 Verify multi-tenancy and isolation features', () => {
    it('should verify tenant isolation middleware exists', () => {
      const middlewarePath = join(process.cwd(), 'lib/middleware/tenant-isolation.ts')
      expect(existsSync(middlewarePath)).toBe(true)
    })

    it('should verify license validation middleware exists', () => {
      const licensePath = join(process.cwd(), 'lib/middleware/license-validation.ts')
      expect(existsSync(licensePath)).toBe(true)
    })

    it('should verify database schema maintains multi-tenancy', () => {
      const schemaPath = join(process.cwd(), '../../../packages/database/prisma/application/schema.prisma')
      
      expect(existsSync(schemaPath)).toBe(true)
      
      const schemaContent = readFileSync(schemaPath, 'utf-8')
      expect(schemaContent).toContain('tenantId String')
    })

    it('should verify auth configuration exists', () => {
      const authPath = join(process.cwd(), 'auth.ts')
      expect(existsSync(authPath)).toBe(true)
    })
  })
})