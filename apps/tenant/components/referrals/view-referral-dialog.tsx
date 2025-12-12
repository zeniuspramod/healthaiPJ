"use client"

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatDate, formatDateTime } from "@/lib/utils/date-utils"
import { ReferralStatus } from "@/lib/types"
import { Calendar, Clock, User, FileText, AlertCircle, CheckCircle2, XCircle } from "lucide-react"

interface ViewReferralDialogProps {
    referral: any | null
    open: boolean
    onOpenChange: (open: boolean) => void
    onStatusUpdate: (id: string, status: ReferralStatus) => void
}

export function ViewReferralDialog({
    referral,
    open,
    onOpenChange,
    onStatusUpdate,
}: ViewReferralDialogProps) {
    if (!referral) return null

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case "emergency":
                return "destructive"
            case "urgent":
                return "default"
            case "routine":
                return "secondary"
            default:
                return "outline"
        }
    }

    const getStatusIcon = (status: ReferralStatus) => {
        switch (status) {
            case "pending":
                return <Clock className="h-4 w-4" />
            case "accepted":
                return <CheckCircle2 className="h-4 w-4" />
            case "rejected":
                return <XCircle className="h-4 w-4" />
            case "completed":
                return <CheckCircle2 className="h-4 w-4" />
            default:
                return <AlertCircle className="h-4 w-4" />
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Referral Details</DialogTitle>
                    <DialogDescription>
                        View complete details for this referral.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-6 py-4">
                    {/* Header Info */}
                    <div className="flex items-start justify-between">
                        <div>
                            <h3 className="text-lg font-semibold">
                                {referral.patient.firstName} {referral.patient.lastName}
                            </h3>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <User className="h-4 w-4" />
                                <span>MRN: {referral.patient.mrn}</span>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Badge variant={getPriorityColor(referral.priority)}>
                                {referral.priority}
                            </Badge>
                            <Badge variant="outline" className="flex items-center gap-1">
                                {getStatusIcon(referral.status)}
                                {referral.status}
                            </Badge>
                        </div>
                    </div>

                    {/* Dates */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <span className="text-sm font-medium text-muted-foreground">Requested Date</span>
                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <span>{formatDate(referral.requestedDate)}</span>
                            </div>
                        </div>
                        {referral.appointmentDate && (
                            <div className="space-y-1">
                                <span className="text-sm font-medium text-muted-foreground">Appointment Date</span>
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span>{formatDateTime(referral.appointmentDate)}</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Clinical Info */}
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <span className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                <FileText className="h-4 w-4" />
                                Reason for Referral
                            </span>
                            <p className="text-sm bg-muted p-3 rounded-md">{referral.reason}</p>
                        </div>

                        {referral.clinicalNotes && (
                            <div className="space-y-2">
                                <span className="text-sm font-medium text-muted-foreground">Clinical Notes</span>
                                <p className="text-sm bg-muted p-3 rounded-md">{referral.clinicalNotes}</p>
                            </div>
                        )}

                        {referral.responseNotes && (
                            <div className="space-y-2">
                                <span className="text-sm font-medium text-muted-foreground">Response Notes</span>
                                <p className="text-sm bg-muted p-3 rounded-md">{referral.responseNotes}</p>
                            </div>
                        )}
                    </div>

                    {/* Actions */}
                    {referral.status === "pending" && (
                        <div className="flex justify-end gap-2 pt-4 border-t">
                            <Button
                                variant="destructive"
                                onClick={() => {
                                    onStatusUpdate(referral.id, "rejected")
                                    onOpenChange(false)
                                }}
                            >
                                Reject
                            </Button>
                            <Button
                                onClick={() => {
                                    onStatusUpdate(referral.id, "accepted")
                                    onOpenChange(false)
                                }}
                            >
                                Accept
                            </Button>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
