
/**
 * Script to Force Repair Tenant Provisioning
 * Usage: npx ts-node scripts/force-repair-tenant.ts <tenantId>
 */
import { DatabaseIsolationService } from '../packages/services/src/infrastructure/database-isolation-service';

async function forceRepair() {
    const tenantId = process.argv[2] || 'cmjyb2zha0010111xf3d5t6ew'; // Default to the stuck tenant
    if (!tenantId) {
        console.error('No tenant ID provided.');
        process.exit(1);
    }

    console.log(`Force repairing provisioning for tenant ${tenantId}...`);
    try {
        await DatabaseIsolationService.repairProvisioning(tenantId);
        console.log('---------------------------------------------------');
        console.log('REPAIR SUCCESSFUL');
        console.log('---------------------------------------------------');
    } catch (error) {
        console.error('Repair failed:', error);
        process.exit(1);
    }
}

forceRepair();
