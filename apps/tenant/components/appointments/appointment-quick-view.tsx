"use client"

import { useState } from "react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Edit, Trash2, Calendar, Clock, User, FileText, Video, MapPin } from "lucide-react"
import { formatDate, formatTime } from "@/lib/utils/date-utils"
import { getStatusColor } from "@/lib/utils/format-utils"
import { deleteAppointment } from "@/lib/hooks/use-appointments"
import { toast } from "sonner"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface AppointmentQuickViewProps {
    appointment: any
    children: React.ReactNode
    onEdit?: () => void
    onDelete?: () => void
}

export function AppointmentQuickView({ appointment, children, onEdit, onDelete }: AppointmentQuickViewProps) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    const handleDelete = async () => {
        setIsDeleting(true)
        try {
            await deleteAppointment(appointment.id)
            toast.success("Appointment deleted successfully")
            setShowDeleteDialog(false)
            onDelete?.()
        } catch (error) {
            toast.error("Failed to delete appointment")
        } finally {
            setIsDeleting(false)
        }
    }

    return (
        <>
            <Popover>
                <PopoverTrigger asChild>
                    {children}
                </PopoverTrigger>
                <PopoverContent className="w-80" align="start">
                    <div className="space-y-4">
                        {/* Header */}
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <h4 className="font-semibold text-[#1E3A5F]">
                                    {appointment.patient?.firstName} {appointment.patient?.lastName}
                                </h4>
                                <p className="text-sm text-muted-foreground">
                                    MRN: {appointment.patient?.mrn}
                                </p>
                            </div>
                            <Badge className={getStatusColor(appointment.status)}>
                                {appointment.status}
                            </Badge>
                        </div>

                        {/* Details */}
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-sm">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <span>{formatDate(appointment.scheduledDate)}</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                                <Clock className="h-4 w-4 text-muted-foreground" />
                                <span>{formatTime(appointment.scheduledDate)} • {appointment.duration} min</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                                <User className="h-4 w-4 text-muted-foreground" />
                                <span>Dr. {appointment.doctor?.firstName} {appointment.doctor?.lastName}</span>
                            </div>
                            {appointment.type === "telehealth" && (
                                <div className="flex items-center gap-2 text-sm">
                                    <Video className="h-4 w-4 text-muted-foreground" />
                                    <span>Telehealth</span>
                                </div>
                            )}
                            {appointment.type === "in-person" && (
                                <div className="flex items-center gap-2 text-sm">
                                    <MapPin className="h-4 w-4 text-muted-foreground" />
                                    <span>In-Person</span>
                                </div>
                            )}
                            {appointment.reason && (
                                <div className="flex items-start gap-2 text-sm">
                                    <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
                                    <span className="flex-1">{appointment.reason}</span>
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2 pt-2 border-t">
                            <Button
                                variant="outline"
                                size="sm"
                                className="flex-1"
                                onClick={onEdit}
                            >
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                className="flex-1 text-destructive hover:text-destructive"
                                onClick={() => setShowDeleteDialog(true)}
                            >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                            </Button>
                        </div>
                    </div>
                </PopoverContent>
            </Popover>

            {/* Delete confirmation dialog */}
            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Appointment?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this appointment with {appointment.patient?.firstName} {appointment.patient?.lastName}? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            disabled={isDeleting}
                            className="bg-destructive hover:bg-destructive/90"
                        >
                            {isDeleting ? "Deleting..." : "Delete"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
