"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { formatDateTime } from "@/lib/utils/date-utils"
import { Scissors } from "lucide-react"

interface Surgery {
  id: string
  surgeryName: string
  surgeryType: string
  scheduledDate: string
  status: string
  duration?: number | null
  notes?: string | null
  surgeon?: {
    id: string
    firstName: string
    lastName: string
  }
  operationTheater?: {
    id: string
    name: string
    location?: string | null
  }
}

interface SurgeriesTableProps {
  surgeries: Surgery[]
}

export function SurgeriesTable({ surgeries }: SurgeriesTableProps) {
  if (!surgeries || surgeries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scissors className="h-5 w-5" />
            Surgeries
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No surgeries found.</p>
        </CardContent>
      </Card>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800"
      case "in-progress":
        return "bg-yellow-100 text-yellow-800"
      case "completed":
        return "bg-green-100 text-green-800"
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
          <Scissors className="h-5 w-5" />
          Surgeries ({surgeries.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {surgeries.map((surgery) => (
            <div key={surgery.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium">{surgery.surgeryName}</p>
                  <p className="text-xs text-muted-foreground">{surgery.surgeryType}</p>
                </div>
                <Badge className={getStatusColor(surgery.status)}>
                  {surgery.status}
                </Badge>
              </div>
              
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Scheduled:</span>
                  <p>{formatDateTime(surgery.scheduledDate)}</p>
                </div>
                {surgery.duration && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Duration:</span>
                    <p>{surgery.duration} minutes</p>
                  </div>
                )}
              </div>
              
              {surgery.surgeon && (
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Surgeon:</span>
                  <p className="text-sm">
                    Dr. {surgery.surgeon.firstName} {surgery.surgeon.lastName}
                  </p>
                </div>
              )}
              
              {surgery.operationTheater && (
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Theater:</span>
                  <p className="text-sm">
                    {surgery.operationTheater.name}
                    {surgery.operationTheater.location && ` - ${surgery.operationTheater.location}`}
                  </p>
                </div>
              )}
              
              {surgery.notes && (
                <div>
                  <span className="text-xs font-medium text-muted-foreground">Notes:</span>
                  <p className="text-sm">{surgery.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
