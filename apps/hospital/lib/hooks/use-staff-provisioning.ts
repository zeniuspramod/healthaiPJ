/**
 * Staff Provisioning SWR Mutation Hooks
 * Location: apps/hospital/lib/hooks/use-staff-provisioning.ts
 * Requirements: 5.3, 5.4, 4.1, 4.2, 7.1
 *
 * Provides mutation hooks for staff provisioning operations:
 * - Provision new staff (with optional system access)
 * - Link orphaned users to StaffMember records
 * - Grant/revoke system access
 * - Update staff roles
 */

import useSWRMutation from "swr/mutation";

import type {
  ProvisionStaffRequest,
  GrantAccessRequest,
  LinkOrphanedUserRequest,
  RevokeAccessRequest,
  UpdateRolesRequest,
} from "@/services/staff-provisioning";

// ============================================================================
// RESPONSE TYPES
// ============================================================================

interface StaffMemberSummary {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
}

interface UserSummary {
  id: string;
  email: string;
}

export interface ProvisionStaffResponse {
  staffMember: StaffMemberSummary;
  user?: UserSummary;
  roles?: string[];
}

export interface LinkOrphanedUserResponse {
  staffMember: StaffMemberSummary;
  user: { id: string; email: string | null };
  roles: string[];
}

export interface GrantAccessResponse {
  staffMember: StaffMemberSummary;
  user: UserSummary;
  roles: string[];
}

export interface RevokeAccessResponse {
  staffMember: StaffMemberSummary;
  user: { id: string; deactivated: true };
}

export interface UpdateRolesResponse {
  staffMember: StaffMemberSummary;
  user: { id: string };
  previousRoles: string[];
  currentRoles: string[];
}

// ============================================================================
// API RESPONSE WRAPPER
// ============================================================================

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

// ============================================================================
// MUTATION FETCHER
// ============================================================================

async function mutationFetcher<T, A>(
  url: string,
  { arg }: { arg: { method: string; body?: A } },
): Promise<T> {
  const response = await fetch(url, {
    method: arg.method,
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: arg.body ? JSON.stringify(arg.body) : undefined,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(
      data.error?.message || "Request failed",
    ) as Error & {
      status: number;
      code: string;
    };
    error.status = response.status;
    error.code = data.error?.code ?? "UNKNOWN_ERROR";
    throw error;
  }

  const result: ApiResponse<T> = await response.json();
  return result.data as T;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const STAFF_MEMBER_BASE = "/api/v1/staff-member";
const PROVISION_URL = `${STAFF_MEMBER_BASE}/provision`;

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Provision a new staff member with optional system access.
 * POST /api/v1/staff-member/provision
 */
export function useProvisionStaff() {
  return useSWRMutation(
    PROVISION_URL,
    (url: string, { arg }: { arg: ProvisionStaffRequest }) =>
      mutationFetcher<ProvisionStaffResponse, ProvisionStaffRequest>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Link an orphaned user to a new StaffMember record.
 * POST /api/v1/staff-member/:userId/link
 */
export function useLinkOrphanedUser(userId: string) {
  return useSWRMutation(
    `${STAFF_MEMBER_BASE}/${userId}/link`,
    (url: string, { arg }: { arg: LinkOrphanedUserRequest }) =>
      mutationFetcher<LinkOrphanedUserResponse, LinkOrphanedUserRequest>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Grant system access to an existing staff member.
 * POST /api/v1/staff-member/:id/grant-access
 */
export function useGrantAccess(staffId: string) {
  return useSWRMutation(
    `${STAFF_MEMBER_BASE}/${staffId}/grant-access`,
    (url: string, { arg }: { arg: GrantAccessRequest }) =>
      mutationFetcher<GrantAccessResponse, GrantAccessRequest>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Revoke system access from a staff member.
 * POST /api/v1/staff-member/:id/revoke-access
 */
export function useRevokeAccess(staffId: string) {
  return useSWRMutation(
    `${STAFF_MEMBER_BASE}/${staffId}/revoke-access`,
    (url: string, { arg }: { arg: RevokeAccessRequest }) =>
      mutationFetcher<RevokeAccessResponse, RevokeAccessRequest>(url, {
        arg: { method: "POST", body: arg },
      }),
  );
}

/**
 * Update roles for a staff member with system access.
 * PUT /api/v1/staff-member/:id/roles
 */
export function useUpdateStaffRoles(staffId: string) {
  return useSWRMutation(
    `${STAFF_MEMBER_BASE}/${staffId}/roles`,
    (url: string, { arg }: { arg: UpdateRolesRequest }) =>
      mutationFetcher<UpdateRolesResponse, UpdateRolesRequest>(url, {
        arg: { method: "PUT", body: arg },
      }),
  );
}
