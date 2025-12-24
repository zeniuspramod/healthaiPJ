"use client"

import { useState, useEffect } from "react"
import {
    Button,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    Input,
    Label,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    useToast,
} from "@healthai/ui"
import { Loader2, Shield } from "lucide-react"
import { addYears, addMonths, format } from "date-fns"
import useSWR, { mutate as globalMutate } from "swr"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface AssignSubscriptionDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    tenantId: string
    onSuccess: () => void
}

export function AssignSubscriptionDialog({
    open,
    onOpenChange,
    tenantId,
    onSuccess,
}: AssignSubscriptionDialogProps) {
    const { toast } = useToast()
    const [selectedPlanId, setSelectedPlanId] = useState("")
    const [startDate, setStartDate] = useState(format(new Date(), "yyyy-MM-dd"))
    const [endDate, setEndDate] = useState("")
    const [billingCycle, setBillingCycle] = useState("monthly")
    const [autoRenew, setAutoRenew] = useState(true)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Fetch available subscription plans
    const { data: plansData, isLoading: plansLoading } = useSWR(
        open ? '/api/subscription-plans' : null,
        fetcher
    )

    // Auto-set fields when plan is selected
    useEffect(() => {
        if (selectedPlanId && plansData?.plans) {
            const plan = plansData.plans.find((p: any) => p.id === selectedPlanId)
            if (plan) {
                setBillingCycle(plan.billingCycle)

                // Calculate default end date based on billing cycle
                const start = new Date(startDate)
                let end = new Date()
                if (plan.billingCycle === 'monthly') {
                    end = addMonths(start, 1)
                } else if (plan.billingCycle === 'quarterly') {
                    end = addMonths(start, 3)
                } else if (plan.billingCycle === 'annual' || plan.billingCycle === 'annually') {
                    end = addYears(start, 1)
                }
                setEndDate(format(end, "yyyy-MM-dd"))
            }
        }
    }, [selectedPlanId, plansData, startDate])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        // Validate plan selection
        if (!selectedPlanId) {
            toast({
                title: "Validation Error",
                description: "Please select a subscription plan",
                variant: "destructive",
            })
            return
        }

        // Validate dates
        const endDateTime = new Date(endDate)
        const startDateTime = new Date(startDate)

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

            const response = await fetch(`/api/subscriptions`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    tenantId,
                    planId: selectedPlanId,
                    planName: selectedPlan.name,
                    planType: selectedPlan.planType,
                    price: selectedPlan.price,
                    currency: selectedPlan.currency,
                    startDate: startDateTime.toISOString(),
                    endDate: endDateTime.toISOString(),
                    billingCycle,
                    autoRenew,
                    licenses: selectedPlan.licenseTypes?.map((lt: any) => ({
                        licenseTypeId: lt.id,
                        quantity: lt.quantity || 1
                    })) || [],
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error?.message || "Failed to create subscription")
            }

            toast({
                title: "Success",
                description: "Subscription assigned successfully.",
            })

            // Invalidate caches
            await globalMutate(`/api/subscriptions?tenantId=${tenantId}`)
            await globalMutate(`/api/subscriptions?tenantId=${tenantId}&status=active`)

            onSuccess()
            onOpenChange(false)
        } catch (error) {
            console.error("Error creating subscription:", error)
            toast({
                title: "Error",
                description: error instanceof Error ? error.message : "Failed to create subscription",
                variant: "destructive",
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="text-[#1E3A5F]">Add Subscription</DialogTitle>
                    <DialogDescription>
                        Assign a new subscription plan to this tenant
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit}>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="subscriptionPlan">Subscription Plan *</Label>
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

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="startDate">Start Date *</Label>
                                <Input
                                    id="startDate"
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="endDate">End Date *</Label>
                                <Input
                                    id="endDate"
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    required
                                />
                            </div>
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
                                    <SelectItem value="annual">Annual</SelectItem>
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
                                    Assigning...
                                </>
                            ) : (
                                "Add Subscription"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
