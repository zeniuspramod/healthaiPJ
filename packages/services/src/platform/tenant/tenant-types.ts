/**
 * Tenant Service Type Definitions
 *
 * All types used across tenant services
 */

import { ManagementTypes } from "@healthai/database";

// ============================================================================
// BASE TYPES FROM PRISMA
// ============================================================================

export type Tenant = ManagementTypes.Tenant;
export type CreateTenantInput = ManagementTypes.Prisma.TenantCreateInput;
export type UpdateTenantInput = ManagementTypes.Prisma.TenantUpdateInput;

// ============================================================================
// EXTENDED TYPES
// ============================================================================

export interface TenantWithDetails extends Tenant {
  _count?: {
    childTenants?: number;
    users?: number;
    patients?: number;
  };
  specialties?: Array<{
    specialty: {
      id: string;
      name: string;
    };
  }>;
}

// ============================================================================
// SERVICE INPUT TYPES
// ============================================================================

export interface CreateTenantData extends CreateTenantInput {
  specialtyIds?: string[];
  subscriptionPlanId?: string;
  integrationTemplateIds?: string[];
}

export interface AdminData {
  email: string;
  firstName: string;
  lastName: string;
}

export interface TenantProperties {
  status: "trial" | "active" | "suspended" | "deactivated";
  maxUsers: number;
  storageQuotaMB: number;
}

export interface TenantFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  type?: string;
}

// ============================================================================
// CONFIG TYPES
// ============================================================================

export interface BaseConfigData {
  tenantId: string;
  tenantName: string;
  deploymentModel: string;
  superAdminApiUrl: string;
  superAdminApiKey: string;
  timezone: string;
  workingHoursStart: string;
  workingHoursEnd: string;
  phone: string | null;
  email: string | null;
}

export interface DiagnosticConfigData extends BaseConfigData {
  legalName: string;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
}

export interface ApplicationConfigData extends BaseConfigData {
  appointmentDuration: number;
}

export interface DentalConfigData extends BaseConfigData {
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  region: string;
  currency: string;
  language: string;
  appointmentDuration: number;
}

export interface HospitalConfigData extends BaseConfigData {
  appointmentDuration: number;
  // India-specific defaults
  currency: string;
  dateFormat: string;
  systemOfMeasurement: string;
  primaryLanguage: string;
  // Address fields (optional)
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  // Hospital-specific settings
  hospitalType: string | null;
  bedCapacity: number | null;
  hasEmergency: boolean;
  hasICU: boolean;
  hasNICU: boolean;
  hasPICU: boolean;
  hasOperationTheater: boolean;
  hasLaboratory: boolean;
  hasPharmacy: boolean;
  hasRadiology: boolean;
}

export type ConfigData =
  | DiagnosticConfigData
  | ApplicationConfigData
  | DentalConfigData
  | HospitalConfigData;

// ============================================================================
// PROVISIONING TYPES
// ============================================================================

export interface ProvisioningResult {
  success: boolean;
  error?: string;
  config?: TenantDatabaseConfig;
}

export interface TenantDatabaseConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

export type SchemaType = "diagnostic" | "application" | "dental" | "hospital";

// ============================================================================
// VALIDATION TYPES
// ============================================================================

export interface TenantValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

export interface ValidationError {
  field: string;
  message: string;
}

// ============================================================================
// LOGGING TYPES
// ============================================================================

export interface LogContext {
  tenantId?: string;
  tenantName?: string;
  tenantType?: string;
  deploymentModel?: string;
  step?: string;
  errorMessage?: string;
  errorStack?: string;
  duration?: number;
  timestamp?: string;
  [key: string]: any;
}

export interface Timer {
  start(): void;
  stop(): number;
  duration(): number;
}

// ============================================================================
// ERROR TYPES
// ============================================================================

export class TenantCreationError extends Error {
  constructor(
    message: string,
    public context: LogContext,
  ) {
    super(message);
    this.name = "TenantCreationError";
  }
}

export class TenantProvisioningError extends Error {
  constructor(
    message: string,
    public context: LogContext,
  ) {
    super(message);
    this.name = "TenantProvisioningError";
  }
}

export class TenantConfigError extends Error {
  constructor(
    message: string,
    public context: LogContext,
  ) {
    super(message);
    this.name = "TenantConfigError";
  }
}

export class TenantNotFoundError extends Error {
  constructor(tenantId: string) {
    super(`Tenant not found: ${tenantId}`);
    this.name = "TenantNotFoundError";
  }
}

export class InvalidStatusTransitionError extends Error {
  constructor(from: string, to: string) {
    super(`Invalid status transition from ${from} to ${to}`);
    this.name = "InvalidStatusTransitionError";
  }
}
