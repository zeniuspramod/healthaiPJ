/**
 * Hospital Portal - Hooks Barrel Export
 * Location: apps/hospital/lib/hooks/index.ts
 *
 * Re-exports all custom hooks for convenient importing
 */

// Permission hooks (RBAC)
export {
  usePermissions,
  useHasPermission,
  useCanAccessModule,
  type ModuleAccess,
} from "./use-permissions";

// Domain hooks
export * from "./use-attendance";
export * from "./use-consent-template";
export * from "./use-debounce";
export * from "./use-department";
export * from "./use-hospital-config";
export * from "./use-leave";
export * from "./use-rate-list";
export * from "./use-role";
export * from "./use-service-category";
export * from "./use-shift";
export * from "./use-staff-member";
export * from "./use-staff-provisioning";
export * from "./use-staff-shift-assignment";
