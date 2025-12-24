
import { ManagementClient } from '@healthai/database'
import dotenv from 'dotenv'
import path from 'path'

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), 'apps/tenant/.env') })
dotenv.config({ path: path.resolve(process.cwd(), 'apps/super-admin/.env') })

import * as fs from 'fs'

// import { DatabaseConfigurationService } from '../../apps/super-admin/lib/services/database-configuration-service' // Assuming we can use this, or we replicate logic
// Since we are in tenant app context, we might not have access to super-admin services easily due to build constraints.
// We will rely on reading the raw Tenant record.

const SHARED_PRISMA = new ManagementClient()
const TENANT_ID = 'cmj0y7rov0000he1q96mvj3r2'

async function main() {
    console.log(`Checking TenantConfig for tenant: ${TENANT_ID}`)

    // 1. Check if TenantConfig exists in Shared DB (It shouldn't if it's isolated, but good to check)
    const sharedConfig = await SHARED_PRISMA.tenantConfig.findUnique({
        where: { tenantId: TENANT_ID },
    })

    if (sharedConfig) {
        console.log('Found TenantConfig in SHARED database:', sharedConfig)
        if (sharedConfig.deploymentModel === 'isolated') {
            console.warn('WARNING: Isolated tenant has config in Shared DB. This might be incorrect if intentional isolation.')
        }
    } else {
        console.log('TenantConfig NOT found in SHARED database.')
    }

    // Parse Super Admin Env manually to get the separate DATABASE_URL
    const fs = require('fs')
    const superAdminEnvPath = path.resolve(process.cwd(), 'apps/super-admin/.env')
    const superAdminEnv = dotenv.parse(fs.readFileSync(superAdminEnvPath))
    const SUPER_ADMIN_DB_URL = superAdminEnv.DATABASE_URL

    if (!SUPER_ADMIN_DB_URL) {
        console.error('Could not find DATABASE_URL in apps/super-admin/.env')
        process.exit(1)
    }

    const SUPER_ADMIN_PRISMA = new ManagementClient({
        datasources: {
            db: {
                url: SUPER_ADMIN_DB_URL,
            },
        },
    })

    // 2. Fetch Tenant record to get Isolated DB Connection String
    // Use SUPER_ADMIN_PRISMA to find the Tenant
    const tenant = await (SUPER_ADMIN_PRISMA as any).tenant.findUnique({
        where: { id: TENANT_ID },
    })

    if (!tenant) {
        console.error('Tenant record not found in Shared DB!')
        return
    }

    console.log('Found Tenant record:', tenant)

    if (tenant.deploymentModel !== 'isolated') {
        console.log('Tenant is NOT isolated. Fix might be creating config in Shared DB.')
        // Logic for shared fix...
        return
    }

    if (!tenant.dedicatedDatabaseUrl) {
        console.error('Isolated tenant missing dedicatedDatabaseUrl!')
        return
    }

    // 3. Decrypt Connection String
    // We need to implement decryption logic similar to DatabaseEncryptionService
    // Assuming 'aes-256-gcm' format: iv:authTag:encrypted
    // And using process.env.ENCRYPTION_KEY or DATABASE_ENCRYPTION_KEY? 
    // Super Admin likely used DATABASE_ENCRYPTION_KEY.

    // Note: If we can't decrypt, we can't connect.
    // Let's attempt to decrypt assuming standard key.

    const connectionString = decrypt(tenant.dedicatedDatabaseUrl)

    if (!connectionString) {
        console.error('Failed to decrypt connection string.')
        return
    }

    console.log('Decrypted connection string (masked):', connectionString.replace(/:[^:]*@/, ':****@'))

    // 4. Move TenantConfig to ISOLATED DB
    // The user explicitly stated TenantConfig should ONLY be in Isolated DB for isolated tenants.
    // We previously created it in Shared DB. We must move it.

    try {
        // A. Delete from Shared DB (Cleanup)
        console.log('Deleting TenantConfig from SHARED database (cleanup)...')
        try {
            await SHARED_PRISMA.tenantConfig.delete({
                where: { tenantId: TENANT_ID }
            })
            console.log('Deleted TenantConfig from SHARED database.')
        } catch (e) {
            console.log('TenantConfig not found in SHARED database (already clean).')
        }

        // B. Ensure Tenant Record Exists in Shared DB (Registry)
        // This is crucial for the bootstrap lookup.
        console.log('Checking Tenant Registry in SHARED database...')
        try {
            const sharedTenant = await (SHARED_PRISMA as any).tenant.findUnique({
                where: { id: TENANT_ID }
            })

            if (!sharedTenant) {
                console.log('Tenant record missing in SHARED database. Syncing from Super Admin...')
                // Create/Sync Tenant Record
                // We need to map fields from Super Admin Tenant to Shared Tenant
                // Note: The schema might be identical.

                await (SHARED_PRISMA as any).tenant.create({
                    data: {
                        ...tenant, // Spread all fields from Super Admin tenant
                        // Ensure we don't copy ID if it fails constraint, but create expects it?
                        // If ID acts a key, it's fine.
                    }
                })
                console.log('Synced Tenant record to SHARED database.')
            } else {
                console.log('Tenant record already exists in SHARED database.')
            }
        } catch (e: any) {
            console.error('Failed to access/sync Tenant table in SHARED database:', e.message)
            if (e.code === 'P2021') {
                console.warn('CRITICAL: The "Tenant" table does not exist in the Shared Database.')
                console.warn('You must run migrations on the Shared Database to create the Tenant registry.')
                console.warn('Try running: npx prisma db push --schema packages/database/prisma/schema.prisma')
            }
        }

        // C. Create TenantConfig in ISOLATED DB
        console.log('Creating TenantConfig in ISOLATED database...')

        const isolatedClient = new ManagementClient({
            datasources: {
                db: {
                    url: connectionString,
                },
            },
        })

        try {
            const isolatedConfig = await isolatedClient.tenantConfig.findUnique({
                where: { tenantId: TENANT_ID }
            })

            if (!isolatedConfig) {
                await isolatedClient.tenantConfig.create({
                    data: {
                        tenantId: TENANT_ID,
                        tenantName: tenant.name,
                        deploymentModel: 'isolated',
                        superAdminApiUrl: 'http://localhost:3000',
                        superAdminApiKey: 'placeholder-key',
                        databaseConnectionString: tenant.dedicatedDatabaseUrl // Store it encrypted
                    }
                })
                console.log('Successfully created TenantConfig in ISOLATED database.')
            } else {
                console.log('TenantConfig already exists in ISOLATED database.')
            }
        } finally {
            await isolatedClient.$disconnect()
        }

    } catch (err) {
        console.error('Error during Fix execution:', err)
    }
}



function decrypt(text: string): string | null {
    try {
        const crypto = require('crypto')

        // Parse JSON format
        let parts
        try {
            parts = JSON.parse(text)
        } catch (e) {
            console.error('Failed to parse encrypted string as JSON:', e)
            return null
        }

        if (!parts.encrypted || !parts.iv || !parts.authTag) {
            console.error('Invalid encrypted data structure')
            return null
        }

        const iv = Buffer.from(parts.iv, 'base64')
        const authTag = Buffer.from(parts.authTag, 'base64')
        const encrypted = parts.encrypted

        // Try DATABASE_ENCRYPTION_KEY (from super-admin env)
        const keyString = process.env.DATABASE_ENCRYPTION_KEY
        if (!keyString) {
            console.error('No DATABASE_ENCRYPTION_KEY found in env.')
            return null
        }

        const key = Buffer.from(keyString, 'base64')

        const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
        decipher.setAuthTag(authTag)

        let decrypted = decipher.update(encrypted, 'base64', 'utf8')
        decrypted += decipher.final('utf8')
        return decrypted
    } catch (e) {
        console.error('Decryption failed:', e)
        return null
    }
}

main()
    .catch(console.error)
    .finally(async () => {
        await SHARED_PRISMA.$disconnect()
    })
