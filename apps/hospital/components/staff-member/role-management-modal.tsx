/**
 * Role Management Modal
 * Location: apps/hospital/components/staff-member/role-management-modal.tsx
 * Requirements: 7.1, 7.2, 6.4
 *
 * Modal for managing roles assigned to a StaffMember with system access.
 * Shows current roles with remove buttons and an add role section.
 */

"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Button,
  Label,
  Badge,
  Checkbox,
} from "@healthai/ui";
import { Loader2, AlertCircle, UserCog, X } from "lucide-react";
import { useUpdateStaffRoles } from "@/lib/hooks/use-staff-provisioning";
import { useRoleList } from "@/lib/hooks/use-role";
import type { StaffMemberResponse } from "@/services/staff-member/staff-member.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

const MIN_ROLES_REQUIRED = 1;
const VALIDATION_MESSAGE = "At least one role is required";

// =============================================================================
// TYPES
// =============================================================================

interface RoleManagementModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffMember: StaffMemberResponse | null;
  onSuccess?: () => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

export function RoleManagementModal({
  open,
  onOpenChange,
  staffMember,
  onSuccess,
}: RoleManagementModalProps) {
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  const {
    trigger,
    isMutating,
    error: submitError,
  } = useUpdateStaffRoles(staffMember?.id ?? "");
  const { data: rolesData } = useRoleList({ isActive: true, pageSize: 100 });
  const availableRoles = rolesData?.data ?? [];

  // Initialize with current roles when modal opens
  useEffect(() => {
    if (open && staffMember) {
      setSelectedRoleIds(staffMember.roles.map((r) => r.id));
      setValidationError(null);
    }
  }, [open, staffMember]);

  const handleRoleToggle = (roleId: string, checked: boolean) => {
    setSelectedRoleIds((prev) => {
      const updated = checked
        ? [...prev, roleId]
        : prev.filter((id) => id !== roleId);
      setValidationError(
        updated.length < MIN_ROLES_REQUIRED ? VALIDATION_MESSAGE : null,
      );
      return updated;
    });
  };

  const handleRemoveRole = (roleId: string) => {
    handleRoleToggle(roleId, false);
  };

  const handleSubmit = async () => {
    if (selectedRoleIds.length < MIN_ROLES_REQUIRED) {
      setValidationError(VALIDATION_MESSAGE);
      return;
    }

    await trigger({ roleIds: selectedRoleIds });
    onSuccess?.();
    onOpenChange(false);
  };

  const handleClose = () => {
    if (isMutating) return;
    onOpenChange(false);
  };

  const currentRoles = availableRoles.filter((r) =>
    selectedRoleIds.includes(r.id),
  );
  const errorMessage =
    validationError ?? (submitError as Error | undefined)?.message ?? null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5 text-primary" />
            Manage Roles
          </DialogTitle>
        </DialogHeader>

        {staffMember && (
          <p className="text-sm text-muted-foreground">
            Managing roles for {staffMember.fullName} ({staffMember.employeeId})
          </p>
        )}

        {errorMessage && (
          <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
            <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
            <p className="text-sm text-destructive">{errorMessage}</p>
          </div>
        )}

        <div className="space-y-4 py-2">
          {/* Current roles */}
          {currentRoles.length > 0 && (
            <div className="space-y-2">
              <Label>Current Roles</Label>
              <div className="flex flex-wrap gap-2">
                {currentRoles.map((role) => (
                  <Badge
                    key={role.id}
                    variant="secondary"
                    className="flex items-center gap-1 pr-1"
                  >
                    {role.displayName ?? role.name}
                    <button
                      type="button"
                      onClick={() => handleRemoveRole(role.id)}
                      disabled={isMutating}
                      className="ml-1 rounded-full p-0.5 hover:bg-muted"
                      aria-label={`Remove ${role.displayName ?? role.name} role`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* All roles checklist */}
          <div className="space-y-2">
            <Label>Available Roles</Label>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
              {availableRoles.map((role) => (
                <label
                  key={role.id}
                  className="flex items-center gap-2 p-2 border rounded-md cursor-pointer hover:bg-muted/50"
                >
                  <Checkbox
                    checked={selectedRoleIds.includes(role.id)}
                    onCheckedChange={(checked) =>
                      handleRoleToggle(role.id, checked === true)
                    }
                    disabled={isMutating}
                  />
                  <span className="text-sm">
                    {role.displayName ?? role.name}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isMutating}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isMutating}>
            {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Update Roles
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
