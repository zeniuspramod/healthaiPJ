"use client"

import { useState, useEffect } from "react"
import { Button } from "@healthai/ui"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import {
    User,
    Calendar,
    Target,
    Activity,
    Clock,
    CheckCircle2,
    AlertCircle,
    FileText,
    Loader2,
} from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"

interface TreatmentPlanDetails {
    id: string
    tenantId: string
    patientId: string
    doctorId: string
    diagnosis: string
    diagnosisCodes: string[]
    startDate: string
    endDate?: string
    status: string
    priority: string
    notes?: string
    reviewDate?: string
    consentObtained: boolean
    estimatedCost?: number
    billingCodes: string[]
    createdAt: string
    updatedAt: string
    patient?: {
        firstName: string
        lastName: string
        mrn: string
        dateOfBirth: string
        gender: string
    }
    doctor?: {
        firstName: string
        lastName: string
    }
    goals: Array<{
        id: string
        description: string
        status: string
        progress: number
        targetDate: string
        notes?: string
    }>
    interventions: Array<{
        id: string
        type: string
        description: string
        frequency: string
        duration: string
        assignedTo?: string
        status: string
        notes?: string
    }>
    medications: Array<{
        id: string
        medicationName: string
        dosage: string
        frequency: string
        startDate: string
        endDate?: string
        indication: string
        status: string
    }>
    careTeam?: Array<{
        id: string
        userId: string
        name: string
        role: string
        specialization?: string
        user?: {
            firstName: string
            lastName: string
        }
    }>
}

