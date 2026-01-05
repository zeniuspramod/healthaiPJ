
import { DatabaseIsolationService } from '../packages/services/src/infrastructure/database-isolation-service';
import { Client } from 'pg';

async function verifyTables() {
    const tenantId = process.argv[2] || 'cmjyb2zha0010111xf3d5t6ew';
    console.log(`Verifying tables for tenant ${tenantId}...`);

    try {
        const connection = await DatabaseIsolationService.getTenantDatabaseConnection(tenantId);

        if (connection.type !== 'dedicated') {
            console.log('Tenant is NOT using a dedicated database.');
            process.exit(0);
        }

        console.log(`Connecting to isolated database: ${connection.connectionString.replace(/:[^:]*@/, ':****@')}...`);

        const client = new Client({
            connectionString: connection.connectionString,
            ssl: false
        });

        await client.connect();

        const res = await client.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_type = 'BASE TABLE'
            ORDER BY table_name;
        `);

        console.log(`Found ${res.rowCount} tables:`);
        res.rows.forEach(row => console.log(` - ${row.table_name}`));

        await client.end();

    } catch (error) {
        console.error('Verification failed:', error);
    }
}

verifyTables();
