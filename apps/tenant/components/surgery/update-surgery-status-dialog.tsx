"use client"

import { useState } from "react"
import { Button } from "@healthai/ui"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { toast } from "sonner"
import { updateSurgery } from "@/lib/hooks/use-surgeries"

interface UpdateSurgeryStatusDialogProps {
  surgery: {
    id: string
    procedure: string
    status: string
    patientName: string
    estimatedDuration: number
  }
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function UpdateSurgeryStatusDialog({
  surgery,
  open,
  onOpenChange,
  onSuccess,
}: UpdateSurgeryStatusDialogProps) {
  const [status, setStatus] = useState(surgery.status)
  const [actualDuration, setActualDuration] = useState("")
  const [postOpNotes, setPostOpNotes] = useState("")
  const [complications, setComplications] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const updateData: any = {
        status: status as "scheduled" | "in-progress" | "completed" | "cancelled",
      }

      // Add timing data if status is in-progress or completed
      if (status === "in-progress") {
        updateData.startTime = new Date().toISOString()
      }

      if (status === "completed") {
        updateData.endTime = new Date().toISOString()
        if (actualDuration) {
          updateData.actualDuration = parseInt(actualDuration)
        }
        if (postOpNotes) {
          updateData.postOpNotes = postOpNotes
        }
        if (complications) {
          updateData.complications = complications
        }
      }

      await updateSurgery(surgery.id, updateData)
      toast.success("Surgery status updated successfully")
      onSuccess?.()
      onOpenChange(false)
      
      // Reset form
      setActualDuration("")
      setPostOpNotes("")
      setComplications("")
    } catch (error) {
      toast.error("Failed to update surgery status")
      console.error(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Update Surgery Status</DialogTitle>
          <DialogDescription>
            Update the status and add results/comments for {surgery.procedure}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Patient</Label>
            <div className="text-sm text-muted-foreground">{surgery.patientName}</div>
          </div>

          <div className="space-y-2">
            <Label>Procedure</Label>
            <div className="text-sm text-muted-foreground">{surgery.procedure}</div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status *</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {status === "completed" && (
            <>
              <div className="space-y-2">
                <Label htmlFor="actualDuration">
                  Actual Duration (minutes)
                  <span className="text-xs text-muted-foreground ml-2">
                    (Estimated: {surgery.estimatedDuration} mins)
                  </span>
                </Label>
                <Input
                  id="actualDuration"
                  type="number"
                  placeholder="Enter actual duration"
                  value={actualDuration}
                  onChange={(e) => setActualDuration(e.target.value)}
                  min="1"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="postOpNotes">Post-Operative Notes</Label>
                <Textarea
                  id="postOpNotes"
                  placeholder="Enter post-operative notes, observations, and outcomes..."
                  value={postOpNotes}
                  onChange={(e) => setPostOpNotes(e.target.value)}
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="complications">Complications (if any)</Label>
                <Textarea
                  id="complications"
                  placeholder="Enter any complications or adverse events..."
                  value={complications}
                  onChange={(e) => setComplications(e.target.value)}
                  rows={3}
                />
              </div>
            </>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Updating..." : "Update Status"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
