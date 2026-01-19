import { defineConfig } from 'vitest/config'
import path from 'path'

/**
 * Vitest Configuration Template for HealthAI Portals
 * 
 * Copy this file to your portal's root directory as `vitest.config.ts`
 * and customize as needed.
 * 
 * Usage:
 * 1. Copy to apps/[portal-name]/vitest.config.ts
 * 2. Update the alias path if needed
 * 3. Add portal-specific configuration
 */

export default defineConfig({
    test: {
        // Use global test APIs (describe, it, expect, etc.)
        globals: true,

        // Test environment (node for API tests, jsdom for React components)
        environment: 'node',

        // Setup files - runs before each test file
        setupFiles: ['@healthai/testing/setup'],

        // Coverage configuration
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json', 'html'],
            exclude: [
                'node_modules/',
                '**/*.test.ts',
                '**/*.test.tsx',
                '**/*.config.ts',
                '**/*.config.js',
                '.next/',
                'dist/',
            ],
            // Coverage thresholds (following SAFE guidelines)
            thresholds: {
                statements: 60,
                branches: 60,
                functions: 60,
                lines: 60,
            },
        },

        // Test timeout (ms)
        testTimeout: 10000,

        // Hook timeout (ms)
        hookTimeout: 10000,
    },

    // Path aliases
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './'),
            '@/app': path.resolve(__dirname, './app'),
            '@/components': path.resolve(__dirname, './components'),
            '@/lib': path.resolve(__dirname, './lib'),
        },
    },
})
