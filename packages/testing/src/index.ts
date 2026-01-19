/**
 * @healthai/testing
 * 
 * Shared testing utilities and configuration for all HealthAI portals.
 * 
 * Usage:
 * ```typescript
 * import { mockManagementDb, mockDiagnosticDb } from '@healthai/testing/mocks'
 * import { createTestPatient, createTestLabOrder } from '@healthai/testing/fixtures'
 * import { setupTestEnvironment } from '@healthai/testing/setup'
 * ```
 */

export * from './mocks'
export * from './fixtures'
export * from './helpers'
export * from './setup'
