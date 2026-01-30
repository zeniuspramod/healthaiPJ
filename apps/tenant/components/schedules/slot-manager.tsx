"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Card, CardContent } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { toast } from "sonner"
import { Loader2, Calendar, Clock, Ban, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react"
import { format } from "date-fns"

interface Doctor {
  id: string
  firstName: string
  lastName: string
}

interface Slot {
  id: string
  date: string
  startTime: string
  endTime: string
  status: string
  appointmentId?: string
}

export function SlotManager({
  doctor,
  open,
  onOpenChange,
}: {
  doctor: Doctor
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [selectedDate, setSelectedDate] = useState("")
  const [slots, setSlots] = useState<Slot[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (selectedDate && doctor) {
      loadSlots()
    }
  }, [selectedDate, doctor])

  const loadSlots = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(
        `/api/appointments/slots?doctorId=${doctor.id}&date=${selectedDate}&includeAll=true`
      )
      if (response.ok) {
        const data = await response.json()
        setSlots(data.slots || [])
      }
    } catch (error) {
      console.error("Failed to load slots:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const toggleSlotStatus = async (slotId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === "available" ? "blocked" : "available"
      
      const response = await fetch(`/api/appointments/slots/${slotId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) throw new Error("Failed to update slot")

      toast.success(`Slot ${newStatus === "blocked" ? "blocked" : "unblocked"} successfully`)
      loadSlots()
    } catch (error) {
      toast.error("Failed to update slot")
      console.error(error)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available":
        return "bg-green-100 text-green-800"
      case "booked":
        return "bg-blue-100 text-blue-800"
      case "blocked":
        return "bg-red-100 text-red-800"
      case "buffer":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "available":
        return <CheckCircle2 className="h-4 w-4" />
      case "booked":
        return <Calendar className="h-4 w-4" />
      case "blocked":
        return <Ban className="h-4 w-4" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Manage Slots - Dr. {doctor.firstName} {doctor.lastName}
          </DialogTitle>
          <DialogDescription>
            View and manage individual appointment slots
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Date Selector */}
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-4">
              <div className="flex gap-3 items-center">
                <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0" />
                <div className="flex-1">
                  <Label htmlFor="slotDate" className="text-blue-900 font-medium">
                    Select Date to View Slots
                  </Label>
                  <Input
                    id="slotDate"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    min={new Date().toISOString().split("T")[0]}
                    className="mt-2"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Slots List */}
          {selectedDate && (
            <>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : slots.length === 0 ? (
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-center text-muted-foreground">
                      No slots found for {format(new Date(selectedDate), "MMMM d, yyyy")}
                    </p>
                    <p className="text-center text-sm text-muted-foreground mt-2">
                      Generate slots first using the "Generate Slots" option
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">
                      {format(new Date(selectedDate), "EEEE, MMMM d, yyyy")}
                    </h3>
                    <div className="flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={loadSlots}
                        disabled={isLoading}
                      >
                        <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
                        Refresh
                      </Button>
                      <div className="flex gap-2 text-sm">
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          {slots.filter(s => s.status === "available").length} Available
                        </Badge>
                        <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                          {slots.filter(s => s.status === "booked").length} Booked
                        </Badge>
                        <Badge variant="secondary" className="bg-red-100 text-red-800">
                          {slots.filter(s => s.status === "blocked").length} Blocked
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                    {slots.map((slot) => (
                      <Card
                        key={slot.id}
                        className={`cursor-pointer transition-all hover:shadow-md ${
                          slot.status === "booked" ? "opacity-60" : ""
                        }`}
                        onClick={() => {
                          if (slot.status !== "booked") {
                            toggleSlotStatus(slot.id, slot.status)
                          }
                        }}
                      >
                        <CardContent className="pt-4 pb-4">
                          <div className="flex flex-col items-center gap-2">
                            <Clock className="h-5 w-5 text-muted-foreground" />
                            <p className="font-medium text-sm">
                              {slot.startTime} - {slot.endTime}
                            </p>
                            <Badge
                              variant="secondary"
                              className={`text-xs ${getStatusColor(slot.status)}`}
                            >
                              <span className="flex items-center gap-1">
                                {getStatusIcon(slot.status)}
                                {slot.status}
                              </span>
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  <Card className="bg-amber-50 border-amber-200">
                    <CardContent className="pt-4">
                      <div className="flex gap-3">
                        <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                        <div className="text-sm text-amber-900">
                          <p className="font-medium mb-1">Tip:</p>
                          <p className="text-amber-800">
                            Click on available or blocked slots to toggle their status. Booked slots cannot be modified.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
