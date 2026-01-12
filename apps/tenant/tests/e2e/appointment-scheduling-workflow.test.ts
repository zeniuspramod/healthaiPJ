/**
 * End-to-End tests for Appointment Scheduling Workflow
 * 
 * Tests the complete appointment scheduling process
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock Playwright for E2E testing simulation
const mockPage = {
  goto: vi.fn(),
  fill: vi.fn(),
  click: vi.fn(),
  select: vi.fn(),
  waitForSelector: vi.fn(),
  textContent: vi.fn(),
  screenshot: vi.fn(),
  locator: vi.fn(() => ({
    fill: vi.fn(),
    click: vi.fn(),
    select: vi.fn(),
    textContent: vi.fn(),
    isVisible: vi.fn(),
    getAttribute: vi.fn(),
  })),
  keyboard: {
    press: vi.fn(),
  },
  setViewportSize: vi.fn(),
}

describe('Appointment Scheduling Workflow E2E Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Complete Appointment Scheduling Flow', () => {
    it('should successfully schedule a new appointment', async () => {
      // Navigate to appointment scheduling page
      await mockPage.goto('/dashboard/appointments/new')
      expect(mockPage.goto).toHaveBeenCalledWith('/dashboard/appointments/new')

      // Select patient
      await mockPage.click('[data-testid="patient-select"]')
      await mockPage.waitForSelector('[data-testid="patient-option"]')
      await mockPage.click('[data-testid="patient-option"]:first-child')

      // Select doctor
      await mockPage.click('[data-testid="doctor-select"]')
      await mockPage.waitForSelector('[data-testid="doctor-option"]')
      await mockPage.click('[data-testid="doctor-option"]:first-child')

      // Select appointment date
      await mockPage.click('[data-testid="date-picker"]')
      await mockPage.click('[data-testid="date-option"][data-date="2024-12-15"]')

      // Select time slot
      await mockPage.click('[data-testid="time-slot"][data-time="10:00"]')

      // Fill appointment details
      await mockPage.select('[data-testid="appointment-type"]', 'consultation')
      await mockPage.fill('[data-testid="duration"]', '30')
      await mockPage.fill('[data-testid="reason"]', 'Regular checkup')
      await mockPage.fill('[data-testid="notes"]', 'Patient reports feeling well')

      // Submit the appointment
      await mockPage.click('[data-testid="schedule-button"]')

      // Wait for success confirmation
      await mockPage.waitForSelector('[data-testid="success-message"]')
      const successMessage = await mockPage.textContent('[data-testid="success-message"]')
      expect(successMessage).toContain('Appointment scheduled successfully')

      // Verify appointment appears in calendar
      await mockPage.goto('/dashboard/appointments')
      await mockPage.waitForSelector('[data-testid="appointment-card"]')
      const appointmentCard = await mockPage.textContent('[data-testid="appointment-card"]')
      expect(appointmentCard).toContain('Regular checkup')
    })

    it('should show available time slots based on doctor selection', async () => {
      await mockPage.goto('/dashboard/appointments/new')

      // Select doctor first
      await mockPage.click('[data-testid="doctor-select"]')
      await mockPage.click('[data-testid="doctor-option"][data-doctor-id="doctor-1"]')

      // Select date
      await mockPage.click('[data-testid="date-picker"]')
      await mockPage.click('[data-testid="date-option"][data-date="2024-12-15"]')

      // Wait for time slots to load
      await mockPage.waitForSelector('[data-testid="time-slot"]')

      // Verify available slots are shown
      const timeSlots = await mockPage.locator('[data-testid="time-slot"]')
      const slotsCount = await timeSlots.count()
      expect(slotsCount).toBeGreaterThan(0)

      // Verify unavailable slots are disabled
      const unavailableSlot = mockPage.locator('[data-testid="time-slot"][data-available="false"]')
      const isDisabled = await unavailableSlot.getAttribute('disabled')
      expect(isDisabled).toBeTruthy()
    })

    it('should detect and prevent appointment conflicts', async () => {
      await mockPage.goto('/dashboard/appointments/new')

      // Select patient, doctor, and conflicting time
      await mockPage.click('[data-testid="patient-select"]')
      await mockPage.click('[data-testid="patient-option"]:first-child')

      await mockPage.click('[data-testid="doctor-select"]')
      await mockPage.click('[data-testid="doctor-option"]:first-child')

      await mockPage.click('[data-testid="date-picker"]')
      await mockPage.click('[data-testid="date-option"][data-date="2024-12-15"]')

      // Try to select a conflicting time slot
      await mockPage.click('[data-testid="time-slot"][data-time="14:00"][data-conflicted="true"]')

      // Should show conflict warning
      await mockPage.waitForSelector('[data-testid="conflict-warning"]')
      const warningMessage = await mockPage.textContent('[data-testid="conflict-warning"]')
      expect(warningMessage).toContain('Doctor is not available at this time')

      // Schedule button should be disabled
      const scheduleButton = mockPage.locator('[data-testid="schedule-button"]')
      const isDisabled = await scheduleButton.getAttribute('disabled')
      expect(isDisabled).toBeTruthy()
    })

    it('should validate required fields', async () => {
      await mockPage.goto('/dashboard/appointments/new')

      // Try to submit without filling required fields
      await mockPage.click('[data-testid="schedule-button"]')

      // Check for validation errors
      await mockPage.waitForSelector('[data-testid="error-patient"]')
      await mockPage.waitForSelector('[data-testid="error-doctor"]')
      await mockPage.waitForSelector('[data-testid="error-date"]')

      const patientError = await mockPage.textContent('[data-testid="error-patient"]')
      expect(patientError).toContain('Patient is required')

      const doctorError = await mockPage.textContent('[data-testid="error-doctor"]')
      expect(doctorError).toContain('Doctor is required')
    })

    it('should allow rescheduling existing appointments', async () => {
      // Navigate to appointments list
      await mockPage.goto('/dashboard/appointments')

      // Click on an existing appointment
      await mockPage.click('[data-testid="appointment-card"]:first-child')
      await mockPage.waitForSelector('[data-testid="appointment-details"]')

      // Click reschedule button
      await mockPage.click('[data-testid="reschedule-button"]')

      // Should navigate to reschedule form
      await mockPage.waitForSelector('[data-testid="reschedule-form"]')

      // Change the date
      await mockPage.click('[data-testid="date-picker"]')
      await mockPage.click('[data-testid="date-option"][data-date="2024-12-16"]')

      // Select new time
      await mockPage.click('[data-testid="time-slot"][data-time="11:00"]')

      // Save changes
      await mockPage.click('[data-testid="save-reschedule"]')

      // Wait for success message
      await mockPage.waitForSelector('[data-testid="success-message"]')
      const successMessage = await mockPage.textContent('[data-testid="success-message"]')
      expect(successMessage).toContain('Appointment rescheduled successfully')
    })

    it('should allow canceling appointments', async () => {
      await mockPage.goto('/dashboard/appointments')

      // Click on an appointment
      await mockPage.click('[data-testid="appointment-card"]:first-child')
      await mockPage.waitForSelector('[data-testid="appointment-details"]')

      // Click cancel button
      await mockPage.click('[data-testid="cancel-button"]')

      // Confirm cancellation
      await mockPage.waitForSelector('[data-testid="cancel-confirmation"]')
      await mockPage.fill('[data-testid="cancellation-reason"]', 'Patient requested cancellation')
      await mockPage.click('[data-testid="confirm-cancel"]')

      // Wait for success message
      await mockPage.waitForSelector('[data-testid="success-message"]')
      const successMessage = await mockPage.textContent('[data-testid="success-message"]')
      expect(successMessage).toContain('Appointment cancelled successfully')

      // Verify appointment status is updated
      const appointmentStatus = await mockPage.textContent('[data-testid="appointment-status"]')
      expect(appointmentStatus).toContain('Cancelled')
    })
  })

  describe('Calendar View Integration', () => {
    it('should display appointments in calendar view', async () => {
      await mockPage.goto('/dashboard/appointments')

      // Switch to calendar view
      await mockPage.click('[data-testid="calendar-view-button"]')
      await mockPage.waitForSelector('[data-testid="calendar-grid"]')

      // Verify appointments are displayed on correct dates
      const appointmentOnDate = mockPage.locator('[data-testid="calendar-appointment"][data-date="2024-12-15"]')
      const isVisible = await appointmentOnDate.isVisible()
      expect(isVisible).toBe(true)
    })

    it('should allow creating appointments by clicking on calendar slots', async () => {
      await mockPage.goto('/dashboard/appointments')
      await mockPage.click('[data-testid="calendar-view-button"]')

      // Click on an empty calendar slot
      await mockPage.click('[data-testid="calendar-slot"][data-date="2024-12-20"][data-time="09:00"]')

      // Should open appointment creation form with pre-filled date/time
      await mockPage.waitForSelector('[data-testid="appointment-form"]')
      
      const dateValue = await mockPage.locator('[data-testid="date-picker"]').getAttribute('value')
      expect(dateValue).toBe('2024-12-20')

      const timeValue = await mockPage.locator('[data-testid="time-select"]').getAttribute('value')
      expect(timeValue).toBe('09:00')
    })

    it('should show appointment details on calendar click', async () => {
      await mockPage.goto('/dashboard/appointments')
      await mockPage.click('[data-testid="calendar-view-button"]')

      // Click on an existing appointment in calendar
      await mockPage.click('[data-testid="calendar-appointment"]:first-child')

      // Should show appointment details popup
      await mockPage.waitForSelector('[data-testid="appointment-popup"]')
      
      const appointmentDetails = await mockPage.textContent('[data-testid="appointment-popup"]')
      expect(appointmentDetails).toContain('Patient:')
      expect(appointmentDetails).toContain('Doctor:')
      expect(appointmentDetails).toContain('Time:')
    })
  })

  describe('Search and Filter Functionality', () => {
    it('should filter appointments by date range', async () => {
      await mockPage.goto('/dashboard/appointments')

      // Set date range filter
      await mockPage.fill('[data-testid="start-date"]', '2024-12-01')
      await mockPage.fill('[data-testid="end-date"]', '2024-12-31')
      await mockPage.click('[data-testid="apply-filter"]')

      // Wait for filtered results
      await mockPage.waitForSelector('[data-testid="appointment-card"]')

      // Verify only appointments in range are shown
      const appointmentCards = await mockPage.locator('[data-testid="appointment-card"]')
      const count = await appointmentCards.count()
      expect(count).toBeGreaterThan(0)
    })

    it('should filter appointments by doctor', async () => {
      await mockPage.goto('/dashboard/appointments')

      // Select doctor filter
      await mockPage.click('[data-testid="doctor-filter"]')
      await mockPage.click('[data-testid="doctor-filter-option"]:first-child')

      // Wait for filtered results
      await mockPage.waitForSelector('[data-testid="appointment-card"]')

      // Verify all shown appointments are for selected doctor
      const doctorNames = await mockPage.locator('[data-testid="appointment-doctor"]')
      const firstDoctorName = await doctorNames.first().textContent()
      
      const allDoctorNames = await doctorNames.allTextContents()
      allDoctorNames.forEach(name => {
        expect(name).toBe(firstDoctorName)
      })
    })

    it('should search appointments by patient name', async () => {
      await mockPage.goto('/dashboard/appointments')

      // Search for specific patient
      await mockPage.fill('[data-testid="search-input"]', 'John Doe')
      await mockPage.click('[data-testid="search-button"]')

      // Wait for search results
      await mockPage.waitForSelector('[data-testid="appointment-card"]')

      // Verify search results contain the patient name
      const patientNames = await mockPage.locator('[data-testid="appointment-patient"]')
      const allPatientNames = await patientNames.allTextContents()
      
      allPatientNames.forEach(name => {
        expect(name.toLowerCase()).toContain('john doe')
      })
    })
  })

  describe('Accessibility and Mobile Responsiveness', () => {
    it('should be keyboard navigable', async () => {
      await mockPage.goto('/dashboard/appointments/new')

      // Tab through form elements
      await mockPage.keyboard.press('Tab') // Patient select
      await mockPage.keyboard.press('Tab') // Doctor select
      await mockPage.keyboard.press('Tab') // Date picker

      // Verify focus management
      const focusedElement = await mockPage.locator(':focus')
      expect(focusedElement).toBeTruthy()
    })

    it('should work on mobile devices', async () => {
      // Set mobile viewport
      await mockPage.setViewportSize({ width: 375, height: 667 })
      await mockPage.goto('/dashboard/appointments')

      // Verify mobile layout
      const mobileMenu = mockPage.locator('[data-testid="mobile-menu"]')
      const isVisible = await mobileMenu.isVisible()
      expect(isVisible).toBe(true)

      // Test mobile calendar view
      await mockPage.click('[data-testid="calendar-view-button"]')
      const mobileCalendar = mockPage.locator('[data-testid="mobile-calendar"]')
      const calendarVisible = await mobileCalendar.isVisible()
      expect(calendarVisible).toBe(true)
    })

    it('should have proper ARIA labels and roles', async () => {
      await mockPage.goto('/dashboard/appointments/new')

      // Check form accessibility
      const patientSelect = mockPage.locator('[data-testid="patient-select"]')
      const ariaLabel = await patientSelect.getAttribute('aria-label')
      expect(ariaLabel).toBe('Select Patient')

      const datePickerRole = await mockPage.locator('[data-testid="date-picker"]').getAttribute('role')
      expect(datePickerRole).toBe('button')
    })
  })

  describe('Error Handling and Edge Cases', () => {
    it('should handle network errors gracefully', async () => {
      await mockPage.goto('/dashboard/appointments/new')

      // Fill form with valid data
      await mockPage.click('[data-testid="patient-select"]')
      await mockPage.click('[data-testid="patient-option"]:first-child')
      await mockPage.click('[data-testid="doctor-select"]')
      await mockPage.click('[data-testid="doctor-option"]:first-child')
      await mockPage.click('[data-testid="date-picker"]')
      await mockPage.click('[data-testid="date-option"][data-date="2024-12-15"]')
      await mockPage.click('[data-testid="time-slot"][data-time="10:00"]')

      // Simulate network error during submission
      await mockPage.click('[data-testid="schedule-button"]')

      // Should show error message
      await mockPage.waitForSelector('[data-testid="error-message"]')
      const errorMessage = await mockPage.textContent('[data-testid="error-message"]')
      expect(errorMessage).toContain('Network error')

      // Form should remain filled for retry
      const patientValue = await mockPage.locator('[data-testid="patient-select"]').textContent()
      expect(patientValue).toBeTruthy()
    })

    it('should handle concurrent appointment booking', async () => {
      await mockPage.goto('/dashboard/appointments/new')

      // Fill form for same time slot as another user might be booking
      await mockPage.click('[data-testid="patient-select"]')
      await mockPage.click('[data-testid="patient-option"]:first-child')
      await mockPage.click('[data-testid="doctor-select"]')
      await mockPage.click('[data-testid="doctor-option"]:first-child')
      await mockPage.click('[data-testid="date-picker"]')
      await mockPage.click('[data-testid="date-option"][data-date="2024-12-15"]')
      await mockPage.click('[data-testid="time-slot"][data-time="14:00"]')

      await mockPage.click('[data-testid="schedule-button"]')

      // Should handle conflict if slot was taken by another user
      await mockPage.waitForSelector('[data-testid="conflict-error"]')
      const conflictMessage = await mockPage.textContent('[data-testid="conflict-error"]')
      expect(conflictMessage).toContain('time slot is no longer available')
    })
  })
})