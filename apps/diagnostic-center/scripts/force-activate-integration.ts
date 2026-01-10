
import { sharedDiagnosticDb } from '@healthai/database'

const INTEGRATION_ID = 'cmk6so09f00lhezratbp4k2u1';

async function main() {
    console.log(`Force activating integration: ${INTEGRATION_ID}`);

    const result = await sharedDiagnosticDb.integration.update({
        where: { id: INTEGRATION_ID },
        data: {
            status: 'active',
            healthStatus: 'healthy' // Assume healthy to start
        }
    });

    console.log('Updated Integration:', result);
}

main()
    .catch(console.error)
    .finally(async () => {
        await sharedDiagnosticDb.$disconnect();
    });
