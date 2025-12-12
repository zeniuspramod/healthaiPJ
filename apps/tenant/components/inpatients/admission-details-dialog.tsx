"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Loader2, Activity, Bed, LogIn, LogOut, ArrowRightLeft, Clock, User, Stethoscope, FileText } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import { BedManagementCard } from "@/components/ai/bed-management-card"

interface AdmissionDetailsDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    admissionId: string | null
}

export function AdmissionDetailsDialog({
    open,
    onOpenChange,
    admissionId,
}: AdmissionDetailsDialogProps) {
    const [loading, setLoading] = useState(false)
    const [admission, setAdmission] = useState<any>(null)

    useEffect(() => {
        if (open && admissionId) {
            fetchAdmissionDetails()
        }
    }, [open, admissionId])

    const fetchAdmissionDetails = async () => {
        if (!admissionId) return

        setLoading(true)
        try {
            const response = await fetch(`/api/inpatient/admissions/${admissionId}`)
            if (response.ok) {
                const data = await response.json()
                setAdmission(data)
            }
        } catch (error) {
            console.error("Failed to fetch admission details:", error)
        } finally {
            setLoading(false)
        }
    }

    const getTimelineIcon = (type: string) => {
        switch (type) {
            case 'admission':
                return <LogIn className="h-4 w-4" />
            case 'bed_assignment':
                return <Bed className="h-4 w-4" />
            case 'bed_transfer':
                return <ArrowRightLeft className="h-4 w-4" />
            case 'discharge':
                return <LogOut className="h-4 w-4" />
            case 'status_change':
                return <Activity className="h-4 w-4" />
            default:
                return <Activity className="h-4 w-4" />
        }
    }

    const getTimelineColor = (type: string) => {
        switch (type) {
            case 'admission':
                return 'bg-blue-500'
            case 'bed_assignment':
                return 'bg-green-500'
            case 'bed_transfer':
                return 'bg-yellow-500'
            case 'discharge':
                return 'bg-gray-500'
            case 'status_change':
                return 'bg-purple-500'
            default:
                return 'bg-primary'
        }
    }

    if (!admission && !loading) return null

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Admission Details</DialogTitle>
                    <DialogDescription>
                        Complete admission history and timeline
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                ) : admission ? (
                    <Tabs defaultValue="overview" className="space-y-4">
                        <TabsList>
                            <TabsTrigger value="overview">Overview</TabsTrigger>
                            <TabsTrigger value="timeline">Timeline</TabsTrigger>
                            <TabsTrigger value="clinical">Clinical Info</TabsTrigger>
                        </TabsList>

                        {/* Overview Tab */}
                        <TabsContent value="overview" className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                {/* Patient Info */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base flex items-center gap-2">
                                            <User className="h-4 w-4" />
                                            Patient Information
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2 text-sm">
                                        <div>
                                            <span className="font-semibold">Name:</span>{" "}
                                            {admission.patient?.firstName} {admission.patient?.lastName}
                                        </div>
                                        <div>
                                            <span className="font-semibold">MRN:</span> {admission.patient?.mrn}
                                        </div>
                                        <div>
                                            <span className="font-semibold">Gender:</span> {admission.patient?.gender}
                                        </div>
                                        <div>
                                            <span className="font-semibold">Blood Type:</span> {admission.patient?.bloodType || "N/A"}
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Doctor Info */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base flex items-center gap-2">
                                            <Stethoscope className="h-4 w-4" />
                                            Attending Physician
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2 text-sm">
                                        <div>
                                            <span className="font-semibold">Name:</span>{" "}
                                            Dr. {admission.doctor?.firstName} {admission.doctor?.lastName}
                                        </div>
                                        <div>
                                            <span className="font-semibold">Email:</span> {admission.doctor?.email}
                                        </div>
                                        <div>
                                            <span className="font-semibold">Phone:</span> {admission.doctor?.phone}
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Admission Details */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base flex items-center gap-2">
                                            <Clock className="h-4 w-4" />
                                            Admission Details
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2 text-sm">
                                        <div>
                                            <span className="font-semibold">Status:</span>{" "}
                                            <Badge>{admission.status}</Badge>
                                        </div>
                                        <div>
                                            <span className="font-semibold">Type:</span>{" "}
                                            <Badge variant="outline">{admission.admissionType}</Badge>
                                        </div>
                                        <div>
                                            <span className="font-semibold">Admitted:</span>{" "}
                                            {formatDate(admission.admissionDate)}
                                        </div>
                                        {admission.dischargeDate && (
                                            <div>
                                                <span className="font-semibold">Discharged:</span>{" "}
                                                {formatDate(admission.dischargeDate)}
                                            </div>
                                        )}
                                        {admission.estimatedDischargeDate && !admission.dischargeDate && (
                                            <div>
                                                <span className="font-semibold">Est. Discharge:</span>{" "}
                                                {formatDate(admission.estimatedDischargeDate)}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>

                                {/* Current Location */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base flex items-center gap-2">
                                            <Bed className="h-4 w-4" />
                                            Current Location
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2 text-sm">
                                        {admission.bedAssignments && admission.bedAssignments.length > 0 ? (
                                            <>
                                                <BedManagementCard
                                                    patientId={admission.patientId}
                                                    targetBedId={admission.bedAssignments[0].bedId}
                                                    patientTags={['infection_risk']} // Mock tag for demo
                                                />
                                                <div>
                                                    <span className="font-semibold">Ward:</span>{" "}
                                                    {admission.bedAssignments[0].bed?.ward?.name}
                                                </div>
                                                <div>
                                                    <span className="font-semibold">Bed:</span>{" "}
                                                    {admission.bedAssignments[0].bed?.bedNumber}
                                                </div>
                                                <div>
                                                    <span className="font-semibold">Assigned:</span>{" "}
                                                    {formatDate(admission.bedAssignments[0].assignedDate)}
                                                </div>
                                            </>
                                        ) : (
                                            <div className="text-muted-foreground">No bed assigned</div>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>
                        </TabsContent>

                        {/* Timeline Tab */}
                        <TabsContent value="timeline">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">Activity Timeline</CardTitle>
                                    <CardDescription>Complete history of admission events</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="relative space-y-4">
                                        {/* Timeline line */}
                                        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />

                                        {admission.timeline?.map((event: any, index: number) => (
                                            <div key={index} className="relative pl-10">
                                                {/* Timeline dot */}
                                                <div className={`absolute left-2 top-1 p-1.5 rounded-full ${getTimelineColor(event.type)} text-white`}>
                                                    {getTimelineIcon(event.type)}
                                                </div>

                                                <div className="bg-muted rounded-lg p-4">
                                                    <div className="flex items-start justify-between mb-2">
                                                        <div>
                                                            <h4 className="font-semibold">{event.description}</h4>
                                                            <p className="text-xs text-muted-foreground">
                                                                {formatDate(event.date)}
                                                            </p>
                                                        </div>
                                                        <Badge variant="outline" className="text-xs">
                                                            {event.type.replace('_', ' ')}
                                                        </Badge>
                                                    </div>

                                                    {/* Additional details */}
                                                    {event.notes && (
                                                        <p className="text-sm text-muted-foreground mt-2">
                                                            <span className="font-semibold">Notes:</span> {event.notes}
                                                        </p>
                                                    )}
                                                    {event.ward && event.bed && (
                                                        <p className="text-sm text-muted-foreground mt-1">
                                                            <span className="font-semibold">Location:</span> {event.ward} - {event.bed}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Clinical Info Tab */}
                        <TabsContent value="clinical" className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base flex items-center gap-2">
                                        <FileText className="h-4 w-4" />
                                        Clinical Information
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <h4 className="font-semibold mb-2">Diagnosis</h4>
                                        <p className="text-sm text-muted-foreground">{admission.diagnosis}</p>
                                    </div>

                                    {admission.symptoms && admission.symptoms.length > 0 && (
                                        <div>
                                            <h4 className="font-semibold mb-2">Symptoms</h4>
                                            <div className="flex flex-wrap gap-2">
                                                {admission.symptoms.map((symptom: string, index: number) => (
                                                    <Badge key={index} variant="secondary">{symptom}</Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {admission.treatmentPlan && (
                                        <div>
                                            <h4 className="font-semibold mb-2">Treatment Plan</h4>
                                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{admission.treatmentPlan}</p>
                                        </div>
                                    )}

                                    {admission.notes && (
                                        <div>
                                            <h4 className="font-semibold mb-2">Notes</h4>
                                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{admission.notes}</p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                ) : null}
            </DialogContent>
        </Dialog>
    )
}
