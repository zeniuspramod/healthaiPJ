"use client"

import { useState, useEffect } from "react"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Progress } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { CheckCircle2, Circle, Clock, AlertCircle, Trash2, ArrowLeft } from "lucide-react"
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
    AlertDialogTrigger,
} from "@healthai/ui"

interface TreatmentPlanDetailsProps {
    planId: string
    onBack: () => void
    onUpdate: () => void
}

export function TreatmentPlanDetails({ planId, onBack, onUpdate }: TreatmentPlanDetailsProps) {
    const [plan, setPlan] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [deleting, setDeleting] = useState(false)

    useEffect(() => {
        fetchPlanDetails()
    }, [planId])

    const fetchPlanDetails = async () => {
        try {
            const res = await fetch(`/api/clinical/plans/${planId}`)
            if (res.ok) {
                const data = await res.json()
                setPlan(data)
            } else {
                toast.error("Failed to load treatment plan")
            }
        } catch (error) {
            console.error("Error fetching plan:", error)
            toast.error("Error loading treatment plan")
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async () => {
        try {
            setDeleting(true)
            const res = await fetch(`/api/clinical/plans/${planId}`, {
                method: "DELETE",
            })

            if (res.ok) {
                toast.success("Treatment plan deleted")
                onUpdate()
                onBack()
            } else {
                toast.error("Failed to delete treatment plan")
            }
        } catch (error) {
            console.error("Error deleting plan:", error)
            toast.error("Error deleting treatment plan")
        } finally {
            setDeleting(false)
        }
    }

    if (loading) return <div>Loading details...</div>
    if (!plan) return <div>Plan not found</div>

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={onBack} className="gap-2">
                    <ArrowLeft className="h-4 w-4" />
                    Back to Plans
                </Button>
                <div className="flex gap-2">
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm" disabled={deleting}>
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Plan
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the treatment plan.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                    Delete
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle className="text-2xl">{plan.diagnosis}</CardTitle>
                            <CardDescription>
                                Patient: {plan.patient.firstName} {plan.patient.lastName} ({plan.patient.mrn})
                            </CardDescription>
                        </div>
                        <Badge variant={plan.status === "active" ? "default" : "secondary"}>
                            {plan.status}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div className="flex flex-col">
                            <span className="text-sm text-muted-foreground">Start Date</span>
                            <span className="font-medium">{new Date(plan.startDate).toLocaleDateString()}</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-sm text-muted-foreground">End Date</span>
                            <span className="font-medium">{plan.endDate ? new Date(plan.endDate).toLocaleDateString() : "-"}</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-sm text-muted-foreground">Doctor</span>
                            <span className="font-medium">Dr. {plan.doctor.firstName} {plan.doctor.lastName}</span>
                        </div>
                    </div>

                    {plan.notes && (
                        <div className="bg-muted/50 p-4 rounded-lg mb-6">
                            <h4 className="text-sm font-semibold mb-2">Clinical Notes</h4>
                            <p className="text-sm">{plan.notes}</p>
                        </div>
                    )}

                    <Tabs defaultValue="goals" className="w-full">
                        <TabsList className="grid w-full grid-cols-4">
                            <TabsTrigger value="goals">Goals ({plan.treatment_goals?.length || 0})</TabsTrigger>
                            <TabsTrigger value="interventions">Interventions ({plan.treatment_interventions?.length || 0})</TabsTrigger>
                            <TabsTrigger value="medications">Medications ({plan.plan_medications?.length || 0})</TabsTrigger>
                            <TabsTrigger value="team">Care Team ({plan.care_team_members?.length || 0})</TabsTrigger>
                        </TabsList>

                        <TabsContent value="goals" className="mt-4 space-y-4">
                            {plan.treatment_goals?.map((goal: any) => (
                                <Card key={goal.id}>
                                    <CardContent className="pt-6">
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="flex items-center gap-2">
                                                {goal.status === "achieved" ? (
                                                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                                                ) : (
                                                    <Circle className="h-5 w-5 text-muted-foreground" />
                                                )}
                                                <span className="font-medium">{goal.description}</span>
                                            </div>
                                            <Badge variant="outline">{goal.status}</Badge>
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex justify-between text-xs text-muted-foreground">
                                                <span>Progress</span>
                                                <span>{goal.progress}%</span>
                                            </div>
                                            <Progress value={goal.progress} className="h-2" />
                                        </div>
                                        {goal.notes && <p className="text-sm text-muted-foreground mt-2">{goal.notes}</p>}
                                    </CardContent>
                                </Card>
                            ))}
                        </TabsContent>

                        <TabsContent value="interventions" className="mt-4 space-y-4">
                            {plan.treatment_interventions?.map((intervention: any) => (
                                <Card key={intervention.id}>
                                    <CardContent className="pt-6">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h4 className="font-medium">{intervention.description}</h4>
                                                <p className="text-sm text-muted-foreground">{intervention.type}</p>
                                            </div>
                                            <Badge>{intervention.status}</Badge>
                                        </div>
                                        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <span className="text-muted-foreground">Frequency:</span> {intervention.frequency}
                                            </div>
                                            <div>
                                                <span className="text-muted-foreground">Duration:</span> {intervention.duration}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </TabsContent>

                        <TabsContent value="medications" className="mt-4 space-y-4">
                            {plan.plan_medications?.map((med: any) => (
                                <Card key={med.id}>
                                    <CardContent className="pt-6">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h4 className="font-medium">{med.medicationName}</h4>
                                                <p className="text-sm text-muted-foreground">{med.dosage} - {med.frequency}</p>
                                            </div>
                                            <Badge variant={med.status === "active" ? "default" : "secondary"}>
                                                {med.status}
                                            </Badge>
                                        </div>
                                        <div className="mt-2 text-sm">
                                            <span className="text-muted-foreground">Start:</span> {new Date(med.startDate).toLocaleDateString()}
                                        </div>
                                        {med.indication && (
                                            <p className="mt-2 text-sm text-muted-foreground">
                                                Indication: {med.indication}
                                            </p>
                                        )}
                                    </CardContent>
                                </Card>
                            ))}
                        </TabsContent>

                        <TabsContent value="team" className="mt-4 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {plan.care_team_members?.map((member: any) => (
                                    <Card key={member.id}>
                                        <CardContent className="pt-6 flex items-center gap-4">
                                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                                                <span className="font-semibold text-primary">
                                                    {member.name.charAt(0)}
                                                </span>
                                            </div>
                                            <div>
                                                <h4 className="font-medium">{member.name}</h4>
                                                <p className="text-sm text-muted-foreground">{member.role}</p>
                                                {member.specialization && (
                                                    <p className="text-xs text-muted-foreground">{member.specialization}</p>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    )
}
