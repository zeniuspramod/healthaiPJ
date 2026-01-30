"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Switch } from "@healthai/ui"
import { Card, CardContent } from "@healthai/ui"
import { toast } from "sonner"
import { Loader2, Plus, Trash2 } from "lucide-react"

interface Doctor {
  id: string
  firstName: string
  lastName: string
}

interface Schedule {
  dayOfWeek: number
  startTime: string
  endTime: string
  breakStartTime?: string
  breakEndTime?: string
  slotDuration: number
  bufferTime: number
  isActive: boolean
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

export function DoctorScheduleManager({
  doctor,
  open,
  onOpenChange,
}: {
  doctor: Doctor
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (open && doctor) {
      loadSchedule()
    }
  }, [open, doctor])

  const loadSchedule = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/doctors/${doctor.id}/schedule`)
      if (response.ok) {
        const data = await response.json()
        setSchedules(data.schedules || [])
      }
    } catch (error) {
      console.error("Failed to load schedule:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const addDay = () => {
    setSchedules([
      ...schedules,
      {
        dayOfWeek: 1,
        startTime: "09:00",
        endTime: "17:00",
        breakStartTime: "12:00",
        breakEndTime: "13:00",
        slotDuration: 30,
        bufferTime: 5,
        isActive: true,
      },
    ])
  }

  const removeDay = (index: number) => {
    setSchedules(schedules.filter((_, i) => i !== index))
  }

  const updateSchedule = (index: number, field: keyof Schedule, value: any) => {
    const updated = [...schedules]
    updated[index] = { ...updated[index], [field]: value }
    setSchedules(updated)
  }

  const toggleScheduleActive = async (index: number) => {
    const schedule = schedules[index]
    updateSchedule(index, "isActive", !schedule.isActive)
  }

  const saveSchedule = async () => {
    setIsSaving(true)
    try {
      const response = await fetch(`/api/doctors/${doctor.id}/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schedules }),
      })

      if (!response.ok) throw new Error("Failed to save schedule")

      toast.success("Schedule saved successfully")
      onOpenChange(false)
    } catch (error) {
      toast.error("Failed to save schedule")
      console.error(error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Manage Schedule - Dr. {doctor.firstName} {doctor.lastName}
          </DialogTitle>
          <DialogDescription>Set working hours for each day of the week</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {schedules.map((schedule, index) => (
              <Card key={index}>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <Label>Day</Label>
                        <select
                          value={schedule.dayOfWeek}
                          onChange={(e) => updateSchedule(index, "dayOfWeek", parseInt(e.target.value))}
                          className="border rounded px-3 py-2"
                        >
                          {DAYS.map((day, i) => (
                            <option key={i} value={i}>
                              {day}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={schedule.isActive}
                            onCheckedChange={(checked) => updateSchedule(index, "isActive", checked)}
                          />
                          <Label>Active</Label>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => removeDay(index)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <Label>Start Time</Label>
                        <Input
                          type="time"
                          value={schedule.startTime}
                          onChange={(e) => updateSchedule(index, "startTime", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>End Time</Label>
                        <Input
                          type="time"
                          value={schedule.endTime}
                          onChange={(e) => updateSchedule(index, "endTime", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Break Start</Label>
                        <Input
                          type="time"
                          value={schedule.breakStartTime || ""}
                          onChange={(e) => updateSchedule(index, "breakStartTime", e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Break End</Label>
                        <Input
                          type="time"
                          value={schedule.breakEndTime || ""}
                          onChange={(e) => updateSchedule(index, "breakEndTime", e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Slot Duration (minutes)</Label>
                        <Input
                          type="number"
                          value={schedule.slotDuration}
                          onChange={(e) => updateSchedule(index, "slotDuration", parseInt(e.target.value))}
                          min={15}
                          step={15}
                        />
                      </div>
                      <div>
                        <Label>Buffer Time (minutes)</Label>
                        <Input
                          type="number"
                          value={schedule.bufferTime}
                          onChange={(e) => updateSchedule(index, "bufferTime", parseInt(e.target.value))}
                          min={0}
                          step={5}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            <Button variant="outline" onClick={addDay} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Add Day
            </Button>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={saveSchedule} disabled={isSaving} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Schedule"
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
