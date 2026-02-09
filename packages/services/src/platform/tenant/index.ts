/**
 * Tenant Services - Public API
 *
 * Export orchestrator as main entry point
 * Individual services are also exported for advanced use cases
 */

// Main orchestrator (primary entry point)
export { TenantOrchestratorService } from "./tenant-orchestrator.service";

// Individual services (for advanced use cases)
export { TenantCreationService } from "./tenant-creation.service";
export { TenantProvisioningService } from "./tenant-provisioning.service";
export { TenantConfigService } from "./tenant-config.service";
export { TenantSubscriptionService } from "./tenant-subscription.service";
export { TenantQueryService } from "./tenant-query.service";
export { TenantModificationService } from "./tenant-modification.service";

// Utilities
export { TenantOperationLogger } from "./tenant-logger";
export * from "./tenant-utils";

// Tenant Routing (schema selection by tenant type)
export {
  isHospital,
  isDiagnosticCenter,
  isDentalClinic,
  getSchemaType,
  getSchemaTypeFromTenant,
} from "./tenant-routing";

// Types
export * from "./tenant-types";
