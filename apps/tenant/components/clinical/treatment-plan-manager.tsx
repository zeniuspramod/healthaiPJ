"use client"

import { useEffect, useState } from "react"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Progress } from "@healthai/ui"
import { CheckCircle2, Circle } from "lucide-react"
import { NewTreatmentPlanDialog } from "@/components/treatment-plans/new-treatment-plan-dialog"
import { TreatmentPlanDetails } from "@/components/clinical/treatment-plan-details"

interface TreatmentGoal {
    id: string
    description: string
    targetDate: string
    status: string
    progress: number
}

interface TreatmentPlan {
    id: string
    diagnosis: string
    startDate: string
    status: string
    treatment_goals: TreatmentGoal[]
}

interface TreatmentPlanManagerProps {
    patientId: string
}

export function TreatmentPlanManager({ patientId }: TreatmentPlanManagerProps) {
    const [plans, setPlans] = useState<TreatmentPlan[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
    const [patients, setPatients] = useState<Array<{
        id: string
        firstName: string
        lastName: string
        mrn: string
    }>>([])
    const [doctors, setDoctors] = useState<Array<{
        id: string
        firstName: string
        lastName: string
    }>>([])
    const [medications, setMedications] = useState<Array<{
        id: string
        name: string
        dosageForm: string
    }>>([])

    useEffect(() => {
        fetchInitialData()
    }, [])

    useEffect(() => {
        if (patientId) {
            fetchPlans()
        }
    }, [patientId])

    const fetchInitialData = async () => {
        try {
            // Fetch patients
            const patientsRes = await fetch('/api/patients?limit=1000')
            if (patientsRes.ok) {
                const response = await patientsRes.json()
                const patientsData = response.data || response
                setPatients(Array.isArray(patientsData) ? patientsData : [])
            }

            // Fetch doctors
            const doctorsRes = await fetch('/api/users?role=doctor')
            if (doctorsRes.ok) {
                const doctorsData = await doctorsRes.json()
                setDoctors(doctorsData)
            }

            // Fetch medications
            const medicationsRes = await fetch('/api/pharmacy/medications?status=in-stock')
            if (medicationsRes.ok) {
                const medicationsData = await medicationsRes.json()
                setMedications(medicationsData)
            }
        } catch (error) {
            console.error("Failed to fetch initial data", error)
        }
    }

    const fetchPlans = async () => {
        if (!patientId) return

        setLoading(true)
        try {
            const res = await fetch(`/api/clinical/plans?patientId=${patientId}`)
            if (res.ok) {
                const data = await res.json()
                setPlans(data.data || data)
            }
        } catch (error) {
            console.error("Failed to fetch treatment plans", error)
        } finally {
            setLoading(false)
        }
    }

    if (selectedPlanId) {
        return (
            <TreatmentPlanDetails
                planId={selectedPlanId}
                onBack={() => setSelectedPlanId(null)}
                onUpdate={() => {
                    fetchPlans()
                    setSelectedPlanId(null)
                }}
            />
        )
    }

    if (loading) {
        return <div>Loading plans...</div>
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">Active Plans</h3>
                <NewTreatmentPlanDialog
                    patients={patients}
                    doctors={doctors}
                    medications={medications}
                    onPlanCreated={fetchPlans}
                />
            </div>

            {plans.map((plan) => (
                <Card
                    key={plan.id}
                    className="cursor-pointer hover:bg-accent/50 transition-colors"
                    onClick={() => setSelectedPlanId(plan.id)}
                >
                    <CardHeader>
                        <div className="flex justify-between items-start">
                            <div>
                                <CardTitle>{plan.diagnosis}</CardTitle>
                                <CardDescription>
                                    Started {new Date(plan.startDate).toLocaleDateString()}
                                </CardDescription>
                            </div>
                            <Badge>{plan.status}</Badge>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <h4 className="text-sm font-semibold">Goals</h4>
                            {plan.treatment_goals?.slice(0, 3).map((goal: any) => (
                                <div key={goal.id} className="space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className="flex items-center">
                                            {goal.status === "achieved" ? (
                                                <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
                                            ) : (
                                                <Circle className="mr-2 h-4 w-4 text-muted-foreground" />
                                            )}
                                            {goal.description}
                                        </span>
                                        <span className="text-muted-foreground">
                                            Target: {new Date(goal.targetDate).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <Progress value={goal.progress} className="h-2" />
                                </div>
                            ))}
                            {(plan.treatment_goals?.length || 0) > 3 && (
                                <p className="text-xs text-muted-foreground text-center">
                                    + {(plan.treatment_goals?.length || 0) - 3} more goals
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            ))}
            {plans.length === 0 && (
                <div className="text-center py-8 text-muted-foreground border rounded-lg border-dashed">
                    No active treatment plans.
                </div>
            )}
        </div>
    )
}
