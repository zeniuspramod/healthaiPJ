// Export client factories
export * from "./src/factories/client-factory";
export * from "./src/factories/dental-client";
export * from "./src/factories/hospital-client";

// Export Prisma client types
export { PrismaClient as ManagementClient } from "./src/generated/management-client";
export { PrismaClient as ApplicationClient } from "./src/generated/application-client";
export { PrismaClient as DiagnosticClient } from "./src/generated/diagnostic-client";
export { PrismaClient as DentalClient } from "./src/generated/dental-client";
export { PrismaClient as HospitalClient } from "./src/generated/hospital-client";

// Export shared database instances
export {
  managementDb,
  sharedApplicationDb,
  sharedDiagnosticDb,
  getTenantContext,
  getDiagnosticTenantContext,
  disconnectAll,
  registerDisconnectHandlers,
} from "./src/factories/client-factory";

export {
  sharedDentalDb,
  getDentalTenantContext,
  disconnectDentalClients,
  registerDentalDisconnectHandlers,
} from "./src/factories/dental-client";

export {
  sharedHospitalDb,
  getHospitalTenantContext,
  disconnectHospitalClients,
  registerHospitalDisconnectHandlers,
  type HospitalTenantContext,
} from "./src/factories/hospital-client";

// Alias for backward compatibility
export { sharedDiagnosticDb as diagnosticDb } from "./src/factories/client-factory";

// Re-export full namespaces if needed for types
export * as ManagementTypes from "./src/generated/management-client";
export * as ApplicationTypes from "./src/generated/application-client";
export * as DiagnosticTypes from "./src/generated/diagnostic-client";
export * as DentalTypes from "./src/generated/dental-client";
export * as HospitalTypes from "./src/generated/hospital-client";
