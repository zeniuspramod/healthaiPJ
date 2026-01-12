"use client"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Card, CardContent } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Loader2, CheckCircle2, Clock, AlertCircle } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"

interface TreatmentPlanDetailDialogProps {
    plan: any | null
    loading: boolean
    onClose: () => void
}

export function TreatmentPlanDetailDialog({ plan, loading, onClose }: TreatmentPlanDetailDialogProps) {
    const getStatusColor = (status: string) => {
        switch (status) {
            case "active":
                return "bg-green-500"
            case "completed":
                return "bg-blue-500"
            case "on-hold":
                return "bg-yellow-500"
            case "discontinued":
                return "bg-red-500"
            default:
                return "bg-gray-500"
        }
    }

    const getMilestoneStatusIcon = (status: string) => {
        switch (status) {
            case "achieved":
            case "completed":
                return <CheckCircle2 className="h-4 w-4 text-green-600" />
            case "in-progress":
                return <Clock className="h-4 w-4 text-blue-600" />
            case "not-started":
            case "pending":
                return <AlertCircle className="h-4 w-4 text-gray-400" />
            default:
                return null
        }
    }

    const getInterventionTypeColor = (type: string) => {
        switch (type) {
            case "medication":
                return "bg-blue-100 text-blue-800"
            case "procedure":
                return "bg-purple-100 text-purple-800"
            case "therapy":
                return "bg-green-100 text-green-800"
            case "lifestyle":
                return "bg-orange-100 text-orange-800"
            case "diet":
                return "bg-yellow-100 text-yellow-800"
            case "monitoring":
                return "bg-cyan-100 text-cyan-800"
            case "education":
                return "bg-pink-100 text-pink-800"
            default:
                return "bg-gray-100 text-gray-800"
        }
    }

    return (
        <Dialog open={!!plan} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Treatment Plan Details</DialogTitle>
                    <DialogDescription>
                        Comprehensive view of the treatment plan
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                ) : plan && (
                    <div className="space-y-6">
                        {/* Basic Info */}
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="text-sm font-medium">Patient</label>
                                <p className="text-sm text-muted-foreground">
                                    {plan.patient?.firstName} {plan.patient?.lastName}
                                </p>
                            </div>
                            <div>
                                <label className="text-sm font-medium">Doctor</label>
                                <p className="text-sm text-muted-foreground">
                                    Dr. {plan.doctor?.firstName} {plan.doctor?.lastName}
                                </p>
                            </div>
                            <div>
                                <label className="text-sm font-medium">Diagnosis</label>
                                <p className="text-sm text-muted-foreground">{plan.diagnosis}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium">Status</label>
                                <div>
                                    <Badge className={getStatusColor(plan.status)}>{plan.status}</Badge>
                                </div>
                            </div>
                            <div>
                                <label className="text-sm font-medium">Start Date</label>
                                <p className="text-sm text-muted-foreground">{formatDate(plan.startDate)}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium">End Date</label>
                                <p className="text-sm text-muted-foreground">
                                    {plan.endDate ? formatDate(plan.endDate) : 'Ongoing'}
                                </p>
                            </div>
                        </div>

                        {/* Notes */}
                        {plan.notes && (
                            <div>
                                <label className="text-sm font-medium">Notes</label>
                                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{plan.notes}</p>
                            </div>
                        )}

                        {/* Goals */}
                        {plan.goals && plan.goals.length > 0 && (
                            <div>
                                <h3 className="text-lg font-semibold mb-3">Treatment Goals</h3>
                                <div className="space-y-2">
                                    {plan.goals.map((goal: any) => (
                                        <Card key={goal.id}>
                                            <CardContent className="pt-4">
                                                <div className="flex items-start gap-3">
                                                    {getMilestoneStatusIcon(goal.status)}
                                                    <div className="flex-1">
                                                        <p className="font-medium">{goal.description}</p>
                                                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                                                            <span>Target: {formatDate(goal.targetDate)}</span>
                                                            <span>Progress: {goal.progress || 0}%</span>
                                                            <Badge variant="outline">{goal.status}</Badge>
                                                        </div>
                                                        {goal.notes && (
                                                            <p className="text-sm text-muted-foreground mt-2">{goal.notes}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Interventions */}
                        {plan.interventions && plan.interventions.length > 0 && (
                            <div>
                                <h3 className="text-lg font-semibold mb-3">Interventions</h3>
                                <div className="space-y-2">
                                    {plan.interventions.map((intervention: any) => (
                                        <Card key={intervention.id}>
                                            <CardContent className="pt-4">
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <Badge className={getInterventionTypeColor(intervention.type)}>
                                                                {intervention.type}
                                                            </Badge>
                                                            <Badge variant="outline">{intervention.status}</Badge>
                                                        </div>
                                                        <p className="font-medium">{intervention.description}</p>
                                                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                                                            <span>Frequency: {intervention.frequency}</span>
                                                            <span>Duration: {intervention.duration}</span>
                                                            {intervention.assignedTo && <span>Assigned to: {intervention.assignedTo}</span>}
                                                        </div>
                                                        {intervention.notes && (
                                                            <p className="text-sm text-muted-foreground mt-2">{intervention.notes}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Medications */}
                        {plan.medications && plan.medications.length > 0 && (
                            <div>
                                <h3 className="text-lg font-semibold mb-3">Medications</h3>
                                <div className="space-y-2">
                                    {plan.medications.map((med: any) => (
                                        <Card key={med.id}>
                                            <CardContent className="pt-4">
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <p className="font-medium">{med.medicationName}</p>
                                                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                                                            <span>Dosage: {med.dosage}</span>
                                                            <span>Frequency: {med.frequency}</span>
                                                            <Badge variant="outline">{med.status}</Badge>
                                                        </div>
                                                        {med.indication && (
                                                            <p className="text-sm text-muted-foreground mt-2">Indication: {med.indication}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Care Team */}
                        {plan.careTeam && plan.careTeam.length > 0 && (
                            <div>
                                <h3 className="text-lg font-semibold mb-3">Care Team</h3>
                                <div className="grid gap-2 md:grid-cols-2">
                                    {plan.careTeam.map((member: any) => (
                                        <Card key={member.id}>
                                            <CardContent className="pt-4">
                                                <p className="font-medium">{member.name}</p>
                                                <p className="text-sm text-muted-foreground">{member.role}</p>
                                                {member.specialization && (
                                                    <p className="text-sm text-muted-foreground">{member.specialization}</p>
                                                )}
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}
