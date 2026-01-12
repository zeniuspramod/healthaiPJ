/**
 * Integration tests for database operations
 * Tests schema migration, data integrity, and multi-tenancy isolation
 * 
 * Requirements: 1.4, 8.3
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest'
import { 
  managementDb, 
  sharedApplicationDb, 
  getTenantContext,
  type TenantContext 
} from '../..'
import type { ApplicationClient } from '../../src/generated/application-client'

// Test data constants
const TEST_TENANT_1 = 'test-tenant-1'
const TEST_TENANT_2 = 'test-tenant-2'
const TEST_PATIENT_1 = 'test-patient-1'
const TEST_PATIENT_2 = 'test-patient-2'

describe('Database Operations Integration Tests', () => {
  let tenant1Context: TenantContext
  let tenant2Context: TenantContext

  beforeAll(async () => {
    // Set up test tenants in management database
    await managementDb.tenant.upsert({
      where: { id: TEST_TENANT_1 },
      update: {},
      create: {
        id: TEST_TENANT_1,
        name: 'Test Tenant 1',
        type: 'hospital',
        email: 'test1@example.com',
        phone: '+1234567890',
        subdomain: 'test-tenant-1',
        deploymentModel: 'shared',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    })

    await managementDb.tenant.upsert({
      where: { id: TEST_TENANT_2 },
      update: {},
      create: {
        id: TEST_TENANT_2,
        name: 'Test Tenant 2',
        type: 'clinic',
        email: 'test2@example.com',
        phone: '+1234567891',
        subdomain: 'test-tenant-2',
        deploymentModel: 'shared',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    })

    // Get tenant contexts
    tenant1Context = await getTenantContext(TEST_TENANT_1)
    tenant2Context = await getTenantContext(TEST_TENANT_2)
  })

  afterAll(async () => {
    // Clean up test data
    await cleanupTestData()
    
    // Clean up test tenants
    await managementDb.tenant.deleteMany({
      where: {
        id: {
          in: [TEST_TENANT_1, TEST_TENANT_2]
        }
      }
    })

    // Disconnect clients
    await managementDb.$disconnect()
    await sharedApplicationDb.$disconnect()
  })

  beforeEach(async () => {
    // Clean up any existing test data before each test
    await cleanupTestData()
  })

  afterEach(async () => {
    // Clean up test data after each test
    await cleanupTestData()
  })

  describe('Schema Migration and Data Integrity', () => {
    it('should preserve all existing data models from tenant portal schema', async () => {
      // Test that all major models exist and can be accessed
      const db = tenant1Context.db

      // Test Patient model with all expected fields
      const patient = await db.patient.create({
        data: {
          id: TEST_PATIENT_1,
          tenantId: TEST_TENANT_1,
          mrn: 'MRN-001',
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: new Date('1990-01-01'),
          gender: 'male',
          email: 'john.doe@test.com',
          phone: '+1234567890',
          address: '123 Test St',
          emergencyContactName: 'Jane Doe',
          emergencyContactRelationship: 'spouse',
          emergencyContactPhone: '+1234567891'
        }
      })

      expect(patient).toBeDefined()
      expect(patient.id).toBe(TEST_PATIENT_1)
      expect(patient.tenantId).toBe(TEST_TENANT_1)
      expect(patient.mrn).toBe('MRN-001')

      // Test User model with platform integration fields
      const user = await db.user.create({
        data: {
          id: 'test-user-1',
          tenantId: TEST_TENANT_1,
          email: 'doctor@test.com',
          firstName: 'Dr. Jane',
          lastName: 'Smith',
          role: 'doctor',
          phone: '+1234567892',
          isActive: true
        }
      })

      expect(user).toBeDefined()
      expect(user.tenantId).toBe(TEST_TENANT_1)
      expect(user.role).toBe('doctor')

      // Test UserSession model (platform-specific)
      const session = await db.userSession.create({
        data: {
          id: 'test-session-1',
          tenantId: TEST_TENANT_1,
          userId: user.id,
          portal: 'tenant',
          sessionToken: 'test-token-123',
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
          isActive: true
        }
      })

      expect(session).toBeDefined()
      expect(session.portal).toBe('tenant')
      expect(session.isActive).toBe(true)

      // Test TenantConfig model (platform-specific)
      const tenantConfig = await db.tenantConfig.create({
        data: {
          id: 'test-config-1',
          tenantId: TEST_TENANT_1,
          tenantName: 'Test Tenant 1',
          deploymentModel: 'shared',
          superAdminApiUrl: 'https://api.test.com',
          superAdminApiKey: 'test-key-123'
        }
      })

      expect(tenantConfig).toBeDefined()
      expect(tenantConfig.deploymentModel).toBe('shared')
    })

    it('should maintain all existing relationships and constraints', async () => {
      const db = tenant1Context.db

      // Create patient
      const patient = await db.patient.create({
        data: {
          id: TEST_PATIENT_1,
          tenantId: TEST_TENANT_1,
          mrn: 'MRN-002',
          firstName: 'Alice',
          lastName: 'Johnson',
          dateOfBirth: new Date('1985-05-15'),
          gender: 'female',
          email: 'alice.johnson@test.com',
          phone: '+1234567893',
          address: '456 Test Ave',
          emergencyContactName: 'Bob Johnson',
          emergencyContactRelationship: 'husband',
          emergencyContactPhone: '+1234567894'
        }
      })

      // Create doctor
      const doctor = await db.user.create({
        data: {
          id: 'test-doctor-1',
          tenantId: TEST_TENANT_1,
          email: 'doctor2@test.com',
          firstName: 'Dr. Bob',
          lastName: 'Wilson',
          role: 'doctor',
          phone: '+1234567895',
          isActive: true
        }
      })

      // Create appointment with relationships
      const appointment = await db.appointment.create({
        data: {
          id: 'test-appointment-1',
          tenantId: TEST_TENANT_1,
          patientId: patient.id,
          doctorId: doctor.id,
          appointmentDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Regular checkup'
        }
      })

      // Verify relationships work
      const appointmentWithRelations = await db.appointment.findUnique({
        where: { id: appointment.id },
        include: {
          patient: true,
          doctor: true
        }
      })

      expect(appointmentWithRelations).toBeDefined()
      expect(appointmentWithRelations?.patient.id).toBe(patient.id)
      expect(appointmentWithRelations?.doctor.id).toBe(doctor.id)

      // Test cascade delete constraint
      await db.patient.delete({
        where: { id: patient.id }
      })

      // Appointment should be deleted due to cascade
      const deletedAppointment = await db.appointment.findUnique({
        where: { id: appointment.id }
      })

      expect(deletedAppointment).toBeNull()
    })

    it('should ensure all models include proper tenantId fields for multi-tenancy', async () => {
      const db = tenant1Context.db

      // Test that all major models have tenantId field
      const patient = await db.patient.create({
        data: {
          id: TEST_PATIENT_1,
          tenantId: TEST_TENANT_1,
          mrn: 'MRN-003',
          firstName: 'Charlie',
          lastName: 'Brown',
          dateOfBirth: new Date('1992-03-20'),
          gender: 'male',
          email: 'charlie.brown@test.com',
          phone: '+1234567896',
          address: '789 Test Blvd',
          emergencyContactName: 'Lucy Brown',
          emergencyContactRelationship: 'sister',
          emergencyContactPhone: '+1234567897'
        }
      })

      const user = await db.user.create({
        data: {
          id: 'test-user-2',
          tenantId: TEST_TENANT_1,
          email: 'nurse@test.com',
          firstName: 'Nurse',
          lastName: 'Betty',
          role: 'nurse',
          phone: '+1234567898',
          isActive: true
        }
      })

      const labTest = await db.labTest.create({
        data: {
          id: 'test-lab-1',
          tenantId: TEST_TENANT_1,
          code: 'CBC-001',
          name: 'Complete Blood Count',
          category: 'Hematology',
          description: 'Basic blood test',
          price: 50.00,
          turnaround: 24
        }
      })

      const medication = await db.medication.create({
        data: {
          id: 'test-med-1',
          tenantId: TEST_TENANT_1,
          code: 'MED-001',
          name: 'Aspirin',
          genericName: 'Acetylsalicylic acid',
          category: 'Pain Relief',
          dosageForm: 'Tablet',
          strength: '100mg',
          manufacturer: 'Test Pharma',
          price: 10.00,
          stock: 100,
          reorderLevel: 20
        }
      })

      // Verify all have tenantId
      expect(patient.tenantId).toBe(TEST_TENANT_1)
      expect(user.tenantId).toBe(TEST_TENANT_1)
      expect(labTest.tenantId).toBe(TEST_TENANT_1)
      expect(medication.tenantId).toBe(TEST_TENANT_1)
    })
  })

  describe('Multi-Tenancy Isolation', () => {
    it('should isolate tenant data correctly', async () => {
      const db1 = tenant1Context.db
      const db2 = tenant2Context.db

      // Create patients for different tenants
      const patient1 = await db1.patient.create({
        data: {
          id: TEST_PATIENT_1,
          tenantId: TEST_TENANT_1,
          mrn: 'MRN-TENANT1-001',
          firstName: 'Tenant1',
          lastName: 'Patient',
          dateOfBirth: new Date('1990-01-01'),
          gender: 'male',
          email: 'tenant1@test.com',
          phone: '+1111111111',
          address: 'Tenant 1 Address',
          emergencyContactName: 'Emergency 1',
          emergencyContactRelationship: 'family',
          emergencyContactPhone: '+1111111112'
        }
      })

      const patient2 = await db2.patient.create({
        data: {
          id: TEST_PATIENT_2,
          tenantId: TEST_TENANT_2,
          mrn: 'MRN-TENANT2-001',
          firstName: 'Tenant2',
          lastName: 'Patient',
          dateOfBirth: new Date('1990-01-01'),
          gender: 'female',
          email: 'tenant2@test.com',
          phone: '+2222222222',
          address: 'Tenant 2 Address',
          emergencyContactName: 'Emergency 2',
          emergencyContactRelationship: 'family',
          emergencyContactPhone: '+2222222223'
        }
      })

      // Verify tenant 1 can only see its own data when filtering by tenantId
      const tenant1Patients = await db1.patient.findMany({
        where: { tenantId: TEST_TENANT_1 }
      })

      expect(tenant1Patients).toHaveLength(1)
      expect(tenant1Patients[0].id).toBe(TEST_PATIENT_1)
      expect(tenant1Patients[0].tenantId).toBe(TEST_TENANT_1)

      // Verify tenant 2 can only see its own data when filtering by tenantId
      const tenant2Patients = await db2.patient.findMany({
        where: { tenantId: TEST_TENANT_2 }
      })

      expect(tenant2Patients).toHaveLength(1)
      expect(tenant2Patients[0].id).toBe(TEST_PATIENT_2)
      expect(tenant2Patients[0].tenantId).toBe(TEST_TENANT_2)

      // In shared deployment model, both tenants use the same database
      // but application logic should filter by tenantId
      // Verify that without tenantId filter, we can see all data (this is expected in shared mode)
      const allPatients = await db1.patient.findMany()
      expect(allPatients.length).toBeGreaterThanOrEqual(2) // Should see both patients

      // But when properly filtered by tenantId, isolation is maintained
      const tenant1OnlyPatients = await db1.patient.findMany({
        where: { tenantId: TEST_TENANT_1 }
      })
      const tenant2OnlyPatients = await db2.patient.findMany({
        where: { tenantId: TEST_TENANT_2 }
      })

      expect(tenant1OnlyPatients.every(p => p.tenantId === TEST_TENANT_1)).toBe(true)
      expect(tenant2OnlyPatients.every(p => p.tenantId === TEST_TENANT_2)).toBe(true)
    })

    it('should maintain data integrity across tenant operations', async () => {
      const db1 = tenant1Context.db
      const db2 = tenant2Context.db

      // Create related data for tenant 1
      const patient1 = await db1.patient.create({
        data: {
          id: TEST_PATIENT_1,
          tenantId: TEST_TENANT_1,
          mrn: 'MRN-INTEGRITY-1',
          firstName: 'Integrity',
          lastName: 'Test1',
          dateOfBirth: new Date('1990-01-01'),
          gender: 'male',
          email: 'integrity1@test.com',
          phone: '+3333333333',
          address: 'Integrity Test Address 1',
          emergencyContactName: 'Emergency Integrity 1',
          emergencyContactRelationship: 'family',
          emergencyContactPhone: '+3333333334'
        }
      })

      const doctor1 = await db1.user.create({
        data: {
          id: 'integrity-doctor-1',
          tenantId: TEST_TENANT_1,
          email: 'integrity.doctor1@test.com',
          firstName: 'Dr. Integrity',
          lastName: 'One',
          role: 'doctor',
          phone: '+3333333335',
          isActive: true
        }
      })

      // Create related data for tenant 2
      const patient2 = await db2.patient.create({
        data: {
          id: TEST_PATIENT_2,
          tenantId: TEST_TENANT_2,
          mrn: 'MRN-INTEGRITY-2',
          firstName: 'Integrity',
          lastName: 'Test2',
          dateOfBirth: new Date('1990-01-01'),
          gender: 'female',
          email: 'integrity2@test.com',
          phone: '+4444444444',
          address: 'Integrity Test Address 2',
          emergencyContactName: 'Emergency Integrity 2',
          emergencyContactRelationship: 'family',
          emergencyContactPhone: '+4444444445'
        }
      })

      const doctor2 = await db2.user.create({
        data: {
          id: 'integrity-doctor-2',
          tenantId: TEST_TENANT_2,
          email: 'integrity.doctor2@test.com',
          firstName: 'Dr. Integrity',
          lastName: 'Two',
          role: 'doctor',
          phone: '+4444444446',
          isActive: true
        }
      })

      // Create appointments for both tenants
      const appointment1 = await db1.appointment.create({
        data: {
          id: 'integrity-appointment-1',
          tenantId: TEST_TENANT_1,
          patientId: patient1.id,
          doctorId: doctor1.id,
          appointmentDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Integrity test appointment 1'
        }
      })

      const appointment2 = await db2.appointment.create({
        data: {
          id: 'integrity-appointment-2',
          tenantId: TEST_TENANT_2,
          patientId: patient2.id,
          doctorId: doctor2.id,
          appointmentDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
          duration: 45,
          type: 'follow-up',
          status: 'scheduled',
          reasonForVisit: 'Integrity test appointment 2'
        }
      })

      // Verify data integrity - each tenant should only see their own appointments
      const tenant1Appointments = await db1.appointment.findMany({
        where: { tenantId: TEST_TENANT_1 },
        include: { patient: true, doctor: true }
      })

      const tenant2Appointments = await db2.appointment.findMany({
        where: { tenantId: TEST_TENANT_2 },
        include: { patient: true, doctor: true }
      })

      expect(tenant1Appointments).toHaveLength(1)
      expect(tenant1Appointments[0].patient.tenantId).toBe(TEST_TENANT_1)
      expect(tenant1Appointments[0].doctor.tenantId).toBe(TEST_TENANT_1)

      expect(tenant2Appointments).toHaveLength(1)
      expect(tenant2Appointments[0].patient.tenantId).toBe(TEST_TENANT_2)
      expect(tenant2Appointments[0].doctor.tenantId).toBe(TEST_TENANT_2)

      // Verify referential integrity is maintained
      expect(tenant1Appointments[0].patientId).toBe(patient1.id)
      expect(tenant1Appointments[0].doctorId).toBe(doctor1.id)
      expect(tenant2Appointments[0].patientId).toBe(patient2.id)
      expect(tenant2Appointments[0].doctorId).toBe(doctor2.id)
    })

    it('should prevent cross-tenant data leakage in complex queries', async () => {
      const db1 = tenant1Context.db
      const db2 = tenant2Context.db

      // Create test data for both tenants
      await createTestDataForTenant(db1, TEST_TENANT_1, '1')
      await createTestDataForTenant(db2, TEST_TENANT_2, '2')

      // Complex query that joins multiple tables
      const tenant1ComplexQuery = await db1.patient.findMany({
        where: { tenantId: TEST_TENANT_1 },
        include: {
          appointments: {
            include: {
              doctor: true
            }
          },
          medicalRecords: true,
          labOrders: true
        }
      })

      const tenant2ComplexQuery = await db2.patient.findMany({
        where: { tenantId: TEST_TENANT_2 },
        include: {
          appointments: {
            include: {
              doctor: true
            }
          },
          medicalRecords: true,
          labOrders: true
        }
      })

      // Verify no cross-tenant data leakage
      expect(tenant1ComplexQuery).toHaveLength(1)
      expect(tenant2ComplexQuery).toHaveLength(1)

      // Verify all related data belongs to correct tenant
      const tenant1Patient = tenant1ComplexQuery[0]
      const tenant2Patient = tenant2ComplexQuery[0]

      expect(tenant1Patient.tenantId).toBe(TEST_TENANT_1)
      expect(tenant2Patient.tenantId).toBe(TEST_TENANT_2)

      // Check appointments
      tenant1Patient.appointments.forEach(appointment => {
        expect(appointment.tenantId).toBe(TEST_TENANT_1)
        expect(appointment.doctor.tenantId).toBe(TEST_TENANT_1)
      })

      tenant2Patient.appointments.forEach(appointment => {
        expect(appointment.tenantId).toBe(TEST_TENANT_2)
        expect(appointment.doctor.tenantId).toBe(TEST_TENANT_2)
      })

      // Check medical records
      tenant1Patient.medicalRecords.forEach(record => {
        expect(record.tenantId).toBe(TEST_TENANT_1)
      })

      tenant2Patient.medicalRecords.forEach(record => {
        expect(record.tenantId).toBe(TEST_TENANT_2)
      })

      // Check lab orders
      tenant1Patient.labOrders.forEach(order => {
        expect(order.tenantId).toBe(TEST_TENANT_1)
      })

      tenant2Patient.labOrders.forEach(order => {
        expect(order.tenantId).toBe(TEST_TENANT_2)
      })
    })
  })

  // Helper function to clean up test data
  async function cleanupTestData() {
    const db = sharedApplicationDb

    // Delete in reverse dependency order to avoid foreign key constraints
    await db.appointment.deleteMany({
      where: {
        tenantId: {
          in: [TEST_TENANT_1, TEST_TENANT_2]
        }
      }
    })

    await db.medicalRecord.deleteMany({
      where: {
        tenantId: {
          in: [TEST_TENANT_1, TEST_TENANT_2]
        }
      }
    })

    await db.labOrder.deleteMany({
      where: {
        tenantId: {
          in: [TEST_TENANT_1, TEST_TENANT_2]
        }
      }
    })

    await db.userSession.deleteMany({
      where: {
        tenantId: {
          in: [TEST_TENANT_1, TEST_TENANT_2]
        }
      }
    })

    await db.patient.deleteMany({
      where: {
        tenantId: {
          in: [TEST_TENANT_1, TEST_TENANT_2]
        }
      }
    })

    await db.user.deleteMany({
      where: {
        tenantId: {
          in: [TEST_TENANT_1, TEST_TENANT_2]
        }
      }
    })

    await db.labTest.deleteMany({
      where: {
        tenantId: {
          in: [TEST_TENANT_1, TEST_TENANT_2]
        }
      }
    })

    await db.medication.deleteMany({
      where: {
        tenantId: {
          in: [TEST_TENANT_1, TEST_TENANT_2]
        }
      }
    })

    await db.tenantConfig.deleteMany({
      where: {
        tenantId: {
          in: [TEST_TENANT_1, TEST_TENANT_2]
        }
      }
    })
  }

  // Helper function to create comprehensive test data for a tenant
  async function createTestDataForTenant(db: ApplicationClient, tenantId: string, suffix: string) {
    const patient = await db.patient.create({
      data: {
        id: `complex-patient-${suffix}`,
        tenantId,
        mrn: `MRN-COMPLEX-${suffix}`,
        firstName: `Complex${suffix}`,
        lastName: 'Patient',
        dateOfBirth: new Date('1990-01-01'),
        gender: 'male',
        email: `complex${suffix}@test.com`,
        phone: `+555555555${suffix}`,
        address: `Complex Address ${suffix}`,
        emergencyContactName: `Emergency ${suffix}`,
        emergencyContactRelationship: 'family',
        emergencyContactPhone: `+555555556${suffix}`
      }
    })

    const doctor = await db.user.create({
      data: {
        id: `complex-doctor-${suffix}`,
        tenantId,
        email: `complex.doctor${suffix}@test.com`,
        firstName: `Dr. Complex`,
        lastName: suffix,
        role: 'doctor',
        phone: `+555555557${suffix}`,
        isActive: true
      }
    })

    await db.appointment.create({
      data: {
        id: `complex-appointment-${suffix}`,
        tenantId,
        patientId: patient.id,
        doctorId: doctor.id,
        appointmentDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
        duration: 30,
        type: 'consultation',
        status: 'scheduled',
        reasonForVisit: `Complex appointment ${suffix}`
      }
    })

    await db.medicalRecord.create({
      data: {
        id: `complex-record-${suffix}`,
        tenantId,
        patientId: patient.id,
        doctorId: doctor.id,
        visitDate: new Date(),
        chiefComplaint: `Complex complaint ${suffix}`,
        diagnosis: `Complex diagnosis ${suffix}`,
        notes: `Complex notes ${suffix}`
      }
    })

    await db.labOrder.create({
      data: {
        id: `complex-lab-${suffix}`,
        tenantId,
        patientId: patient.id,
        doctorId: doctor.id,
        testCode: `TEST-${suffix}`,
        testName: `Complex Test ${suffix}`,
        status: 'pending',
        priority: 'normal',
        orderDate: new Date()
      }
    })
  }
})