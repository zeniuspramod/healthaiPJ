/**
 * Integration tests for Appointment Conflict Detection Service
 * 
 * These tests connect to the actual database to verify conflict detection
 * functionality works correctly with real data.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { checkAppointmentConflict, getAvailableTimeSlots } from './appointment-conflict-service'
import prisma from '@/lib/db'
import { managementDb } from '@healthai/database'

describe('Appointment Conflict Detection - Integration Tests', () => {
  let testTenantId: string
  let testDoctorId: string
  let testPatientId: string

  // Setup: Create test tenant, doctor, and patient
  beforeAll(async () => {
    // Create test tenant
    const tenant = await managementDb.tenant.create({
      data: {
        name: 'Test Hospital',
        type: 'hospital',
        street: '123 Test St',
        phone: '+1234567890',
        email: `test-${Date.now()}@hospital.com`,
      },
    })
    testTenantId = tenant.id

    // Create test doctor
    const doctor = await prisma.user.create({
      data: {
        tenantId: testTenantId,
        email: `doctor-${Date.now()}@hospital.com`,
        password: 'hashed-password',
        firstName: 'Test',
        lastName: 'Doctor',
        role: 'doctor',
        phone: '+1234567890',
      },
    })
    testDoctorId = doctor.id

    // Create test patient
    const patient = await prisma.patient.create({
      data: {
        tenantId: testTenantId,
        mrn: `TEST-${Date.now()}`,
        firstName: 'Test',
        lastName: 'Patient',
        dateOfBirth: new Date('1990-01-01'),
        gender: 'male',
        email: `patient-${Date.now()}@example.com`,
        phone: '+1234567890',
        address: '456 Test Ave',
        emergencyContactName: 'Emergency Contact',
        emergencyContactRelationship: 'Spouse',
        emergencyContactPhone: '+1234567891',
      },
    })
    testPatientId = patient.id
  })

  // Cleanup: Remove test data after all tests
  afterAll(async () => {
    // Delete in correct order due to foreign key constraints
    await prisma.appointment.deleteMany({
      where: { tenantId: testTenantId },
    })
    await prisma.patient.deleteMany({
      where: { tenantId: testTenantId },
    })
    await prisma.user.deleteMany({
      where: { tenantId: testTenantId },
    })
    await managementDb.tenant.delete({
      where: { id: testTenantId },
    })
    await prisma.$disconnect()
    await managementDb.$disconnect()
  })

  // Clean up appointments before each test
  beforeEach(async () => {
    await prisma.appointment.deleteMany({
      where: { tenantId: testTenantId },
    })
  })

  describe('checkAppointmentConflict', () => {
    it('should return no conflict when no appointments exist', async () => {
      const result = await checkAppointmentConflict({
        tenantId: testTenantId,
        doctorId: testDoctorId,
        appointmentDate: new Date('2024-12-10T10:00:00Z'),
        duration: 30,
      })

      expect(result.hasConflict).toBe(false)
      expect(result.conflictingAppointments).toHaveLength(0)
    })

    it('should detect conflict when appointments overlap exactly', async () => {
      // Create an existing appointment
      await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T10:00:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Test appointment',
        },
      })

      // Try to create another appointment at the same time
      const result = await checkAppointmentConflict({
        tenantId: testTenantId,
        doctorId: testDoctorId,
        appointmentDate: new Date('2024-12-10T10:00:00Z'),
        duration: 30,
      })

      expect(result.hasConflict).toBe(true)
      expect(result.conflictingAppointments).toHaveLength(1)
      expect(result.message).toContain('Doctor is not available')
      expect(result.conflictingAppointments[0].patientName).toBe('Test Patient')
    })

    it('should detect conflict when new appointment starts during existing appointment', async () => {
      // Existing appointment: 10:00 - 10:30
      await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T10:00:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Test appointment',
        },
      })

      // New appointment: 10:15 - 10:45 (starts during existing)
      const result = await checkAppointmentConflict({
        tenantId: testTenantId,
        doctorId: testDoctorId,
        appointmentDate: new Date('2024-12-10T10:15:00Z'),
        duration: 30,
      })

      expect(result.hasConflict).toBe(true)
      expect(result.conflictingAppointments).toHaveLength(1)
    })

    it('should detect conflict when new appointment ends during existing appointment', async () => {
      // Existing appointment: 10:00 - 10:30
      await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T10:00:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Test appointment',
        },
      })

      // New appointment: 09:45 - 10:15 (ends during existing)
      const result = await checkAppointmentConflict({
        tenantId: testTenantId,
        doctorId: testDoctorId,
        appointmentDate: new Date('2024-12-10T09:45:00Z'),
        duration: 30,
      })

      expect(result.hasConflict).toBe(true)
      expect(result.conflictingAppointments).toHaveLength(1)
    })

    it('should detect conflict when new appointment completely contains existing appointment', async () => {
      // Existing appointment: 10:15 - 10:30
      await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T10:15:00Z'),
          duration: 15,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Test appointment',
        },
      })

      // New appointment: 10:00 - 11:00 (contains existing)
      const result = await checkAppointmentConflict({
        tenantId: testTenantId,
        doctorId: testDoctorId,
        appointmentDate: new Date('2024-12-10T10:00:00Z'),
        duration: 60,
      })

      expect(result.hasConflict).toBe(true)
      expect(result.conflictingAppointments).toHaveLength(1)
    })

    it('should not detect conflict when appointments are back-to-back', async () => {
      // Existing appointment: 10:00 - 10:30
      await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T10:00:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Test appointment',
        },
      })

      // New appointment: 10:30 - 11:00 (starts exactly when previous ends)
      const result = await checkAppointmentConflict({
        tenantId: testTenantId,
        doctorId: testDoctorId,
        appointmentDate: new Date('2024-12-10T10:30:00Z'),
        duration: 30,
      })

      expect(result.hasConflict).toBe(false)
      expect(result.conflictingAppointments).toHaveLength(0)
    })

    it('should ignore cancelled and no-show appointments', async () => {
      // Create cancelled appointment
      await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T10:00:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'cancelled',
          reasonForVisit: 'Test appointment',
        },
      })

      // Create no-show appointment
      await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T10:00:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'no-show',
          reasonForVisit: 'Test appointment',
        },
      })

      // Try to create appointment at same time
      const result = await checkAppointmentConflict({
        tenantId: testTenantId,
        doctorId: testDoctorId,
        appointmentDate: new Date('2024-12-10T10:00:00Z'),
        duration: 30,
      })

      expect(result.hasConflict).toBe(false)
      expect(result.conflictingAppointments).toHaveLength(0)
    })

    it('should exclude specified appointment when checking conflicts (for updates)', async () => {
      // Create an appointment
      const appointment = await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T10:00:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Test appointment',
        },
      })

      // Check conflict for the same appointment (simulating update)
      const result = await checkAppointmentConflict({
        tenantId: testTenantId,
        doctorId: testDoctorId,
        appointmentDate: new Date('2024-12-10T10:00:00Z'),
        duration: 30,
        excludeAppointmentId: appointment.id,
      })

      expect(result.hasConflict).toBe(false)
      expect(result.conflictingAppointments).toHaveLength(0)
    })

    it('should detect multiple conflicting appointments', async () => {
      // Create two appointments that would conflict with a longer appointment
      await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T10:00:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Test appointment 1',
        },
      })

      await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T10:45:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Test appointment 2',
        },
      })

      // Try to create appointment that overlaps both
      const result = await checkAppointmentConflict({
        tenantId: testTenantId,
        doctorId: testDoctorId,
        appointmentDate: new Date('2024-12-10T10:00:00Z'),
        duration: 90,
      })

      expect(result.hasConflict).toBe(true)
      expect(result.conflictingAppointments.length).toBeGreaterThanOrEqual(1)
    })
  })

  describe('getAvailableTimeSlots', () => {
    it('should return all slots when no appointments exist', async () => {
      const slots = await getAvailableTimeSlots(
        testTenantId,
        testDoctorId,
        '2024-12-10',
        30,
        '09:00',
        '12:00'
      )

      // 09:00, 09:30, 10:00, 10:30, 11:00, 11:30 = 6 slots
      expect(slots.length).toBe(6)

      // Verify first and last slots (using UTC since dates are stored in UTC)
      expect(slots[0].getUTCHours()).toBe(9)
      expect(slots[0].getUTCMinutes()).toBe(0)
      expect(slots[slots.length - 1].getUTCHours()).toBe(11)
      expect(slots[slots.length - 1].getUTCMinutes()).toBe(30)
    })

    it('should exclude slots that conflict with existing appointments', async () => {
      // Create appointment at 10:00 - 10:30
      await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T10:00:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Test appointment',
        },
      })

      const slots = await getAvailableTimeSlots(
        testTenantId,
        testDoctorId,
        '2024-12-10',
        30,
        '09:00',
        '12:00'
      )

      // Should have 5 slots (6 total - 1 occupied)
      expect(slots.length).toBe(5)

      // 10:00 slot should not be in the available slots
      const hasConflictingSlot = slots.some(
        (slot) => slot.getUTCHours() === 10 && slot.getUTCMinutes() === 0
      )
      expect(hasConflictingSlot).toBe(false)
    })

    it('should handle multiple appointments and return correct available slots', async () => {
      // Create appointments at 09:00 and 11:00
      await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T09:00:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Test appointment 1',
        },
      })

      await prisma.appointment.create({
        data: {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: testDoctorId,
          appointmentDate: new Date('2024-12-10T11:00:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Test appointment 2',
        },
      })

      const slots = await getAvailableTimeSlots(
        testTenantId,
        testDoctorId,
        '2024-12-10',
        30,
        '09:00',
        '12:00'
      )

      // Should have 4 slots (6 total - 2 occupied)
      expect(slots.length).toBe(4)
    })
  })
})
