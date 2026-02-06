/**
 * Grant Access Modal
 * Location: apps/hospital/components/staff-member/grant-access-modal.tsx
 * Requirements: 4.1, 4.5, 6.3
 *
 * Modal for granting system access to a StaffMember without a linked User.
 * Collects email, role selection, and welcome email preference.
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
  Input,
  Label,
  Checkbox,
} from "@healthai/ui";
import { Loader2, AlertCircle, ShieldCheck } from "lucide-react";
import { useGrantAccess } from "@/lib/hooks/use-staff-provisioning";
import { useRoleList } from "@/lib/hooks/use-role";
import type { StaffMemberResponse } from "@/services/staff-member/staff-member.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

const MIN_ROLES_REQUIRED = 1;
const NO_ROLES_MESSAGE = "No roles available. Create roles in Settings first.";
const ROLE_VALIDATION_MESSAGE = "At least one role is required";
const EMAIL_VALIDATION_MESSAGE = "Valid email is required";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// =============================================================================
// TYPES
// =============================================================================

interface GrantAccessModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffMember: StaffMemberResponse | null;
  onSuccess?: () => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

export function GrantAccessModal({
  open,
  onOpenChange,
  staffMember,
  onSuccess,
}: GrantAccessModalProps) {
  const [email, setEmail] = useState("");
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const {
    trigger,
    isMutating,
    error: submitError,
  } = useGrantAccess(staffMember?.id ?? "");
  const { data: rolesData } = useRoleList({ isActive: true, pageSize: 100 });
  const availableRoles = rolesData?.data ?? [];

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setEmail(staffMember?.email ?? "");
      setSelectedRoleIds([]);
      setSendWelcomeEmail(true);
      setValidationError(null);
    }
  }, [open, staffMember?.email]);

  const handleRoleToggle = (roleId: string, checked: boolean) => {
    setSelectedRoleIds((prev) =>
      checked ? [...prev, roleId] : prev.filter((id) => id !== roleId),
    );
    setValidationError(null);
  };

  const handleSubmit = async () => {
    if (!EMAIL_REGEX.test(email)) {
      setValidationError(EMAIL_VALIDATION_MESSAGE);
      return;
    }
    if (selectedRoleIds.length < MIN_ROLES_REQUIRED) {
      setValidationError(ROLE_VALIDATION_MESSAGE);
      return;
    }

    await trigger({ email, roleIds: selectedRoleIds, sendWelcomeEmail });
    onSuccess?.();
    onOpenChange(false);
  };

  const handleClose = () => {
    if (isMutating) return;
    onOpenChange(false);
  };

  const errorMessage =
    validationError ?? (submitError as Error | undefined)?.message ?? null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Grant System Access
          </DialogTitle>
        </DialogHeader>

        {staffMember && (
          <p className="text-sm text-muted-foreground">
            Granting portal access to {staffMember.fullName} (
            {staffMember.employeeId})
          </p>
        )}

        {errorMessage && (
          <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
            <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
            <p className="text-sm text-destructive">{errorMessage}</p>
          </div>
        )}

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="grant-email">
              Email <span className="text-destructive">*</span>
            </Label>
            <Input
              id="grant-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setValidationError(null);
              }}
              placeholder="staff@hospital.com"
              disabled={isMutating}
            />
            <p className="text-xs text-muted-foreground">
              Login credentials will be sent to this email
            </p>
          </div>

          <div className="space-y-2">
            <Label>
              Roles <span className="text-destructive">*</span>
            </Label>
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
            {availableRoles.length === 0 && (
              <p className="text-sm text-muted-foreground">
                {NO_ROLES_MESSAGE}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="grant-welcome-email"
              checked={sendWelcomeEmail}
              onCheckedChange={(checked) =>
                setSendWelcomeEmail(checked === true)
              }
              disabled={isMutating}
            />
            <Label htmlFor="grant-welcome-email" className="text-sm">
              Send welcome email with login instructions
            </Label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isMutating}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isMutating}>
            {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Grant Access
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
