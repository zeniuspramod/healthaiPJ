
import { prisma } from '../lib/db'
import path from 'path'
import fs from 'fs'

// Manually load .env if not running via next/env
const envPath = path.join(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8');
    envConfig.split('\n').forEach(line => {
        const [key, value] = line.split('=');
        if (key && value) {
            process.env[key.trim()] = value.trim().replace(/^["']|["']$/g, '');
        }
    });
    console.log('Loaded .env file');
}

async function main() {
    const tenantId = 'cmj0y7rov0000he1q96mvj3r2'

    console.log(`Checking TenantConfig for ${tenantId}...`)

    const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId }
    })

    if (!tenant) {
        console.log('Tenant not found!')
        return
    }
    console.log('Tenant found:', tenant.name, 'Model:', tenant.deploymentModel)

    const config = await prisma.tenantConfig.findUnique({
        where: { tenantId: tenantId }
    })

    if (config) {
        console.log('TenantConfig found:', config)
    } else {
        console.log('TenantConfig MISSING. Creating it now...')

        // Construct fallback connection string if dedicated one is missing
        let connectionString = tenant.dedicatedDatabaseUrl || process.env.DATABASE_URL
        if (!connectionString) {
            console.error('No database URL available to create config.')
            return
        }

        const newConfig = await prisma.tenantConfig.create({
            data: {
                tenantId: tenant.id,
                tenantName: tenant.name,
                deploymentModel: tenant.deploymentModel,
                databaseConnectionString: connectionString,
                superAdminApiUrl: process.env.SUPER_ADMIN_API_BASE_URL || 'http://localhost:3000/api',
                superAdminApiKey: process.env.SUPER_ADMIN_API_KEY || 'development-super-admin-key',
            }
        })
        console.log('TenantConfig created successfully:', newConfig)
    }
}

main()
    .catch(e => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        // Disconnect handled by lib/db.ts usually, but explicit here if needed
    })
