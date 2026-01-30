import { ManagementClient } from "@healthai/database"

const managementDb = new ManagementClient({
    datasources: {
        db: {
            url: process.env.MANAGEMENT_DATABASE_URL
        }
    }
})

async function updateTenantCurrency() {
    try {
        console.log('Updating all tenants to use INR currency...')
        
        const result = await managementDb.tenant.updateMany({
            data: {
                country: 'IN',
                currency: 'INR',
                dateFormat: 'DD/MM/YYYY',
                systemOfMeasurement: 'metric'
            }
        })
        
        console.log(`✅ Updated ${result.count} tenant(s) to use INR currency`)
        
        // Verify
        const tenants = await managementDb.tenant.findMany({
            select: {
                id: true,
                name: true,
                country: true,
                currency: true,
                dateFormat: true
            }
        })
        
        console.log('\nCurrent tenant settings:')
        tenants.forEach(t => {
            console.log(`  - ${t.name}: ${t.country} - ${t.currency} (${t.dateFormat})`)
        })
        
    } catch (error) {
        console.error('Error updating tenant currency:', error)
    } finally {
        await managementDb.$disconnect()
    }
}

updateTenantCurrency()
