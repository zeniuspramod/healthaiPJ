"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Card, CardContent } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { toast } from "sonner"
import { Loader2, Plus, Trash2, Calendar, AlertCircle } from "lucide-react"
import { format } from "date-fns"

interface Doctor {
  id: string
  firstName: string
  lastName: string
}

interface Leave {
  id: string
  date: string
  isAvailable: boolean
  startTime?: string
  endTime?: string
  reason?: string
  notes?: string
}

const LEAVE_REASONS = [
  "Holiday",
  "Sick Leave",
  "Conference",
  "Emergency Leave",
  "Personal Leave",
  "Vacation",
  "Other"
]

export function DoctorLeaveManager({
  doctor,
  open,
  onOpenChange,
}: {
  doctor: Doctor
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [leaves, setLeaves] = useState<Leave[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  
  // Form state
  const [formData, setFormData] = useState({
    date: "",
    isFullDay: true,
    startTime: "09:00",
    endTime: "17:00",
    reason: "Holiday",
    notes: ""
  })

  useEffect(() => {
    if (open && doctor) {
      loadLeaves()
    }
  }, [open, doctor])

  const loadLeaves = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/doctors/${doctor.id}/availability`)
      if (response.ok) {
        const data = await response.json()
        setLeaves(data.availabilities || [])
      }
    } catch (error) {
      console.error("Failed to load leaves:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const addLeave = async () => {
    if (!formData.date) {
      toast.error("Please select a date")
      return
    }

    try {
      const response = await fetch(`/api/doctors/${doctor.id}/availability`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: formData.date,
          isAvailable: false,
          startTime: formData.isFullDay ? null : formData.startTime,
          endTime: formData.isFullDay ? null : formData.endTime,
          reason: formData.reason,
          notes: formData.notes
        }),
      })

      if (!response.ok) throw new Error("Failed to add leave")

      toast.success("Leave added successfully")
      setShowAddForm(false)
      setFormData({
        date: "",
        isFullDay: true,
        startTime: "09:00",
        endTime: "17:00",
        reason: "Holiday",
        notes: ""
      })
      loadLeaves()
    } catch (error) {
      toast.error("Failed to add leave")
      console.error(error)
    }
  }

  const deleteLeave = async (leaveId: string) => {
    try {
      const response = await fetch(`/api/doctors/${doctor.id}/availability/${leaveId}`, {
        method: "DELETE",
      })

      if (!response.ok) throw new Error("Failed to delete leave")

      toast.success("Leave deleted successfully")
      loadLeaves()
    } catch (error) {
      toast.error("Failed to delete leave")
      console.error(error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Manage Leaves & Holidays - Dr. {doctor.firstName} {doctor.lastName}
          </DialogTitle>
          <DialogDescription>
            Block dates when doctor is not available or set custom hours
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Info Card */}
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="pt-4">
                <div className="flex gap-3">
                  <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-900">
                    <p className="font-medium mb-1">Important:</p>
                    <ul className="list-disc list-inside space-y-1 text-blue-800">
                      <li>Full day leave will block all appointments for that date</li>
                      <li>Partial leave will only block specified hours</li>
                      <li>Existing appointments will need to be rescheduled manually</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Add Leave Button */}
            {!showAddForm && (
              <Button onClick={() => setShowAddForm(true)} className="w-full" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Add Leave / Holiday
              </Button>
            )}

            {/* Add Leave Form */}
            {showAddForm && (
              <Card className="border-2 border-[#FF6B35]">
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="date">Date</Label>
                        <Input
                          id="date"
                          type="date"
                          value={formData.date}
                          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                          min={new Date().toISOString().split("T")[0]}
                        />
                      </div>
                      <div>
                        <Label htmlFor="reason">Reason</Label>
                        <select
                          id="reason"
                          value={formData.reason}
                          onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                          className="w-full border rounded px-3 py-2"
                        >
                          {LEAVE_REASONS.map((reason) => (
                            <option key={reason} value={reason}>
                              {reason}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="isFullDay"
                        checked={formData.isFullDay}
                        onChange={(e) => setFormData({ ...formData, isFullDay: e.target.checked })}
                        className="rounded"
                      />
                      <Label htmlFor="isFullDay">Full Day Leave</Label>
                    </div>

                    {!formData.isFullDay && (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="startTime">Start Time</Label>
                          <Input
                            id="startTime"
                            type="time"
                            value={formData.startTime}
                            onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label htmlFor="endTime">End Time</Label>
                          <Input
                            id="endTime"
                            type="time"
                            value={formData.endTime}
                            onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <Label htmlFor="notes">Notes (Optional)</Label>
                      <textarea
                        id="notes"
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="Additional information..."
                        rows={2}
                        className="w-full border rounded px-3 py-2"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setShowAddForm(false)}>
                        Cancel
                      </Button>
                      <Button onClick={addLeave} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                        Add Leave
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Leaves List */}
            <div className="space-y-2">
              <h3 className="font-semibold text-sm text-muted-foreground">Upcoming Leaves & Holidays</h3>
              {leaves.length === 0 ? (
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-center text-muted-foreground">No leaves scheduled</p>
                  </CardContent>
                </Card>
              ) : (
                leaves.map((leave) => (
                  <Card key={leave.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between">
                        <div className="flex gap-3">
                          <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">
                                {format(new Date(leave.date), "EEEE, MMMM d, yyyy")}
                              </p>
                              <Badge variant="secondary">{leave.reason || "Leave"}</Badge>
                            </div>
                            {leave.startTime && leave.endTime ? (
                              <p className="text-sm text-muted-foreground mt-1">
                                Partial: {leave.startTime} - {leave.endTime}
                              </p>
                            ) : (
                              <p className="text-sm text-muted-foreground mt-1">Full Day</p>
                            )}
                            {leave.notes && (
                              <p className="text-sm text-muted-foreground mt-1">{leave.notes}</p>
                            )}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteLeave(leave.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
