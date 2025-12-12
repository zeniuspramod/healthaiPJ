"use client"

import { useEffect, useState } from "react"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { CheckCircle2, Circle, Plus } from "lucide-react"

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
    goals: TreatmentGoal[]
}

interface TreatmentPlanManagerProps {
    patientId: string
}

export function TreatmentPlanManager({ patientId }: TreatmentPlanManagerProps) {
    const [plans, setPlans] = useState<TreatmentPlan[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (patientId) {
            fetchPlans()
        }
    }, [patientId])

    const fetchPlans = async () => {
        try {
            const res = await fetch(`/api/clinical/plans?patientId=${patientId}`)
            const data = await res.json()
            setPlans(data)
        } catch (error) {
            console.error("Failed to fetch treatment plans", error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return <div>Loading plans...</div>
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">Active Plans</h3>
                <Button size="sm">
                    <Plus className="mr-2 h-4 w-4" /> New Plan
                </Button>
            </div>

            {plans.map((plan) => (
                <Card key={plan.id}>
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
                            {plan.goals.map((goal) => (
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
