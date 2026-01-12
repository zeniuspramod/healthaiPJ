"use client"

import { useState } from "react"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Separator } from "@healthai/ui"
import { Button } from "@healthai/ui"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@healthai/ui"
import {
    Clock,
    User,
    Stethoscope,
    Calendar,
    AlertCircle,
    CheckCircle2,
    XCircle,
    Timer,
    Pencil,
} from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import { updateSurgery } from "@/lib/hooks/use-surgeries"

interface SurgeryDetailsCardProps {
    surgery: {
        id: string
        procedure: string
        status: string
        priority: string
        scheduledDate: Date
        startTime?: string
        endTime?: string
        estimatedDuration: number
        actualDuration?: number
        patientName: string
        surgeonName: string
        otName?: string
        preOpNotes?: string
        postOpNotes?: string
        teamMembers: Array<{
            id: string
            name: string
            role: string
        }>
    }
    onEdit?: () => void
    onStatusChange?: () => void
}

export function SurgeryDetailsCard({ surgery, onEdit, onStatusChange }: SurgeryDetailsCardProps) {
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
    const getStatusIcon = (status: string) => {
        switch (status) {
            case "completed":
                return <CheckCircle2 className="h-5 w-5 text-green-500" />
            case "cancelled":
                return <XCircle className="h-5 w-5 text-red-500" />
            case "in-progress":
                return <Timer className="h-5 w-5 text-amber-500" />
            default:
                return <Calendar className="h-5 w-5 text-blue-500" />
        }
    }

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case "emergency":
                return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
            case "urgent":
                return "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300"
            default:
                return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
        }
    }

    const handleStatusChange = async (newStatus: string) => {
        setIsUpdatingStatus(true)
        try {
            await updateSurgery(surgery.id, { status: newStatus as "scheduled" | "in-progress" | "completed" | "cancelled" })
            toast.success("Surgery status updated successfully")
            onStatusChange?.()
        } catch (error) {
            toast.error("Failed to update surgery status")
            console.error(error)
        } finally {
            setIsUpdatingStatus(false)
        }
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                        <CardTitle className="text-xl">{surgery.procedure}</CardTitle>
                        <CardDescription className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            {surgery.patientName}
                        </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge variant="outline" className={getPriorityColor(surgery.priority)}>
                            {surgery.priority}
                        </Badge>
                        {onEdit && (
                            <Button variant="outline" size="sm" onClick={onEdit}>
                                <Pencil className="h-4 w-4 mr-2" />
                                Edit
                            </Button>
                        )}
                    </div>
                </div>
                {onStatusChange && (
                    <div className="mt-4 flex items-center gap-2">
                        <span className="text-sm font-medium">Status:</span>
                        <Select
                            value={surgery.status}
                            onValueChange={handleStatusChange}
                            disabled={isUpdatingStatus}
                        >
                            <SelectTrigger className="w-[180px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="scheduled">Scheduled</SelectItem>
                                <SelectItem value="in-progress">In Progress</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                )}
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="flex items-center gap-3">
                        {getStatusIcon(surgery.status)}
                        <div className="space-y-0.5">
                            <p className="text-sm font-medium">Status</p>
                            <p className="text-sm text-muted-foreground capitalize">
                                {surgery.status}
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-sm font-medium">
                            {format(new Date(surgery.scheduledDate), "PPP")}
                        </p>
                        <p className="text-sm text-muted-foreground">
                            {surgery.startTime || "Time TBD"}
                        </p>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-4">
                        <div>
                            <h4 className="mb-2 text-sm font-medium">Surgical Team</h4>
                            <div className="space-y-2">
                                <div className="flex items-center justify-between rounded-md bg-muted/50 p-2">
                                    <div className="flex items-center gap-2">
                                        <Stethoscope className="h-4 w-4 text-primary" />
                                        <span className="text-sm font-medium">Lead Surgeon</span>
                                    </div>
                                    <span className="text-sm">Dr. {surgery.surgeonName}</span>
                                </div>
                                {surgery.teamMembers.map((member) => (
                                    <div
                                        key={member.id}
                                        className="flex items-center justify-between rounded-md bg-muted/50 p-2"
                                    >
                                        <span className="text-sm font-medium capitalize">
                                            {member.role}
                                        </span>
                                        <span className="text-sm">{member.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div>
                            <h4 className="mb-2 text-sm font-medium">Location & Timing</h4>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Operation Theater</span>
                                    <span>{surgery.otName || "Not assigned"}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Est. Duration</span>
                                    <span>{surgery.estimatedDuration} mins</span>
                                </div>
                                {surgery.actualDuration && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Actual Duration</span>
                                        <span>{surgery.actualDuration} mins</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {surgery.preOpNotes && (
                            <div>
                                <h4 className="mb-2 text-sm font-medium">Pre-op Notes</h4>
                                <div className="rounded-md border p-3 text-sm text-muted-foreground">
                                    {surgery.preOpNotes}
                                </div>
                            </div>
                        )}
                        {surgery.postOpNotes && (
                            <div>
                                <h4 className="mb-2 text-sm font-medium">Post-op Notes</h4>
                                <div className="rounded-md border p-3 text-sm text-muted-foreground">
                                    {surgery.postOpNotes}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
