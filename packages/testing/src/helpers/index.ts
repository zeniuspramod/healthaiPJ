/**
 * Test Helpers
 * 
 * Utility functions for testing.
 */

import { vi } from 'vitest'

/**
 * Wait for a specified number of milliseconds
 * Useful for testing async operations
 */
export function wait(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Create a mock Next.js request object
 */
export function createMockRequest(overrides?: Partial<{
    method: string
    url: string
    headers: Record<string, string>
    body: unknown
}>) {
    return {
        method: overrides?.method || 'GET',
        url: overrides?.url || '/api/test',
        headers: new Headers(overrides?.headers || {}),
        json: vi.fn().mockResolvedValue(overrides?.body || {}),
    }
}

/**
 * Create a mock Next.js response object
 */
export function createMockResponse() {
    return {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
        send: vi.fn().mockReturnThis(),
    }
}

/**
 * Create a mock Next.js context object
 */
export function createMockContext(overrides?: Partial<{
    params: Record<string, string>
    searchParams: Record<string, string>
}>) {
    return {
        params: Promise.resolve(overrides?.params || {}),
        searchParams: overrides?.searchParams || {},
    }
}

/**
 * Assert that a function throws an error with a specific message
 */
export async function expectToThrow(
    fn: () => Promise<unknown> | unknown,
    expectedMessage?: string | RegExp
) {
    try {
        await fn()
        throw new Error('Expected function to throw, but it did not')
    } catch (error) {
        if (expectedMessage) {
            const message = error instanceof Error ? error.message : String(error)
            if (typeof expectedMessage === 'string') {
                if (!message.includes(expectedMessage)) {
                    throw new Error(`Expected error message to include "${expectedMessage}", but got "${message}"`)
                }
            } else {
                if (!expectedMessage.test(message)) {
                    throw new Error(`Expected error message to match ${expectedMessage}, but got "${message}"`)
                }
            }
        }
    }
}

/**
 * Create a spy on console methods
 */
export function spyOnConsole() {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => { })
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => { })
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => { })

    return {
        log: logSpy,
        warn: warnSpy,
        error: errorSpy,
        restore: () => {
            logSpy.mockRestore()
            warnSpy.mockRestore()
            errorSpy.mockRestore()
        },
    }
}
