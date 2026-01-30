"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { formatDateTime } from "@/lib/utils/date-utils"
import { ClipboardList } from "lucide-react"

interface TreatmentPlan {
  id: string
  diagnosis: string
  goals?: string
  medications?: string
  procedures?: string
  followUp?: string
  startDate: string
  endDate?: string | null
  status: string
  doctor?: {
    id: string
    firstName: string
    lastName: string
  }
}

interface TreatmentPlansTableProps {
  treatmentPlans: TreatmentPlan[]
}

export function TreatmentPlansTable({ treatmentPlans }: TreatmentPlansTableProps) {
  if (!treatmentPlans || treatmentPlans.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5" />
            Treatment Plans
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No treatment plans found.</p>
        </CardContent>
      </Card>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800"
      case "completed":
        return "bg-blue-100 text-blue-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5" />
          Treatment Plans ({treatmentPlans.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {treatmentPlans.map((plan) => (
            <div key={plan.id} className="border rounded-lg p-4 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium">{plan.diagnosis}</p>
                  {plan.doctor && (
                    <p className="text-xs text-muted-foreground">
                      Dr. {plan.doctor.firstName} {plan.doctor.lastName}
                    </p>
                  )}
                </div>
                <Badge className={getStatusColor(plan.status)}>
                  {plan.status}
                </Badge>
              </div>
              
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Start Date:</span>
                  <p>{formatDateTime(plan.startDate)}</p>
                </div>
                {plan.endDate && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">End Date:</span>
                    <p>{formatDateTime(plan.endDate)}</p>
                  </div>
                )}
              </div>
              
              {plan.goals && (
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Goals:</span>
                  <p className="text-sm">{plan.goals}</p>
                </div>
              )}
              
              {plan.medications && (
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Medications:</span>
                  <p className="text-sm">{plan.medications}</p>
                </div>
              )}
              
              {plan.procedures && (
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Procedures:</span>
                  <p className="text-sm">{plan.procedures}</p>
                </div>
              )}
              
              {plan.followUp && (
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Follow-up:</span>
                  <p className="text-sm">{plan.followUp}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
