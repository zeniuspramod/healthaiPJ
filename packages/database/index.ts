export * from './client-factory';
export { PrismaClient as ManagementClient } from './src/generated/management-client';
export { PrismaClient as ApplicationClient } from './src/generated/application-client';
export { PrismaClient as DiagnosticClient } from './prisma/src/generated/diagnostic-client';

// Export shared database instances
export { managementDb, sharedApplicationDb, sharedDiagnosticDb } from './client-factory';

// Alias for backward compatibility
export { sharedDiagnosticDb as diagnosticDb } from './client-factory';

// Re-export full namespaces if needed for types
export * as ManagementTypes from './src/generated/management-client';
export * as ApplicationTypes from './src/generated/application-client';
export * as DiagnosticTypes from './prisma/src/generated/diagnostic-client';
