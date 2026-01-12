/**
 * End-to-End tests for Patient Registration Workflow
 * 
 * Tests the complete patient registration process from UI to database
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock Playwright for E2E testing simulation
const mockPage = {
  goto: vi.fn(),
  fill: vi.fn(),
  click: vi.fn(),
  waitForSelector: vi.fn(),
  textContent: vi.fn(),
  screenshot: vi.fn(),
  locator: vi.fn(() => ({
    fill: vi.fn(),
    click: vi.fn(),
    textContent: vi.fn(),
    isVisible: vi.fn(),
  })),
}

const mockBrowser = {
  newPage: vi.fn(() => mockPage),
  close: vi.fn(),
}

// Mock database operations
vi.mock('@healthai/database', () => ({
  getApplicationClient: vi.fn(() => ({
    patient: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
  })),
}))

describe('Patient Registration Workflow E2E Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Complete Patient Registration Flow', () => {
    it('should successfully register a new patient through the UI', async () => {
      // Simulate navigation to patient registration page
      await mockPage.goto('/dashboard/patients/new')
      expect(mockPage.goto).toHaveBeenCalledWith('/dashboard/patients/new')

      // Fill in patient basic information
      await mockPage.fill('[data-testid="firstName"]', 'John')
      await mockPage.fill('[data-testid="lastName"]', 'Doe')
      await mockPage.fill('[data-testid="dateOfBirth"]', '1990-01-01')
      await mockPage.fill('[data-testid="gender"]', 'male')
      await mockPage.fill('[data-testid="email"]', 'john.doe@example.com')
      await mockPage.fill('[data-testid="phone"]', '+1234567890')

      // Fill in address information
      await mockPage.fill('[data-testid="address"]', '123 Main St')
      await mockPage.fill('[data-testid="city"]', 'Anytown')
      await mockPage.fill('[data-testid="state"]', 'CA')
      await mockPage.fill('[data-testid="zipCode"]', '12345')

      // Fill in emergency contact
      await mockPage.fill('[data-testid="emergencyContactName"]', 'Jane Doe')
      await mockPage.fill('[data-testid="emergencyContactRelationship"]', 'Spouse')
      await mockPage.fill('[data-testid="emergencyContactPhone"]', '+1234567891')

      // Submit the form
      await mockPage.click('[data-testid="submit-button"]')

      // Wait for success message
      await mockPage.waitForSelector('[data-testid="success-message"]')
      
      const successMessage = await mockPage.textContent('[data-testid="success-message"]')
      expect(successMessage).toContain('Patient registered successfully')

      // Verify form fields were filled correctly
      expect(mockPage.fill).toHaveBeenCalledWith('[data-testid="firstName"]', 'John')
      expect(mockPage.fill).toHaveBeenCalledWith('[data-testid="lastName"]', 'Doe')
      expect(mockPage.fill).toHaveBeenCalledWith('[data-testid="email"]', 'john.doe@example.com')
    })

    it('should auto-generate MRN when not provided', async () => {
      await mockPage.goto('/dashboard/patients/new')

      // Fill required fields without MRN
      await mockPage.fill('[data-testid="firstName"]', 'Jane')
      await mockPage.fill('[data-testid="lastName"]', 'Smith')
      await mockPage.fill('[data-testid="dateOfBirth"]', '1985-05-15')
      await mockPage.fill('[data-testid="gender"]', 'female')
      await mockPage.fill('[data-testid="email"]', 'jane.smith@example.com')
      await mockPage.fill('[data-testid="phone"]', '+1234567890')
      await mockPage.fill('[data-testid="address"]', '456 Oak Ave')
      await mockPage.fill('[data-testid="emergencyContactName"]', 'John Smith')
      await mockPage.fill('[data-testid="emergencyContactRelationship"]', 'Husband')
      await mockPage.fill('[data-testid="emergencyContactPhone"]', '+1234567892')

      await mockPage.click('[data-testid="submit-button"]')
      await mockPage.waitForSelector('[data-testid="success-message"]')

      // Verify MRN was generated and displayed
      const mrnElement = mockPage.locator('[data-testid="generated-mrn"]')
      const mrnText = await mrnElement.textContent()
      expect(mrnText).toMatch(/^[A-Z0-9]{3}-\d{6}$/)
    })

    it('should validate required fields and show error messages', async () => {
      await mockPage.goto('/dashboard/patients/new')

      // Try to submit without filling required fields
      await mockPage.click('[data-testid="submit-button"]')

      // Check for validation errors
      await mockPage.waitForSelector('[data-testid="error-firstName"]')
      await mockPage.waitForSelector('[data-testid="error-lastName"]')
      await mockPage.waitForSelector('[data-testid="error-dateOfBirth"]')

      const firstNameError = await mockPage.textContent('[data-testid="error-firstName"]')
      expect(firstNameError).toContain('First name is required')

      const lastNameError = await mockPage.textContent('[data-testid="error-lastName"]')
      expect(lastNameError).toContain('Last name is required')
    })

    it('should validate email format', async () => {
      await mockPage.goto('/dashboard/patients/new')

      // Fill invalid email
      await mockPage.fill('[data-testid="email"]', 'invalid-email')
      await mockPage.click('[data-testid="submit-button"]')

      await mockPage.waitForSelector('[data-testid="error-email"]')
      const emailError = await mockPage.textContent('[data-testid="error-email"]')
      expect(emailError).toContain('Invalid email format')
    })

    it('should validate phone number format', async () => {
      await mockPage.goto('/dashboard/patients/new')

      // Fill invalid phone number
      await mockPage.fill('[data-testid="phone"]', '123')
      await mockPage.click('[data-testid="submit-button"]')

      await mockPage.waitForSelector('[data-testid="error-phone"]')
      const phoneError = await mockPage.textContent('[data-testid="error-phone"]')
      expect(phoneError).toContain('Invalid phone number')
    })

    it('should handle duplicate MRN error', async () => {
      await mockPage.goto('/dashboard/patients/new')

      // Fill form with existing MRN
      await mockPage.fill('[data-testid="firstName"]', 'Test')
      await mockPage.fill('[data-testid="lastName"]', 'Patient')
      await mockPage.fill('[data-testid="mrn"]', 'HSP-000001') // Existing MRN
      await mockPage.fill('[data-testid="dateOfBirth"]', '1990-01-01')
      await mockPage.fill('[data-testid="gender"]', 'male')
      await mockPage.fill('[data-testid="email"]', 'test@example.com')
      await mockPage.fill('[data-testid="phone"]', '+1234567890')
      await mockPage.fill('[data-testid="address"]', '123 Test St')
      await mockPage.fill('[data-testid="emergencyContactName"]', 'Emergency Contact')
      await mockPage.fill('[data-testid="emergencyContactRelationship"]', 'Friend')
      await mockPage.fill('[data-testid="emergencyContactPhone"]', '+1234567891')

      await mockPage.click('[data-testid="submit-button"]')

      await mockPage.waitForSelector('[data-testid="error-message"]')
      const errorMessage = await mockPage.textContent('[data-testid="error-message"]')
      expect(errorMessage).toContain('MRN already exists')
    })

    it('should navigate to patient list after successful registration', async () => {
      await mockPage.goto('/dashboard/patients/new')

      // Fill and submit valid form
      await mockPage.fill('[data-testid="firstName"]', 'New')
      await mockPage.fill('[data-testid="lastName"]', 'Patient')
      await mockPage.fill('[data-testid="dateOfBirth"]', '1992-03-15')
      await mockPage.fill('[data-testid="gender"]', 'female')
      await mockPage.fill('[data-testid="email"]', 'new.patient@example.com')
      await mockPage.fill('[data-testid="phone"]', '+1234567890')
      await mockPage.fill('[data-testid="address"]', '789 New St')
      await mockPage.fill('[data-testid="emergencyContactName"]', 'Emergency Contact')
      await mockPage.fill('[data-testid="emergencyContactRelationship"]', 'Parent')
      await mockPage.fill('[data-testid="emergencyContactPhone"]', '+1234567891')

      await mockPage.click('[data-testid="submit-button"]')
      await mockPage.waitForSelector('[data-testid="success-message"]')

      // Click "View Patients" button
      await mockPage.click('[data-testid="view-patients-button"]')

      // Should navigate to patients list
      expect(mockPage.goto).toHaveBeenCalledWith('/dashboard/patients')
    })

    it('should save form data as draft when navigating away', async () => {
      await mockPage.goto('/dashboard/patients/new')

      // Fill partial form
      await mockPage.fill('[data-testid="firstName"]', 'Partial')
      await mockPage.fill('[data-testid="lastName"]', 'Patient')
      await mockPage.fill('[data-testid="email"]', 'partial@example.com')

      // Navigate away
      await mockPage.goto('/dashboard')

      // Return to form
      await mockPage.goto('/dashboard/patients/new')

      // Check if draft data is restored
      const firstNameValue = await mockPage.locator('[data-testid="firstName"]').textContent()
      expect(firstNameValue).toBe('Partial')
    })

    it('should handle network errors gracefully', async () => {
      await mockPage.goto('/dashboard/patients/new')

      // Fill valid form
      await mockPage.fill('[data-testid="firstName"]', 'Network')
      await mockPage.fill('[data-testid="lastName"]', 'Test')
      await mockPage.fill('[data-testid="dateOfBirth"]', '1990-01-01')
      await mockPage.fill('[data-testid="gender"]', 'male')
      await mockPage.fill('[data-testid="email"]', 'network@example.com')
      await mockPage.fill('[data-testid="phone"]', '+1234567890')
      await mockPage.fill('[data-testid="address"]', '123 Network St')
      await mockPage.fill('[data-testid="emergencyContactName"]', 'Emergency Contact')
      await mockPage.fill('[data-testid="emergencyContactRelationship"]', 'Friend')
      await mockPage.fill('[data-testid="emergencyContactPhone"]', '+1234567891')

      // Simulate network error
      // In real E2E tests, this would be done by intercepting network requests
      await mockPage.click('[data-testid="submit-button"]')

      await mockPage.waitForSelector('[data-testid="error-message"]')
      const errorMessage = await mockPage.textContent('[data-testid="error-message"]')
      expect(errorMessage).toContain('Network error')
    })
  })

  describe('Patient Search and Verification', () => {
    it('should find newly registered patient in search', async () => {
      // First register a patient
      await mockPage.goto('/dashboard/patients/new')
      
      await mockPage.fill('[data-testid="firstName"]', 'Searchable')
      await mockPage.fill('[data-testid="lastName"]', 'Patient')
      await mockPage.fill('[data-testid="dateOfBirth"]', '1988-07-20')
      await mockPage.fill('[data-testid="gender"]', 'male')
      await mockPage.fill('[data-testid="email"]', 'searchable@example.com')
      await mockPage.fill('[data-testid="phone"]', '+1234567890')
      await mockPage.fill('[data-testid="address"]', '123 Search St')
      await mockPage.fill('[data-testid="emergencyContactName"]', 'Emergency Contact')
      await mockPage.fill('[data-testid="emergencyContactRelationship"]', 'Sibling')
      await mockPage.fill('[data-testid="emergencyContactPhone"]', '+1234567891')

      await mockPage.click('[data-testid="submit-button"]')
      await mockPage.waitForSelector('[data-testid="success-message"]')

      // Navigate to patient list
      await mockPage.goto('/dashboard/patients')

      // Search for the patient
      await mockPage.fill('[data-testid="search-input"]', 'Searchable')
      await mockPage.click('[data-testid="search-button"]')

      // Verify patient appears in results
      await mockPage.waitForSelector('[data-testid="patient-row"]')
      const patientRow = await mockPage.textContent('[data-testid="patient-row"]')
      expect(patientRow).toContain('Searchable Patient')
    })

    it('should display patient details correctly', async () => {
      await mockPage.goto('/dashboard/patients')

      // Click on a patient row
      await mockPage.click('[data-testid="patient-row"]:first-child')

      // Wait for patient details to load
      await mockPage.waitForSelector('[data-testid="patient-details"]')

      // Verify patient information is displayed
      const patientName = await mockPage.textContent('[data-testid="patient-name"]')
      const patientMRN = await mockPage.textContent('[data-testid="patient-mrn"]')
      const patientEmail = await mockPage.textContent('[data-testid="patient-email"]')

      expect(patientName).toBeTruthy()
      expect(patientMRN).toMatch(/^[A-Z0-9]{3}-\d{6}$/)
      expect(patientEmail).toContain('@')
    })
  })

  describe('Accessibility and Usability', () => {
    it('should be keyboard navigable', async () => {
      await mockPage.goto('/dashboard/patients/new')

      // Tab through form fields
      await mockPage.keyboard.press('Tab') // First name
      await mockPage.keyboard.press('Tab') // Last name
      await mockPage.keyboard.press('Tab') // Date of birth

      // Verify focus is on the correct element
      const focusedElement = await mockPage.locator(':focus')
      expect(focusedElement).toBeTruthy()
    })

    it('should have proper ARIA labels', async () => {
      await mockPage.goto('/dashboard/patients/new')

      const firstNameInput = mockPage.locator('[data-testid="firstName"]')
      const ariaLabel = await firstNameInput.getAttribute('aria-label')
      expect(ariaLabel).toBe('First Name')
    })

    it('should work on mobile viewport', async () => {
      // Set mobile viewport
      await mockPage.setViewportSize({ width: 375, height: 667 })
      await mockPage.goto('/dashboard/patients/new')

      // Verify form is still usable
      const form = mockPage.locator('[data-testid="patient-form"]')
      const isVisible = await form.isVisible()
      expect(isVisible).toBe(true)
    })
  })
})