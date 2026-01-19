import { defineConfig } from 'vitest/config'
import path from 'path'

/**
 * Vitest Configuration for Diagnostic Center Portal
 * 
 * Uses shared testing utilities from @healthai/testing
 */

export default defineConfig({
    test: {
        // Use global test APIs (describe, it, expect, etc.)
        globals: true,

        // Test environment (node for API tests, jsdom for React components)
        environment: 'node',

        // Setup files - runs before each test file
        // This imports the shared test setup from @healthai/testing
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
                'scripts/',
                '**/*.seed.js',
            ],
            // Coverage thresholds (following SAFE guidelines §1.1)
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

    // Path aliases (matching tsconfig.json)
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './'),
            '@/app': path.resolve(__dirname, './app'),
            '@/components': path.resolve(__dirname, './components'),
            '@/lib': path.resolve(__dirname, './lib'),
        },
    },
})
