
import { sharedDiagnosticDb } from '@healthai/database'

async function main() {
    console.log('--- Voice Agent Configs ---')
    // We need to query the voiceAgentConfig.
    // sharedDiagnosticDb is the PrismaClient instance for Diagnostic DB.

    try {
        const configs = await sharedDiagnosticDb.voiceAgentConfig.findMany()
        console.log(configs)
    } catch (e) {
        console.error('Error fetching voice configs:', e)
    }

    console.log('\n--- Tenant Configs ---')
    try {
        const tenants = await sharedDiagnosticDb.tenantConfig.findMany()
        console.log(tenants)
    } catch (e) {
        console.error('Error fetching tenants:', e)
    }
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
