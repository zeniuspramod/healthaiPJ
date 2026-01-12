/**
 * Basic test to verify test setup works
 */

import { describe, it, expect } from 'vitest'

describe('Basic Test Setup', () => {
  it('should run basic tests', () => {
    expect(1 + 1).toBe(2)
  })

  it('should have access to vitest globals', () => {
    expect(describe).toBeDefined()
    expect(it).toBeDefined()
    expect(expect).toBeDefined()
  })

  it('should mock platform services', async () => {
    // This test verifies that our mocking setup works
    const { validateSession } = await import('@healthai/services')
    expect(validateSession).toBeDefined()
  })
})