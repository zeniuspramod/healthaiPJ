
import { sharedDiagnosticDb } from '@healthai/database'

const TENANT_ID = 'cmk3nicog00025yk8l6rwpvxr';

async function main() {
    console.log(`Checking Voice Agent Config for Tenant: ${TENANT_ID}`);

    const config = await sharedDiagnosticDb.voiceAgentConfig.findUnique({
        where: { tenantId: TENANT_ID }
    });

    console.log('Voice Agent Config:', config);
}

main()
    .catch(console.error)
    .finally(async () => {
        await sharedDiagnosticDb.$disconnect();
    });
