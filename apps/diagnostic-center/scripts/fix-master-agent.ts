
import { getDiagnosticTenantContext } from '@healthai/database';

async function main() {
    const tenantId = 'cmkc5w6kq000yv0u2r2yg94y4';
    console.log(`Fixing master agent for tenant: ${tenantId}`);

    try {
        const { db } = await getDiagnosticTenantContext(tenantId);

        // Find the agent with type 'master'
        const masterAgent = await db.agent.findFirst({
            where: {
                tenantId: tenantId,
                agentType: 'master'
            }
        });

        if (!masterAgent) {
            console.log('No agent with type "master" found.');
            return;
        }

        console.log(`Found master agent: ${masterAgent.id} (${masterAgent.name})`);
        console.log(`Current isRouter: ${masterAgent.isRouter}`);

        if (masterAgent.isRouter) {
            console.log('Agent is already a router. No changes needed.');
            return;
        }

        // Update isRouter to true
        const updated = await db.agent.update({
            where: { id: masterAgent.id },
            data: { isRouter: true }
        });

        console.log(`Updated agent ${updated.id}. New isRouter: ${updated.isRouter}`);

    } catch (error) {
        console.error('Error fixing agent:', error);
    }
}

main();
