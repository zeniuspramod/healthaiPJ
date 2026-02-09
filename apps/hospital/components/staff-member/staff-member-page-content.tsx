/**
 * Staff Member Page Content (Client Wrapper)
 * Location: apps/hospital/components/staff-member/staff-member-page-content.tsx
 * Requirements: 6.3, 6.4
 *
 * Client component that wires the staff list quick actions to
 * the grant access, revoke access, and role management modals.
 * Manages modal state and SWR cache invalidation on success.
 */

"use client";

import { useState, useCallback } from "react";
import { useSWRConfig } from "swr";
import type { StaffMemberResponse } from "@/services/staff-member/staff-member.contract";
import { StaffMemberList } from "./staff-member-list";
import { GrantAccessModal } from "./grant-access-modal";
import { RevokeAccessDialog } from "./revoke-access-dialog";
import { RoleManagementModal } from "./role-management-modal";

// =============================================================================
// CONSTANTS
// =============================================================================

const STAFF_MEMBER_CACHE_KEY = "/api/v1/staff-member";

// =============================================================================
// TYPES
// =============================================================================

interface ModalState {
  grantAccess: boolean;
  revokeAccess: boolean;
  manageRoles: boolean;
}

const INITIAL_MODAL_STATE: ModalState = {
  grantAccess: false,
  revokeAccess: false,
  manageRoles: false,
};

// =============================================================================
// COMPONENT
// =============================================================================

export function StaffMemberPageContent() {
  const { mutate } = useSWRConfig();
  const [modalState, setModalState] = useState<ModalState>(INITIAL_MODAL_STATE);
  const [selectedStaff, setSelectedStaff] =
    useState<StaffMemberResponse | null>(null);

  const openModal = useCallback(
    (modal: keyof ModalState, staff: StaffMemberResponse) => {
      setSelectedStaff(staff);
      setModalState((prev) => ({ ...prev, [modal]: true }));
    },
    [],
  );

  const closeModal = useCallback((modal: keyof ModalState) => {
    setModalState((prev) => ({ ...prev, [modal]: false }));
  }, []);

  const handleSuccess = useCallback(() => {
    // Invalidate all staff member list queries to refresh data
    mutate(
      (key: unknown) =>
        typeof key === "string" && key.startsWith(STAFF_MEMBER_CACHE_KEY),
    );
  }, [mutate]);

  return (
    <>
      <StaffMemberList
        onGrantAccess={(staff) => openModal("grantAccess", staff)}
        onRevokeAccess={(staff) => openModal("revokeAccess", staff)}
        onManageRoles={(staff) => openModal("manageRoles", staff)}
      />

      <GrantAccessModal
        open={modalState.grantAccess}
        onOpenChange={(open) => {
          if (!open) closeModal("grantAccess");
        }}
        staffMember={selectedStaff}
        onSuccess={handleSuccess}
      />

      <RevokeAccessDialog
        open={modalState.revokeAccess}
        onOpenChange={(open) => {
          if (!open) closeModal("revokeAccess");
        }}
        staffMember={selectedStaff}
        onSuccess={handleSuccess}
      />

      <RoleManagementModal
        open={modalState.manageRoles}
        onOpenChange={(open) => {
          if (!open) closeModal("manageRoles");
        }}
        staffMember={selectedStaff}
        onSuccess={handleSuccess}
      />
    </>
  );
}
