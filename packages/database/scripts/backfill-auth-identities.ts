
/**
 * Backfill Auth Identities (Internal Package Script)
 * 
 * Usage: npx ts-node scripts/backfill-auth-identities.ts
 * (Run from packages/database root)
 */

import * as dotenv from 'dotenv'
import path from 'path'

// Load environment variables from auth-gateway .env
dotenv.config({ path: path.resolve(__dirname, '../../apps/auth-gateway/.env') })

import { PrismaClient as ManagementClient } from '../src/generated/management-client';
import { PrismaClient as ApplicationClient } from '../src/generated/application-client';
import { PrismaClient as DiagnosticClient } from '../prisma/src/generated/diagnostic-client';
import {
    managementDb,
    // We can't use DatabaseIsolationService from @healthai/services because of circular dependency
    // So we replicate the connection logic for this script
} from '../index';

// Minimal implementation of getting tenant connection for migration
async function getTenantConnection(tenantId: string) {
    const tenant = await managementDb.tenant.findUnique({
        where: { id: tenantId }
    })
    if (!tenant) throw new Error(`Tenant ${tenantId} not found`)

    if (tenant.deploymentModel === 'shared') {
        return process.env.DATABASE_URL!
    } else {
        // Isolated
        // We need to fetch config. For this script, let's assume we can access 
        // the management DB's TenantConfig if needed, or if encrypted, we might be stuck.
        // BUT: DatabaseIsolationService logic for 'isolated' uses DatabaseConfigurationService which uses KMS/Services.
        // If we run this script from 'packages/database', we can't easily import 'packages/services'.

        // workaround: For now, if you have isolated tenants, this script needs full env access or access to services.
        // Let's try to import services?
        // If we accept we are running in monorepo, we might be able to require('@healthai/services').

        throw new Error("Isolated tenant migration requires full service context. Run from root if possible, or implement decryption here.")
    }
}

// Re-implementing simplified logic to avoid huge dependency chain
async function main() {
    console.log('Starting Backfill of Auth Identities (Database Scope)...')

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
            tenantId: null
        })
    }

    // 2. Tenants 
    console.log('\n--- Processing Tenants ---')
    const tenants = await managementDb.tenant.findMany()

    for (const tenant of tenants) {
        console.log(`Processing Tenant: ${tenant.name} (${tenant.type})`)

        try {
            // For Shared Tenants, this is easy.
            // For Isolated, this script might fail if we don't have the connection string.
            // Assuming Shared for now or env vars present.

            let connectionString: string;
            if (tenant.deploymentModel === 'shared') {
                connectionString = process.env.DATABASE_URL!
            } else {
                console.warn(`Skipping Isolated Tenant ${tenant.name} - Run full script from root for isolated tenants support.`)
                continue;
            }

            if (tenant.type === 'diagnostic_center') {
                const db = new DiagnosticClient({
                    datasources: { db: { url: connectionString } }
                })
                try {
                    const users = await db.user.findMany()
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
                    await db.$disconnect()
                }
            } else {
                const db = new ApplicationClient({
                    datasources: { db: { url: connectionString } }
                })
                try {
                    const users = await db.user.findMany()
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
}

async function upsertIdentity(data: any) {
    try {
        const existing = await managementDb.authIdentity.findUnique({
            where: { email: data.email }
        })
        if (existing) {
            process.stdout.write('.')
            return
        }
        await managementDb.authIdentity.create({
            data: {
                email: data.email,
                passwordHash: data.passwordHash,
                userId: data.userId,
                role: data.role,
                tenantId: data.tenantId,
                portal: data.portal,
                isActive: true,
                isEmailVerified: true,
                mfaEnabled: false
            }
        })
        console.log(`\n  Created Identity for ${data.email}`)
    } catch (e) {
        console.error(e)
    }
}

main().catch(console.error).finally(() => managementDb.$disconnect())
