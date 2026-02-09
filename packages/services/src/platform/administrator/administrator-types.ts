/**
 * Administrator Types
 *
 * Type definitions for administrator provisioning services
 */

import {
  ApplicationTypes,
  DiagnosticTypes,
  DentalTypes,
  HospitalTypes,
} from "@healthai/database";

/**
 * Administrator type - union of all user types across different database schemas
 */
export type Administrator =
  | ApplicationTypes.User
  | DiagnosticTypes.User
  | DentalTypes.User
  | HospitalTypes.User;

// Service input types
export interface CreateAdminData {
  firstName: string;
  lastName: string;
  email: string;
  role?: string;
  phone?: string;
  password?: string;
}

export interface CreateAdministratorDto {
  firstName: string;
  lastName: string;
  email: string;
  role?: string;
  phone?: string;
  passwordMethod: "generate" | "manual";
  password?: string;
}

export interface UpdateUserData {
  firstName?: string;
  lastName?: string;
  phone?: string;
  isActive?: boolean;
  role?: string;
}

export interface UserFilters {
  role?: string;
  isActive?: boolean;
}

export interface AdministratorFilters {
  role?: string;
  status?: "active" | "inactive";
}

// Extended types
/**
 * Administrator details with additional metadata
 * Combines base Administrator type with login and timestamp information
 */
export type AdministratorDetails = Administrator & {
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export interface AdministratorResult {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  temporaryPassword: string;
  passwordExpiresAt: Date;
}

// Database routing types
export interface DatabaseTarget {
  type: "shared" | "isolated";
  organizationType: string;
  isDental: boolean;
}

// Validation types
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// Logging types
export interface LogContext {
  tenantId?: string;
  userId?: string;
  email?: string;
  operation?: string;
  errorMessage?: string;
  errorStack?: string;
  duration?: number;
  [key: string]: any;
}

export interface Timer {
  start(): void;
  stop(): number;
  duration(): number;
}
