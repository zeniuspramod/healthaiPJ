
import { ManagementClient } from '@healthai/database'

const prisma = new ManagementClient()

async function main() {
    console.log('Checking access to Tenant model from Tenant App...')

    try {
        // Attempt to query the Tenant table
        // We use 'any' cast because we want to see if the runtime works, even if types might be slightly off in this context
        const count = await (prisma as any).tenant.count()
        console.log(`Successfully accessed Tenant table. Count: ${count}`)

        const tenantId = 'cmj0y7rov0000he1q96mvj3r2'
        const tenant = await (prisma as any).tenant.findUnique({
            where: { id: tenantId }
        })
        console.log('Tenant fetch result:', tenant)

    } catch (error) {
        console.error('Error accessing Tenant table:', error)
    }
}

main()
    .finally(async () => {
        await prisma.$disconnect()
    })
