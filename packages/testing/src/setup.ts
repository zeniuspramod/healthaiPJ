/**
 * Test Setup and Configuration
 *
 * Global setup for Vitest tests across all portals.
 * This file is imported in vitest.config.ts via setupFiles.
 */

import { beforeAll, afterAll, afterEach, vi } from "vitest";
import { mockReset } from "vitest-mock-extended";
import { mockManagementDb, mockDiagnosticDb, mockApplicationDb } from "./mocks";

/**
 * Setup test environment before all tests
 */
beforeAll(() => {
  // Set test environment variables (using type assertion to bypass readonly)
  (process.env as any).NODE_ENV = "test";
  (process.env as any).DATABASE_URL =
    "postgresql://test:test@localhost:5432/test";

  // Mock console methods to reduce noise in test output
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});

  // Keep warn and error for debugging
  // vi.spyOn(console, 'warn').mockImplementation(() => {})
  // vi.spyOn(console, 'error').mockImplementation(() => {})
});

/**
 * Reset mocks after each test to prevent test pollution
 */
afterEach(() => {
  mockReset(mockManagementDb);
  mockReset(mockDiagnosticDb);
  mockReset(mockApplicationDb);
  vi.clearAllMocks();
});

/**
 * Cleanup after all tests
 */
afterAll(() => {
  vi.restoreAllMocks();
});

/**
 * Setup test environment for a specific portal
 *
 * @example
 * ```typescript
 * import { setupTestEnvironment } from '@healthai/testing/setup'
 *
 * describe('My Test Suite', () => {
 *   setupTestEnvironment('diagnostic-center')
 *
 *   it('should work', () => {
 *     // Your test
 *   })
 * })
 * ```
 */
export function setupTestEnvironment(
  portal:
    | "super-admin"
    | "tenant"
    | "diagnostic-center"
    | "patient"
    | "auth-gateway",
) {
  beforeAll(() => {
    // Portal-specific setup
    process.env.PORTAL = portal;
  });
}

/**
 * Create a test context with mocked dependencies
 *
 * @example
 * ```typescript
 * const ctx = createTestContext()
 * ctx.mockManagementDb.tenant.findUnique.mockResolvedValue(mockTenant)
 * ```
 */
export function createTestContext() {
  return {
    mockManagementDb,
    mockDiagnosticDb,
    mockApplicationDb,
  };
}
