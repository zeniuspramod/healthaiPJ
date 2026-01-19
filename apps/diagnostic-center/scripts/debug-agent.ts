
import { getDiagnosticTenantContext } from '@healthai/database';

async function main() {
    const tenantId = 'cmkc5w6kq000yv0u2r2yg94y4';
    console.log(`Checking agents for tenant: ${tenantId}`);

    try {
        const { db } = await getDiagnosticTenantContext(tenantId);

        const agents = await db.agent.findMany({
            where: {
                tenantId: tenantId
            }
        });

        console.log(`Found ${agents.length} agents:`);
        agents.forEach(agent => {
            console.log(`- ID: ${agent.id}`);
            console.log(`  Name: ${agent.name}`);
            console.log(`  Slug: ${agent.slug}`);
            console.log(`  Type: ${agent.agentType}`);
            console.log(`  IsRouter: ${agent.isRouter}`);
            console.log(`  IsActive: ${agent.isActive}`);
            console.log('---');
        });

        if (agents.length === 0) {
            console.log('No agents found for this tenant.');
        }

    } catch (error) {
        console.error('Error querying agents:', error);
    }
}

main();
