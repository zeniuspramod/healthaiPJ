"use client"

import { useState } from "react"
import { Button } from "@/components/ui"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui"
import { Input } from "@/components/ui"
import { Label } from "@/components/ui"
import { Textarea } from "@/components/ui"
import { Calendar } from "@/components/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui"
import { Loader2, AlertCircle, Calendar as CalendarIcon } from "lucide-react"
import { useToast } from "@/components/ui"
import { format } from "date-fns"
import { cn } from "@/lib/utils"

interface TemplateDeprecationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  template: {
    id: string
    name: string
    _count?: {
      assignments: number
    }
  }
  onSuccess: () => void
}

export function TemplateDeprecationDialog({
  open,
  onOpenChange,
  template,
  onSuccess,
}: TemplateDeprecationDialogProps) {
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [confirmed, setConfirmed] = useState(false)

  // Form state
  const [reason, setReason] = useState("")
  const [recommendedAlternative, setRecommendedAlternative] = useState("")
  const [endOfLifeDate, setEndOfLifeDate] = useState<Date | undefined>(undefined)

  const handleSubmit = async () => {
    // Validation
    if (!reason) {
      toast({
        title: "Validation Error",
        description: "Deprecation reason is required",
        variant: "destructive",
      })
      return
    }

    if (!confirmed) {
      toast({
        title: "Confirmation Required",
        description: "Please confirm that you want to deprecate this template",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)

      const response = await fetch(
        `/api/integration-templates/${template.id}/deprecate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            deprecationReason: reason,
            recommendedAlternative: recommendedAlternative || undefined,
            endOfLifeDate: endOfLifeDate ? endOfLifeDate.toISOString() : undefined,
          }),
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to deprecate template")
      }

      toast({
        title: "Success",
        description: "Template deprecated successfully",
      })

      onSuccess()
      onOpenChange(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to deprecate template",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-red-600">Deprecate Integration Template</DialogTitle>
          <DialogDescription>
            Mark this template as deprecated to prevent new assignments while maintaining existing
            instances
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Warning */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="font-semibold text-red-900 mb-2">
                  You are about to deprecate "{template.name}"
                </h3>
                <ul className="text-sm text-red-700 space-y-1 list-disc list-inside">
                  <li>New assignments to tenants will be prevented</li>
                  <li>
                    Existing instances will continue to work (
                    {template._count?.assignments || 0} tenant
                    {template._count?.assignments !== 1 ? "s" : ""} currently assigned)
                  </li>
                  <li>Tenants will see a deprecation warning</li>
                  <li>This action can be reversed by a super admin if needed</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Deprecation Details */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reason">
                Deprecation Reason <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Explain why this template is being deprecated..."
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                This will be shown to tenants using this integration
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="alternative">Recommended Alternative (Optional)</Label>
              <Input
                id="alternative"
                value={recommendedAlternative}
                onChange={(e) => setRecommendedAlternative(e.target.value)}
                placeholder="e.g., OpenAI GPT-4 Turbo"
              />
              <p className="text-xs text-muted-foreground">
                Suggest an alternative template for tenants to migrate to
              </p>
            </div>

            <div className="space-y-2">
              <Label>End of Life Date (Optional)</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !endOfLifeDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endOfLifeDate ? format(endOfLifeDate, "PPP") : "Select a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endOfLifeDate}
                    onSelect={setEndOfLifeDate}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <p className="text-xs text-muted-foreground">
                When this template will stop working completely (notifications will be sent)
              </p>
            </div>
          </div>

          {/* Confirmation */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="confirm"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-1"
              />
              <label htmlFor="confirm" className="text-sm cursor-pointer">
                <span className="font-semibold">I understand the consequences</span>
                <p className="text-muted-foreground mt-1">
                  I confirm that I want to deprecate this template. Existing tenant instances will
                  continue to work, but no new assignments can be made.
                </p>
              </label>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || !confirmed}
            className="bg-red-600 hover:bg-red-700"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Deprecate Template
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

