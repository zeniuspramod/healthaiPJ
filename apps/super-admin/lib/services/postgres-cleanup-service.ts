import { Client } from 'pg'

export interface PostgresCleanupResult {
    success: boolean
    message: string
    resourcesAffected: {
        databaseDropped: boolean
        userDropped: boolean
        databaseName: string
        username: string
    }
}

export interface AdminConfig {
    host: string
    port: number
    username: string
    password: string
    ssl?: boolean
}

export class PostgresCleanupService {
    static async cleanupPostgreSQLResources(tenantId: string, adminConfig: AdminConfig): Promise<PostgresCleanupResult> {
        const tenantDatabaseName = `tenant_${tenantId.toLowerCase().replace(/-/g, '_')}`;
        const tenantUsername = `user_${tenantId.substring(0, 8)}`;

        let adminClient: Client | null = null;
        let databaseDropped = false;
        let userDropped = false;

        try {
            // Connect as admin user
            adminClient = new Client({
                host: adminConfig.host,
                port: adminConfig.port,
                user: adminConfig.username,
                password: adminConfig.password,
                database: 'postgres', // Connect to default database
                ssl: adminConfig.ssl ?? true,
            });

            await adminClient.connect();

            // Check if database exists
            const dbCheckResult = await adminClient.query(
                `SELECT 1 FROM pg_database WHERE datname = $1`,
                [tenantDatabaseName]
            );

            const databaseExists = dbCheckResult.rows.length > 0;

            // Check if user exists
            const userCheckResult = await adminClient.query(
                `SELECT 1 FROM pg_roles WHERE rolname = $1`,
                [tenantUsername]
            );

            const userExists = userCheckResult.rows.length > 0;

            // Drop database if it exists
            if (databaseExists) {
                // Terminate connections to the database first
                await adminClient.query(`
          SELECT pg_terminate_backend(pid)
          FROM pg_stat_activity
          WHERE datname = $1 AND pid <> pg_backend_pid()
        `, [tenantDatabaseName]);

                // Drop the database
                await adminClient.query(`DROP DATABASE "${tenantDatabaseName}"`);
                databaseDropped = true;
            }

            // Drop user if it exists
            if (userExists) {
                await adminClient.query(`DROP USER "${tenantUsername}"`);
                userDropped = true;
            }

            await adminClient.end();

            return {
                success: true,
                message: 'PostgreSQL cleanup completed successfully',
                resourcesAffected: {
                    databaseDropped,
                    userDropped,
                    databaseName: tenantDatabaseName,
                    username: tenantUsername
                }
            };

        } catch (error) {
            console.error('❌ Error during PostgreSQL cleanup:', error);

            if (adminClient) {
                try {
                    await adminClient.end();
                } catch (endError) {
                    console.error('Failed to close admin connection:', endError);
                }
            }

            return {
                success: false,
                message: `Cleanup failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
                resourcesAffected: {
                    databaseDropped,
                    userDropped,
                    databaseName: tenantDatabaseName,
                    username: tenantUsername
                }
            };
        }
    }
}