interface TreatmentPlanDetailsDialogProps {
    planId: string | null
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function TreatmentPlanDetailsDialog({ planId, open, onOpenChange }: TreatmentPlanDetailsDialogProps) {
    const [plan, setPlan] = useState<TreatmentPlanDetails | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (planId && open) {
            fetchPlanDetails()
        }
    }, [planId, open])

    const fetchPlanDetails = async () => {
        if (!planId) return

        try {
            setLoading(true)
            setError(null)

            const response = await fetch(`/api/clinical/plans/${planId}`)
            if (!response.ok) {
                throw new Error('Failed to fetch treatment plan details')
            }

            const data = await response.json()
            setPlan(data)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred')
            console.error('Error fetching plan details:', err)
        } finally {
            setLoading(false)
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case "active":
                return "bg-primary text-primary-foreground"
            case "completed":
                return "bg-success text-success-foreground"
            case "on-hold":
                return "bg-warning text-warning-foreground"
            case "discontinued":
                return "bg-destructive text-destructive-foreground"
            default:
                return "bg-muted text-muted-foreground"
        }
    }

    const getGoalStatusIcon = (status: string) => {
        switch (status) {
            case "achieved":
                return <CheckCircle2 className="h-4 w-4 text-success" />
            case "in-progress":
                return <Clock className="h-4 w-4 text-primary" />
            case "not-started":
                return <AlertCircle className="h-4 w-4 text-muted-foreground" />
            case "not-achieved":
                return <AlertCircle className="h-4 w-4 text-destructive" />
            default:
                return <AlertCircle className="h-4 w-4 text-muted-foreground" />
        }
    }

    const getInterventionTypeColor = (type: string) => {
        switch (type) {
            case "medication":
                return "bg-primary/10 text-primary border-primary/20"
            case "procedure":
                return "bg-secondary/10 text-secondary border-secondary/20"
            case "therapy":
                return "bg-success/10 text-success border-success/20"
            case "lifestyle":
                return "bg-warning/10 text-warning border-warning/20"
            case "diet":
                return "bg-accent/10 text-accent border-accent/20"
            case "monitoring":
                return "bg-chart-1/10 text-chart-1 border-chart-1/20"
            case "education":
                return "bg-chart-2/10 text-chart-2 border-chart-2/20"
            default:
                return "bg-muted text-muted-foreground border-muted"
        }
    }

    if (loading) {
        return (
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-[800px] max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Loading Treatment Plan</DialogTitle>
                        <DialogDescription>Please wait while we load the treatment plan details.</DialogDescription>
                    </DialogHeader>
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="h-8 w-8 animate-spin" />
                        <span className="ml-2">Loading treatment plan details...</span>
                    </div>
                </DialogContent>
            </Dialog>
        )
    }

    if (error || !plan) {
        return (
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-[800px]">
                    <DialogHeader>
                        <DialogTitle>Error Loading Treatment Plan</DialogTitle>
                        <DialogDescription>
                            {error || 'Treatment plan not found'}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex justify-end">
                        <Button variant="outline" onClick={() => onOpenChange(false)}>
                            Close
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        )
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[800px] max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        Treatment Plan Details
                        <Badge className={getStatusColor(plan.status)}>{plan.status}</Badge>
                    </DialogTitle>
                    <DialogDescription>
                        Comprehensive details for {plan.patient ? `${plan.patient.firstName} ${plan.patient.lastName}'s` : 'the'} treatment plan
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Patient & Doctor Info */}
                    <div className="grid grid-cols-2 gap-4">
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-sm flex items-center gap-2">
                                    <User className="h-4 w-4" />
                                    Patient Information
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {plan.patient ? (
                                    <>
                                        <p className="font-medium">{plan.patient.firstName} {plan.patient.lastName}</p>
                                        <p className="text-sm text-muted-foreground">MRN: {plan.patient.mrn}</p>
                                        <p className="text-sm text-muted-foreground">
                                            DOB: {formatDate(plan.patient.dateOfBirth)} ({plan.patient.gender})
                                        </p>
                                    </>
                                ) : (
                                    <p className="text-sm text-muted-foreground">Patient information not available</p>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-sm flex items-center gap-2">
                                    <User className="h-4 w-4" />
                                    Doctor Information
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {plan.doctor ? (
                                    <>
                                        <p className="font-medium">Dr. {plan.doctor.firstName} {plan.doctor.lastName}</p>
                                        <p className="text-sm text-muted-foreground">Primary Physician</p>
                                    </>
                                ) : (
                                    <p className="text-sm text-muted-foreground">Doctor information not available</p>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Diagnosis & Timeline */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">{plan.diagnosis}</CardTitle>
                            <CardDescription className="flex items-center gap-4">
                                <span className="flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    Started: {formatDate(plan.startDate)}
                                </span>
                                {plan.endDate && (
                                    <span className="flex items-center gap-1">
                                        <Calendar className="h-3 w-3" />
                                        Ended: {formatDate(plan.endDate)}
                                    </span>
                                )}
                                {plan.reviewDate && (
                                    <span className="flex items-center gap-1">
                                        <Clock className="h-3 w-3" />
                                        Next Review: {formatDate(plan.reviewDate)}
                                    </span>
                                )}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {plan.notes && (
                                <div>
                                    <p className="text-sm font-medium mb-1">Notes</p>
                                    <p className="text-sm">{plan.notes}</p>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <span className="font-medium">Priority:</span> {plan.priority}
                                </div>
                                <div>
                                    <span className="font-medium">Consent Obtained:</span> {plan.consentObtained ? 'Yes' : 'No'}
                                </div>
                                {plan.estimatedCost && (
                                    <div>
                                        <span className="font-medium">Estimated Cost:</span> ${plan.estimatedCost}
                                    </div>
                                )}
                                <div>
                                    <span className="font-medium">Created:</span> {formatDate(plan.createdAt)}
                                </div>
                                <div>
                                    <span className="font-medium">Updated:</span> {formatDate(plan.updatedAt)}
                                </div>
                            </div>

                            {plan.diagnosisCodes.length > 0 && (
                                <div>
                                    <p className="text-sm font-medium mb-1">Diagnosis Codes</p>
                                    <div className="flex flex-wrap gap-1">
                                        {plan.diagnosisCodes.map((code, index) => (
                                            <Badge key={index} variant="outline">{code}</Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {plan.billingCodes.length > 0 && (
                                <div>
                                    <p className="text-sm font-medium mb-1">Billing Codes</p>
                                    <div className="flex flex-wrap gap-1">
                                        {plan.billingCodes.map((code, index) => (
                                            <Badge key={index} variant="outline">{code}</Badge>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Detailed Tabs */}
                    <Tabs defaultValue="goals" className="w-full">
                        <TabsList className="grid w-full grid-cols-4">
                            <TabsTrigger value="goals">Goals ({plan.goals.length})</TabsTrigger>
                            <TabsTrigger value="interventions">Interventions ({plan.interventions.length})</TabsTrigger>
                            <TabsTrigger value="medications">Medications ({plan.medications.length})</TabsTrigger>
                            <TabsTrigger value="care-team">Care Team ({plan.careTeam?.length || 0})</TabsTrigger>
                        </TabsList>

                        <TabsContent value="goals" className="space-y-4">
                            {plan.goals.length > 0 ? plan.goals.map((goal) => (
                                <Card key={goal.id}>
                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-2">
                                                {getGoalStatusIcon(goal.status)}
                                                <CardTitle className="text-base">{goal.description}</CardTitle>
                                            </div>
                                            <Badge variant="outline">{goal.status}</Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                        <div className="flex items-center justify-between text-sm">
                                            <span>Progress: {goal.progress}%</span>
                                            <span>Target: {formatDate(goal.targetDate)}</span>
                                        </div>
                                        <div className="h-2 bg-secondary rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-primary transition-all"
                                                style={{ width: `${goal.progress}%` }}
                                            />
                                        </div>
                                        {goal.notes && (
                                            <p className="text-sm text-muted-foreground">{goal.notes}</p>
                                        )}
                                    </CardContent>
                                </Card>
                            )) : (
                                <Card>
                                    <CardContent className="flex flex-col items-center justify-center py-8">
                                        <Target className="h-12 w-12 text-muted-foreground mb-4" />
                                        <p className="text-muted-foreground">No treatment goals defined</p>
                                    </CardContent>
                                </Card>
                            )}
                        </TabsContent>

                        <TabsContent value="interventions" className="space-y-4">
                            {plan.interventions.length > 0 ? plan.interventions.map((intervention) => (
                                <Card key={intervention.id}>
                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between">
                                            <div className="space-y-1">
                                                <CardTitle className="text-base">{intervention.description}</CardTitle>
                                                <div className="flex items-center gap-2">
                                                    <Badge className={getInterventionTypeColor(intervention.type)}>
                                                        {intervention.type}
                                                    </Badge>
                                                    <Badge variant="outline">{intervention.status}</Badge>
                                                </div>
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <span className="font-medium">Frequency:</span> {intervention.frequency}
                                            </div>
                                            <div>
                                                <span className="font-medium">Duration:</span> {intervention.duration}
                                            </div>
                                        </div>
                                        {intervention.assignedTo && (
                                            <div className="text-sm">
                                                <span className="font-medium">Assigned to:</span> {intervention.assignedTo}
                                            </div>
                                        )}
                                        {intervention.notes && (
                                            <p className="text-sm text-muted-foreground">{intervention.notes}</p>
                                        )}
                                    </CardContent>
                                </Card>
                            )) : (
                                <Card>
                                    <CardContent className="flex flex-col items-center justify-center py-8">
                                        <Activity className="h-12 w-12 text-muted-foreground mb-4" />
                                        <p className="text-muted-foreground">No interventions planned</p>
                                    </CardContent>
                                </Card>
                            )}
                        </TabsContent>

                        <TabsContent value="medications" className="space-y-4">
                            {plan.medications.length > 0 ? plan.medications.map((medication) => (
                                <Card key={medication.id}>
                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between">
                                            <div className="space-y-1">
                                                <CardTitle className="text-base">{medication.medicationName}</CardTitle>
                                                <Badge variant="outline">{medication.status}</Badge>
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <span className="font-medium">Dosage:</span> {medication.dosage}
                                            </div>
                                            <div>
                                                <span className="font-medium">Frequency:</span> {medication.frequency}
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <span className="font-medium">Start Date:</span> {formatDate(medication.startDate)}
                                            </div>
                                            {medication.endDate && (
                                                <div>
                                                    <span className="font-medium">End Date:</span> {formatDate(medication.endDate)}
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-sm">
                                            <span className="font-medium">Indication:</span> {medication.indication}
                                        </p>
                                    </CardContent>
                                </Card>
                            )) : (
                                <Card>
                                    <CardContent className="flex flex-col items-center justify-center py-8">
                                        <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                                        <p className="text-muted-foreground">No medications prescribed</p>
                                    </CardContent>
                                </Card>
                            )}
                        </TabsContent>

                        <TabsContent value="care-team" className="space-y-4">
                            {plan.careTeam && plan.careTeam.length > 0 ? (
                                plan.careTeam.map((member) => (
                                    <Card key={member.id}>
                                        <CardHeader className="pb-3">
                                            <CardTitle className="text-base">
                                                {member.user ? `${member.user.firstName} ${member.user.lastName}` : member.name}
                                            </CardTitle>
                                            <CardDescription>{member.role}</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {member.specialization && (
                                                <p className="text-sm">
                                                    <span className="font-medium">Specialization:</span> {member.specialization}
                                                </p>
                                            )}
                                        </CardContent>
                                    </Card>
                                ))
                            ) : (
                                <Card>
                                    <CardContent className="flex flex-col items-center justify-center py-8">
                                        <User className="h-12 w-12 text-muted-foreground mb-4" />
                                        <p className="text-muted-foreground">No care team members assigned</p>
                                    </CardContent>
                                </Card>
                            )}
                        </TabsContent>
                    </Tabs>
                </div>
            </DialogContent>
        </Dialog>
    )
}