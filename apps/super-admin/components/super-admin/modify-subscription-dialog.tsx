"use client"

import { useState, useEffect } from "react"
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
import { useToast } from "@/components/ui"
import { Loader2, Shield } from "lucide-react"
import { format } from "date-fns"
import useSWR, { mutate as globalMutate } from "swr"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface Subscription {
  id: string
  planName: string
  planId?: string
  status: string
  startDate: string
  endDate: string
  billingCycle: string
  autoRenew: boolean
  tenantId: string
}

interface ModifySubscriptionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  subscription: Subscription | null
  onSuccess: () => void
}

export function ModifySubscriptionDialog({
  open,
  onOpenChange,
  subscription,
  onSuccess,
}: ModifySubscriptionDialogProps) {
  const { toast } = useToast()
  const [selectedPlanId, setSelectedPlanId] = useState("")
  const [endDate, setEndDate] = useState("")
  const [billingCycle, setBillingCycle] = useState("")
  const [autoRenew, setAutoRenew] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch available subscription plans
  const { data: plansData, isLoading: plansLoading } = useSWR(
    open ? '/api/subscription-plans?available=true' : null,
    fetcher
  )

  useEffect(() => {
    if (subscription && open) {
      setSelectedPlanId(subscription.planId || "")
      setEndDate(format(new Date(subscription.endDate), "yyyy-MM-dd"))
      setBillingCycle(subscription.billingCycle)
      setAutoRenew(subscription.autoRenew)
    }
  }, [subscription, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!subscription) return

    // Validate plan selection
    if (!selectedPlanId) {
      toast({
        title: "Validation Error",
        description: "Please select a subscription plan",
        variant: "destructive",
      })
      return
    }

    // Validate end date
    const endDateTime = new Date(endDate)
    const startDateTime = new Date(subscription.startDate)
    
    if (endDateTime <= startDateTime) {
      toast({
        title: "Validation Error",
        description: "End date must be after start date",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
      // Get the selected plan details
      const selectedPlan = plansData?.plans?.find((p: any) => p.id === selectedPlanId)
      
      if (!selectedPlan) {
        throw new Error("Selected plan not found")
      }

      const response = await fetch(`/api/subscriptions/${subscription.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          planId: selectedPlanId,
          planName: selectedPlan.name,
          planType: selectedPlan.planType,
          price: selectedPlan.price,
          currency: selectedPlan.currency,
          endDate: endDateTime.toISOString(),
          billingCycle,
          autoRenew,
          // Include license type IDs from the selected plan
          licenseTypeIds: selectedPlan.licenseTypes?.map((lt: any) => lt.id) || [],
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to update subscription")
      }

      toast({
        title: "Success",
        description: "Subscription plan updated successfully. Licenses have been updated to match the new plan.",
      })

      // Invalidate both subscription and license caches to force refresh
      await globalMutate(`/api/subscriptions?tenantId=${subscription.tenantId}&status=active`)
      await globalMutate(`/api/subscriptions?tenantId=${subscription.tenantId}`)

      onSuccess()
      onOpenChange(false)
    } catch (error) {
      console.error("Error updating subscription:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update subscription",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!subscription) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-[#1E3A5F]">Modify Subscription</DialogTitle>
          <DialogDescription>
            Update subscription details for {subscription.planName}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="subscriptionPlan">Subscription Plan</Label>
              {plansLoading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-5 w-5 animate-spin text-secondary" />
                </div>
              ) : (
                <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
                  <SelectTrigger id="subscriptionPlan">
                    <SelectValue placeholder="Select a subscription plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {plansData?.plans?.map((plan: any) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name} - {plan.currency} {plan.price}/{plan.billingCycle}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <p className="text-xs text-muted-foreground">
                Changing the plan will update the included licenses
              </p>
            </div>

            {selectedPlanId && plansData?.plans && (
              <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
                <p className="text-sm font-medium text-blue-900 mb-2">Included Licenses:</p>
                <div className="space-y-1">
                  {plansData.plans
                    .find((p: any) => p.id === selectedPlanId)
                    ?.licenseTypes?.map((license: any) => (
                      <div key={license.id} className="flex items-center gap-2 text-xs text-blue-800">
                        <Shield className="h-3 w-3" />
                        <span>{license.name}</span>
                        {license.quantity && (
                          <span className="text-blue-600">(Qty: {license.quantity})</span>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
              <p className="text-xs text-muted-foreground">
                Start date: {format(new Date(subscription.startDate), "MMM d, yyyy")}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="billingCycle">Billing Cycle</Label>
              <Select value={billingCycle} onValueChange={setBillingCycle}>
                <SelectTrigger id="billingCycle">
                  <SelectValue placeholder="Select billing cycle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="annually">Annually</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="autoRenew"
                checked={autoRenew}
                onChange={(e) => setAutoRenew(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300"
              />
              <Label htmlFor="autoRenew" className="cursor-pointer">
                Auto-renew subscription
              </Label>
            </div>

            <div className="rounded-lg bg-gray-50 p-3">
              <p className="text-sm text-muted-foreground">
                <strong>Current Status:</strong> {subscription.status}
              </p>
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
              type="submit"
              disabled={isSubmitting}
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Subscription"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

