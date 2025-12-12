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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import { Loader2, Calendar } from "lucide-react"
import { useToast } from "@/components/ui"
import { format, addDays } from "date-fns"

interface RenewSubscriptionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  subscription: {
    id: string
    planName: string
    endDate: string
    tenant: {
      name: string
    }
  } | null
}

export function RenewSubscriptionDialog({ 
  open, 
  onOpenChange, 
  onSuccess,
  subscription 
}: RenewSubscriptionDialogProps) {
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [renewalPeriod, setRenewalPeriod] = useState("30")
  const [customDays, setCustomDays] = useState("")

  const getDurationDays = () => {
    if (renewalPeriod === "custom") {
      return parseInt(customDays) || 0
    }
    return parseInt(renewalPeriod)
  }

  const getNewEndDate = () => {
    if (!subscription) return null
    const currentEndDate = new Date(subscription.endDate)
    const durationDays = getDurationDays()
    return addDays(currentEndDate, durationDays)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!subscription) return

    const durationDays = getDurationDays()
    if (durationDays <= 0) {
      toast({
        title: "Invalid duration",
        description: "Please enter a valid number of days",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/subscriptions/${subscription.id}/renew`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ durationDays }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to renew subscription")
      }

      toast({
        title: "Subscription renewed",
        description: `Subscription extended by ${durationDays} days`,
      })

      // Reset form
      setRenewalPeriod("30")
      setCustomDays("")

      onSuccess()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to renew subscription",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!subscription) return null

  const newEndDate = getNewEndDate()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Renew Subscription</DialogTitle>
          <DialogDescription>
            Extend the subscription period for {subscription.tenant.name}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            {/* Current Subscription Info */}
            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Plan:</span>
                <span className="font-medium">{subscription.planName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Current End Date:</span>
                <span className="font-medium">
                  {format(new Date(subscription.endDate), "MMM d, yyyy")}
                </span>
              </div>
            </div>

            {/* Renewal Period Selection */}
            <div className="space-y-2">
              <Label htmlFor="renewalPeriod">Renewal Period</Label>
              <Select
                value={renewalPeriod}
                onValueChange={setRenewalPeriod}
              >
                <SelectTrigger id="renewalPeriod">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">1 Month (30 days)</SelectItem>
                  <SelectItem value="90">3 Months (90 days)</SelectItem>
                  <SelectItem value="180">6 Months (180 days)</SelectItem>
                  <SelectItem value="365">1 Year (365 days)</SelectItem>
                  <SelectItem value="custom">Custom Duration</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Custom Days Input */}
            {renewalPeriod === "custom" && (
              <div className="space-y-2">
                <Label htmlFor="customDays">Number of Days</Label>
                <Input
                  id="customDays"
                  type="number"
                  min="1"
                  value={customDays}
                  onChange={(e) => setCustomDays(e.target.value)}
                  placeholder="Enter number of days"
                  required
                />
              </div>
            )}

            {/* New End Date Preview */}
            {newEndDate && getDurationDays() > 0 && (
              <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                <div className="flex items-center gap-2 text-green-800">
                  <Calendar className="h-4 w-4" />
                  <span className="text-sm font-medium">New End Date:</span>
                </div>
                <p className="text-lg font-semibold text-green-900 mt-1">
                  {format(newEndDate, "MMMM d, yyyy")}
                </p>
                <p className="text-xs text-green-700 mt-1">
                  Extended by {getDurationDays()} days
                </p>
              </div>
            )}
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
              type="submit"
              disabled={isSubmitting || getDurationDays() <= 0}
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Renewing...
                </>
              ) : (
                "Renew Subscription"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

