/**
 * Leave Approval Component
 * Location: apps/hospital/components/leave/leave-approval.tsx
 * Requirements: 6.4 - Implement approval workflow (pending, approved, rejected)
 */

'use client'

import { useState } from 'react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
  Button,
  Badge,
  Textarea,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@healthai/ui'
import {
  Loader2,
  AlertCircle,
  CheckCircle,
  XCircle,
  Calendar,
  User,
  FileText,
  Phone,
} from 'lucide-react'
import { useLeave, useApproveLeave } from '@/lib/hooks/use-leave'
import {
  LEAVE_TYPE_LABELS,
  LEAVE_STATUS_LABELS,
  formatLeaveDate,
  type LeaveResponse,
} from '@/services/leave'

// ============================================================================
// TYPES
// ============================================================================

interface LeaveApprovalProps {
  leaveId: string
  onSuccess?: () => void
}

// ============================================================================
// COMPONENT
// ============================================================================

export function LeaveApproval({ leaveId, onSuccess }: LeaveApprovalProps) {
  const { data: leave, error, isLoading, mutate } = useLeave(leaveId)
  const { trigger: approveLeave, isMutating } = useApproveLeave(leaveId)

  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)

  const handleApprove = async () => {
    setActionError(null)
    try {
      await approveLeave({ method: 'POST', body: { status: 'approved' } })
      mutate()
      onSuccess?.()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to approve')
    }
  }

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      setActionError('Rejection reason is required')
      return
    }

    setActionError(null)
    try {
      await approveLeave({
        method: 'POST',
        body: { status: 'rejected', rejectionReason },
      })
      setShowRejectDialog(false)
      mutate()
      onSuccess?.()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to reject')
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  if (error || !leave) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8">
          <AlertCircle className="h-8 w-8 text-destructive mb-2" />
          <p className="text-sm text-muted-foreground">Failed to load leave request</p>
        </CardContent>
      </Card>
    )
  }

  const isPending = leave.status === 'pending'

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-muted-foreground" />
              <CardTitle>Leave Request Details</CardTitle>
            </div>
            <Badge
              variant={
                leave.status === 'approved'
                  ? 'default'
                  : leave.status === 'rejected'
                  ? 'destructive'
                  : leave.status === 'pending'
                  ? 'secondary'
                  : 'outline'
              }
            >
              {LEAVE_STATUS_LABELS[leave.status]}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Error Alert */}
          {actionError && (
            <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
              <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
              <p className="text-sm text-destructive">{actionError}</p>
            </div>
          )}

          {/* Staff Info */}
          <div className="flex items-start gap-3">
            <User className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <h4 className="font-medium">
                {leave.staffMember?.firstName} {leave.staffMember?.lastName}
              </h4>
              <p className="text-sm text-muted-foreground">
                {leave.staffMember?.employeeId} • {leave.staffMember?.designation}
              </p>
            </div>
          </div>

          {/* Leave Details */}
          <div className="grid grid-cols-2 gap-4">
            <DetailItem label="Leave Type" value={LEAVE_TYPE_LABELS[leave.leaveType]} />
            <DetailItem label="Total Days" value={`${leave.totalDays} days`} />
            <DetailItem label="From Date" value={formatLeaveDate(leave.fromDate)} />
            <DetailItem label="To Date" value={formatLeaveDate(leave.toDate)} />
            <DetailItem
              label="Applied On"
              value={formatLeaveDate(leave.appliedAt)}
            />
            {leave.contactNumber && (
              <DetailItem
                label="Contact During Leave"
                value={leave.contactNumber}
                icon={<Phone className="h-4 w-4" />}
              />
            )}
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Reason</span>
            </div>
            <p className="text-sm text-muted-foreground bg-muted p-3 rounded-md">
              {leave.reason}
            </p>
          </div>

          {/* Medical Certificate */}
          {leave.medicalCertificateUrl && (
            <div className="space-y-2">
              <span className="text-sm font-medium">Medical Certificate</span>
              <a
                href={leave.medicalCertificateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline"
              >
                View Certificate
              </a>
            </div>
          )}

          {/* Handover Info */}
          {leave.handoverTo && (
            <div className="p-4 border rounded-md space-y-2">
              <h4 className="font-medium">Handover Details</h4>
              <p className="text-sm text-muted-foreground">
                Handover to: {leave.handoverPerson?.firstName} {leave.handoverPerson?.lastName}
              </p>
              {leave.handoverNotes && (
                <p className="text-sm text-muted-foreground">{leave.handoverNotes}</p>
              )}
            </div>
          )}

          {/* Rejection Reason (if rejected) */}
          {leave.status === 'rejected' && leave.rejectionReason && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-md">
              <h4 className="font-medium text-destructive mb-1">Rejection Reason</h4>
              <p className="text-sm">{leave.rejectionReason}</p>
            </div>
          )}

          {/* Cancellation Reason (if cancelled) */}
          {leave.status === 'cancelled' && leave.cancellationReason && (
            <div className="p-4 bg-muted border rounded-md">
              <h4 className="font-medium mb-1">Cancellation Reason</h4>
              <p className="text-sm text-muted-foreground">{leave.cancellationReason}</p>
            </div>
          )}
        </CardContent>

        {/* Action Buttons (only for pending) */}
        {isPending && (
          <CardFooter className="flex justify-end gap-2">
            <Button
              variant="destructive"
              onClick={() => setShowRejectDialog(true)}
              disabled={isMutating}
            >
              <XCircle className="h-4 w-4 mr-2" />
              Reject
            </Button>
            <Button onClick={handleApprove} disabled={isMutating}>
              {isMutating ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4 mr-2" />
              )}
              Approve
            </Button>
          </CardFooter>
        )}
      </Card>

      {/* Rejection Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Leave Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              Please provide a reason for rejecting this leave request.
            </p>
            <Textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter rejection reason..."
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowRejectDialog(false)}
              disabled={isMutating}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={isMutating || !rejectionReason.trim()}
            >
              {isMutating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Reject Leave
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

function DetailItem({
  label,
  value,
  icon,
}: {
  label: string
  value: string
  icon?: React.ReactNode
}) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="flex items-center gap-1">
        {icon}
        <p className="font-medium">{value}</p>
      </div>
    </div>
  )
}
