/**
 * Test setup for database integration tests
 */

import { beforeAll, afterAll } from 'vitest'

// Set up test environment variables
beforeAll(() => {
  // Ensure we have the required environment variables for testing
  if (!process.env.APPLICATION_DATABASE_URL) {
    process.env.APPLICATION_DATABASE_URL = 'postgresql://test:test@localhost:5432/healthai_test'
  }

  if (!process.env.MANAGEMENT_DATABASE_URL) {
    process.env.MANAGEMENT_DATABASE_URL = process.env.APPLICATION_DATABASE_URL
  }

  if (!process.env.DIAGNOSTIC_DATABASE_URL) {
    process.env.DIAGNOSTIC_DATABASE_URL = process.env.APPLICATION_DATABASE_URL
  }
})

afterAll(() => {
  // Clean up any global resources if needed
})