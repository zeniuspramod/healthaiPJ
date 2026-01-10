
import { sharedDiagnosticDb, managementDb } from '@healthai/database'

const TENANT_ID = 'cmk3nicog00025yk8l6rwpvxr';

async function main() {
    console.log(`Checking Integrations for Tenant: ${TENANT_ID}`);

    try {
        // 1. Check Integration Template (Management DB)
        console.log('\n--- Deepgram Template (Management DB) ---');
        const template = await managementDb.integrationTemplate.findFirst({
            where: { provider: 'deepgram' }
        });
        console.log('Template ID:', template?.id);

        // 2. Check Tenant Integration Record (Diagnostic DB)
        // Note: Integration table is in Diagnostic Schema (verified line 1827)
        // Accessed via sharedDiagnosticDb
        console.log('\n--- Tenant Integration (Diagnostic DB) ---');
        const integration = await sharedDiagnosticDb.integration.findFirst({
            where: {
                tenantId: TENANT_ID,
                provider: 'deepgram' // Try basic query first
            }
        });
        console.log(integration);

        if (!integration && template) {
            console.log('\n--- Checking by Assignment ---');
            // Get Assignment first
            const assignment = await managementDb.integrationAssignment.findFirst({
                where: {
                    tenantId: TENANT_ID,
                    templateId: template.id
                }
            });
            console.log('Assignment:', assignment);

            if (assignment) {
                const intByAssignment = await sharedDiagnosticDb.integration.findFirst({
                    where: { assignmentId: assignment.id }
                });
                console.log('Integration by Assignment:', intByAssignment);
            }
        }

    } catch (error) {
        console.error('Script Error:', error);
    }
}

main()
    .catch(console.error)
    .finally(async () => {
        await sharedDiagnosticDb.$disconnect();
        await managementDb.$disconnect();
    });
