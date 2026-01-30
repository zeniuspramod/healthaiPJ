"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Card, CardContent } from "@healthai/ui"
import { toast } from "sonner"
import { Loader2, Calendar, CheckCircle2 } from "lucide-react"

interface Doctor {
  id: string
  firstName: string
  lastName: string
}

export function SlotGenerator({
  doctor,
  open,
  onOpenChange,
}: {
  doctor: Doctor
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedCount, setGeneratedCount] = useState<number | null>(null)

  const generateSlots = async () => {
    if (!startDate || !endDate) {
      toast.error("Please select both start and end dates")
      return
    }

    setIsGenerating(true)
    setGeneratedCount(null)

    try {
      const response = await fetch("/api/appointments/slots/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: doctor.id,
          startDate,
          endDate,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || "Failed to generate slots")
      }

      const data = await response.json()
      setGeneratedCount(data.count || 0)
      toast.success(`Generated ${data.count} appointment slots`)
    } catch (error: any) {
      toast.error(error.message || "Failed to generate slots")
      console.error(error)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleClose = () => {
    setStartDate("")
    setEndDate("")
    setGeneratedCount(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Generate Appointment Slots</DialogTitle>
          <DialogDescription>
            Create time slots for Dr. {doctor.firstName} {doctor.lastName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {generatedCount === null ? (
            <>
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="pt-6">
                  <div className="flex gap-3">
                    <Calendar className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-blue-900">
                      <p className="font-medium mb-1">How it works:</p>
                      <ul className="list-disc list-inside space-y-1 text-blue-800">
                        <li>Slots are generated based on doctor's schedule</li>
                        <li>Existing slots won't be duplicated</li>
                        <li>Break times are automatically excluded</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    min={new Date().toISOString().split("T")[0]}
                  />
                </div>

                <div>
                  <Label htmlFor="endDate">End Date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    min={startDate || new Date().toISOString().split("T")[0]}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button
                  onClick={generateSlots}
                  disabled={isGenerating || !startDate || !endDate}
                  className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    "Generate Slots"
                  )}
                </Button>
              </div>
            </>
          ) : (
            <>
              <Card className="bg-green-50 border-green-200">
                <CardContent className="pt-6">
                  <div className="flex flex-col items-center text-center gap-4">
                    <CheckCircle2 className="h-12 w-12 text-green-600" />
                    <div>
                      <p className="text-lg font-semibold text-green-900">Success!</p>
                      <p className="text-sm text-green-800 mt-1">
                        Generated <span className="font-bold">{generatedCount}</span> appointment slots
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Button onClick={handleClose} className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                Done
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
