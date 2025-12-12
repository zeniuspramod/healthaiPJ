// Test setup file
import { beforeAll, afterAll } from 'vitest'
import '@testing-library/jest-dom'

beforeAll(async () => {
  // Setup test environment
  process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://test:test@localhost:5432/test_db'
  process.env.NEXTAUTH_SECRET = 'test-secret-key-for-testing-only'
  process.env.NEXTAUTH_URL = 'http://localhost:3000'
})

afterAll(async () => {
  // Cleanup
})
