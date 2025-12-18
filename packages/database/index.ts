export * from './client-factory';
export { PrismaClient as ManagementClient } from './src/generated/management-client';
export { PrismaClient as ApplicationClient } from './src/generated/application-client';
// Re-export full namespaces if needed for types
export * as ManagementTypes from './src/generated/management-client';
export * as ApplicationTypes from './src/generated/application-client';
