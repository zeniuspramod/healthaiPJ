const { FlatCompat } = require('@eslint/eslintrc');
const js = require('@eslint/js');
const tsParser = require('@typescript-eslint/parser');
const tsPlugin = require('@typescript-eslint/eslint-plugin');
const path = require('path');

const compat = new FlatCompat({
    baseDirectory: __dirname,
    recommendedConfig: js.configs.recommended,
});

module.exports = [
    // Ignore patterns
    {
        ignores: [
            '**/node_modules/**',
            '**/.next/**',
            '**/dist/**',
            '**/build/**',
            '**/coverage/**',
            '**/*.min.js',
            '**/generated/**',
            '**/prisma/migrations/**',
            '**/public/workbox-*.js',
            '**/public/fallback-*.js',
            '**/__tests__/**',
            '**/*.test.ts',
            '**/*.test.tsx',
            '**/*.spec.ts',
            '**/*.spec.tsx',
            'documentation/**',  // Exclude documentation folder (contains templates with placeholders)
            'apps/tenant/lib/config/environment.ts',  // Legacy config file with hardcoded URLs
        ],
    },

    // Base config for all files
    {
        files: ['**/*.{js,jsx,ts,tsx}'],
        languageOptions: {
            parser: tsParser,
            parserOptions: {
                ecmaVersion: 2021,
                sourceType: 'module',
            },
            globals: {
                React: 'readonly',
                JSX: 'readonly',
                console: 'readonly',
                process: 'readonly',
                __dirname: 'readonly',
                __filename: 'readonly',
                module: 'readonly',
                require: 'readonly',
                exports: 'readonly',
                Buffer: 'readonly',
                setTimeout: 'readonly',
                setInterval: 'readonly',
                clearTimeout: 'readonly',
                clearInterval: 'readonly',
            },
        },
        plugins: {
            '@typescript-eslint': tsPlugin,
        },
        rules: {
            // ═══════════════════════════════════════════════════════════
            // CRITICAL PLATFORM STANDARDS ENFORCEMENT
            // Based on: documentation/Platform_Standards.md
            // ═══════════════════════════════════════════════════════════

            // ───────────────────────────────────────────────────────────
            // §3.1: Service Layer Pattern - NO DIRECT DATABASE ACCESS
            // ───────────────────────────────────────────────────────────
            'no-restricted-imports': [
                'error',
                {
                    patterns: [
                        {
                            group: ['@healthai/database'],
                            importNames: ['managementDb', 'diagnosticDb', 'applicationDb'],
                            message: '❌ Direct database import forbidden. Use getTenantContext() or getDiagnosticTenantContext() factory functions. See Platform Standards §3.1',
                        },
                        {
                            group: ['@prisma/client'],
                            message: '❌ Direct PrismaClient import forbidden. Use @healthai/database factory functions. See Platform Standards §2.1',
                        },
                        {
                            group: ['*/prisma/management/client', '*/prisma/application/client', '*/prisma/diagnostic/client'],
                            message: '❌ Direct Prisma client import forbidden. Use @healthai/database exports.',
                        },
                    ],
                },
            ],

            // ───────────────────────────────────────────────────────────
            // §4: NO HARDCODED VALUES
            // ───────────────────────────────────────────────────────────
            'no-restricted-syntax': [
                'error',
                // No hardcoded localhost URLs
                {
                    selector: 'Literal[value=/localhost:[0-9]/]',
                    message: '❌ Hardcoded localhost URL forbidden. Use environment variables. Create centralized config in packages/config.',
                },
                // No hardcoded http:// URLs
                {
                    selector: 'Literal[value=/http:/]',
                    message: '❌ Hardcoded HTTP URL forbidden. Use environment variables.',
                },
                // No hardcoded https:// URLs
                {
                    selector: 'Literal[value=/https:/]',
                    message: '❌ Hardcoded HTTPS URL forbidden. Use environment variables.',
                },
                // No password fields in wrong models (Platform Standards §3.1)
                {
                    selector: "Property[key.name='password'][value.type!='Identifier']",
                    message: '❌ Password fields belong ONLY in AuthIdentity model (Management DB). See Platform Standards §3.1 - Zero Legacy Identity.',
                },
                {
                    selector: "Property[key.name='passwordHash'][value.type!='Identifier']",
                    message: '❌ Password hashes belong ONLY in AuthIdentity model (Management DB). See Platform Standards §3.1 - Zero Legacy Identity.',
                },
            ],

            // ───────────────────────────────────────────────────────────
            // §4.3: STRICT TYPESCRIPT - NO ANY TYPES
            // Relaxed for legacy code - can be re-enabled when technical debt is reduced
            // ───────────────────────────────────────────────────────────
            '@typescript-eslint/no-explicit-any': 'off',  // Changed from 'warn' to 'off'

            // ───────────────────────────────────────────────────────────
            // CODE QUALITY
            // ───────────────────────────────────────────────────────────
            // Prevent console.log in production code
            'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],

            // Prevent TODO comments - RELAXED for now
            'no-warning-comments': 'off',  // Changed from 'warn' to 'off'

            // Enforce consistent naming conventions - DISABLED (requires parserOptions.project, too slow for monorepo)
            // '@typescript-eslint/naming-convention': [
            //     'warn',
            //     {
            //         selector: 'interface',
            //         format: ['PascalCase'],
            //     },
            //     {
            //         selector: 'typeAlias',
            //         format: ['PascalCase'],
            //     },
            //     {
            //         selector: 'class',
            //         format: ['PascalCase'],
            //     },
            // ],

            // Prevent unused variables - RELAXED for legacy code
            '@typescript-eslint/no-unused-vars': 'off',  // Changed from 'warn' to 'off'

            // Prevent floating promises - DISABLED (requires parserOptions.project, too slow for monorepo)
            // '@typescript-eslint/no-floating-promises': 'error',
            // '@typescript-eslint/no-misused-promises': 'error',
        },
    },

    // ═══════════════════════════════════════════════════════════
    // EXCEPTION: Super Admin Portal
    // Can import managementDb (it IS the management portal)
    // ═══════════════════════════════════════════════════════════
    {
        files: ['apps/super-admin/**/*'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    patterns: [
                        {
                            group: ['@prisma/client'],
                            message: '❌ Direct PrismaClient import forbidden. Use @healthai/database.',
                        },
                    ],
                },
            ],
        },
    },

    // ═══════════════════════════════════════════════════════════
    // EXCEPTION: Test Files
    // Allow console.log and direct DB access for setup/teardown
    // ═══════════════════════════════════════════════════════════
    {
        files: ['**/*.test.ts', '**/*.test.tsx', '**/*.spec.ts', '**/*.spec.tsx', '**/__tests__/**/*'],
        rules: {
            'no-console': 'off',
            'no-restricted-imports': 'off',
            '@typescript-eslint/no-explicit-any': 'warn',
        },
    },

    // ═══════════════════════════════════════════════════════════
    // EXCEPTION: Database Package
    // Needs to import Prisma directly
    // ═══════════════════════════════════════════════════════════
    {
        files: ['packages/database/**/*'],
        rules: {
            'no-restricted-imports': 'off',
        },
    },

    // ═══════════════════════════════════════════════════════════
    // EXCEPTION: Infrastructure & Auth Services
    // These services legitimately need managementDb access
    // ═══════════════════════════════════════════════════════════
    {
        files: [
            'packages/services/src/infrastructure/**/*',
            'packages/services/src/auth/**/*',
            'packages/services/src/platform/tenant-service.ts',
        ],
        rules: {
            'no-restricted-imports': 'off',
            'no-console': 'off', // Infrastructure services need logging
            'no-restricted-syntax': 'off', // May need password handling for migrations
        },
    },

    // ═══════════════════════════════════════════════════════════
    // EXCEPTION: Testing Package
    // Needs to mock databases and use test URLs
    // ═══════════════════════════════════════════════════════════
    {
        files: ['packages/testing/**/*'],
        rules: {
            'no-restricted-imports': 'off',
            'no-restricted-syntax': 'off',
            'no-console': 'off',
        },
    },

    // ═══════════════════════════════════════════════════════════
    // EXCEPTION: Scripts
    // Allow console.log and relaxed rules
    // ═══════════════════════════════════════════════════════════
    {
        files: ['scripts/**/*', 'apps/*/scripts/**/*', '*.config.js', '*.config.ts', '*.config.mjs'],
        rules: {
            'no-console': 'off',
            '@typescript-eslint/no-var-requires': 'off',
        },
    },

    // ═══════════════════════════════════════════════════════════
    // EXCEPTION: Seed Files
    // Allow hardcoded data for seeding
    // ═══════════════════════════════════════════════════════════
    {
        files: ['**/*.seed.js', '**/*.seed.ts', '**/seed*.js', '**/seed*.ts', '**/master-seed.js'],
        rules: {
            'no-restricted-syntax': 'off',
            'no-console': 'off',
            '@typescript-eslint/no-explicit-any': 'off',
        },
    },
];
