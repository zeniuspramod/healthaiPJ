
/**
 * Backfill Auth Identities
 * 
 * This script iterates through all existing users in:
 * 1. Super Admin Management DB
 * 2. Tenant Application DBs (Shared & Isolated)
 * 3. Diagnostic Center DBs
 * 
 * And creates corresponding `AuthIdentity` records in the Management DB.
 * This is the "Big Bang" migration script.
 * 
 * usage: npx ts-node scripts/backfill-auth-identities.ts
 */

import * as dotenv from 'dotenv'
import path from 'path'

// Load environment variables from auth-gateway .env
dotenv.config({ path: path.resolve(__dirname, '../apps/auth-gateway/.env') })

import {
    managementDb,
    ApplicationClient,
    DiagnosticClient,
    DatabaseIsolationService
} from '@healthai/database'

async function main() {
    console.log('Starting Backfill of Auth Identities...')

    // 1. Super Admins
    console.log('\n--- Processing Super Admins ---')
    const superAdmins = await managementDb.superAdmin.findMany()
    for (const admin of superAdmins) {
        await upsertIdentity({
            email: admin.email,
            passwordHash: admin.password,
            userId: admin.id,
            role: admin.role,
            firstName: admin.firstName,
            lastName: admin.lastName,
            portal: 'super_admin',
            tenantId: null // Explicitly null
        })
    }

    // 2. Tenants (Application & Diagnostic)
    console.log('\n--- Processing Tenants ---')
    const tenants = await managementDb.tenant.findMany()

    for (const tenant of tenants) {
        console.log(`Processing Tenant: ${tenant.name} (${tenant.type})`)

        try {
            const connection = await DatabaseIsolationService.getTenantDatabaseConnection(tenant.id)

            // Handle Diagnostic Centers
            if (tenant.type === 'diagnostic_center') {
                const db = new DiagnosticClient({
                    datasources: { db: { url: connection.connectionString } }
                })

                try {
                    const users = await db.user.findMany()
                    console.log(`  Found ${users.length} users in Diagnostic DB`)

                    for (const user of users) {
                        await upsertIdentity({
                            email: user.email,
                            passwordHash: user.password,
                            userId: user.id,
                            role: user.role,
                            firstName: user.firstName,
                            lastName: user.lastName,
                            portal: 'diagnostic',
                            tenantId: tenant.id
                        })
                    }
                } finally {
                    // Check if we need to disconnect? 
                    // Prisma clients manage their own pool, but explicit disconnect is good for scripts.
                    await db.$disconnect()
                }

            } else {
                // Standard Application Tenants (Hospital, Clinic)
                const db = new ApplicationClient({
                    datasources: { db: { url: connection.connectionString } }
                })

                try {
                    const users = await db.user.findMany()
                    console.log(`  Found ${users.length} users in Application DB`)

                    for (const user of users) {
                        await upsertIdentity({
                            email: user.email,
                            passwordHash: user.password,
                            userId: user.id,
                            role: user.role,
                            firstName: user.firstName,
                            lastName: user.lastName,
                            portal: 'tenant',
                            tenantId: tenant.id
                        })
                    }
                } finally {
                    await db.$disconnect()
                }
            }

        } catch (error) {
            console.error(`  Failed to process tenant ${tenant.name}:`, error)
        }
    }

    console.log('\n--- Backfill Complete ---')
}

// Helper to upsert identity safely
async function upsertIdentity(data: {
    email: string,
    passwordHash: string,
    userId: string,
    role: string,
    firstName: string,
    lastName: string,
    portal: string,
    tenantId: string | null
}) {
    try {
        const existing = await managementDb.authIdentity.findUnique({
            where: { email: data.email }
        })

        if (existing) {
            console.log(`  Skipping ${data.email} (Already Exists)`)
            return
        }

        await managementDb.authIdentity.create({
            data: {
                email: data.email,
                passwordHash: data.passwordHash, // Assuming bcrypt hash matches
                userId: data.userId,
                role: data.role,
                tenantId: data.tenantId,
                portal: data.portal,
                isActive: true,
                isEmailVerified: true, // Legacy users are verified
                mfaEnabled: false
            }
        })
        console.log(`  Created Identity for ${data.email}`)

    } catch (error) {
        console.error(`  Error creating identity for ${data.email}:`, error)
    }
}

main().catch(console.error).finally(() => managementDb.$disconnect())
