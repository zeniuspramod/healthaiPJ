/**
 * Revoke Access Dialog
 * Location: apps/hospital/components/staff-member/revoke-access-dialog.tsx
 * Requirements: 4.2, 6.4
 *
 * Confirmation dialog for revoking system access from a StaffMember.
 * Includes optional reason field for audit trail.
 */

"use client";

import { useState, useEffect } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
  Label,
  Input,
} from "@healthai/ui";
import { Loader2, AlertCircle, ShieldOff } from "lucide-react";
import { useRevokeAccess } from "@/lib/hooks/use-staff-provisioning";
import type { StaffMemberResponse } from "@/services/staff-member/staff-member.contract";

// =============================================================================
// TYPES
// =============================================================================

interface RevokeAccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffMember: StaffMemberResponse | null;
  onSuccess?: () => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

export function RevokeAccessDialog({
  open,
  onOpenChange,
  staffMember,
  onSuccess,
}: RevokeAccessDialogProps) {
  const [reason, setReason] = useState("");

  const {
    trigger,
    isMutating,
    error: submitError,
  } = useRevokeAccess(staffMember?.id ?? "");

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  const handleRevoke = async () => {
    await trigger({ reason: reason.trim() || undefined });
    onSuccess?.();
    onOpenChange(false);
  };

  const errorMessage = (submitError as Error | undefined)?.message ?? null;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <ShieldOff className="h-5 w-5 text-destructive" />
            Revoke System Access
          </AlertDialogTitle>
          <AlertDialogDescription>
            This will deactivate the user account for{" "}
            <span className="font-medium text-foreground">
              {staffMember?.fullName}
            </span>{" "}
            ({staffMember?.employeeId}). They will no longer be able to log into
            the portal. The staff member record will be preserved.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {errorMessage && (
          <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
            <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
            <p className="text-sm text-destructive">{errorMessage}</p>
          </div>
        )}

        <div className="space-y-2 py-2">
          <Label htmlFor="revoke-reason">Reason (optional)</Label>
          <Input
            id="revoke-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Employee resigned, role change..."
            maxLength={500}
            disabled={isMutating}
          />
          <p className="text-xs text-muted-foreground">
            This will be recorded in the audit log
          </p>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isMutating}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleRevoke}
            disabled={isMutating}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Revoke Access
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
