"use client"

import { useState } from "react"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Badge,
  Button,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  useToast,
} from "@healthai/ui"
import { Loader2, Calendar, CreditCard, Edit, XCircle, Plus } from "lucide-react"
import useSWR from "swr"
import { format } from "date-fns"
import { ModifySubscriptionDialog } from "./modify-subscription-dialog"
import { AssignSubscriptionDialog } from "./assign-subscription-dialog"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface TenantSubscriptionInfoProps {
  tenantId: string
}

export function TenantSubscriptionInfo({ tenantId }: TenantSubscriptionInfoProps) {
  const { toast } = useToast()
  const [modifyingSubscription, setModifyingSubscription] = useState<any>(null)
  const [deactivatingSubscription, setDeactivatingSubscription] = useState<any>(null)
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false)
  const [isDeactivating, setIsDeactivating] = useState(false)
  const { data: subscriptions, isLoading, error, mutate } = useSWR(
    `/api/subscriptions?tenantId=${tenantId}`,
    fetcher
  )

  const handleDeactivate = async () => {
    if (!deactivatingSubscription) return

    setIsDeactivating(true)
    try {
      const response = await fetch(`/api/subscriptions/${deactivatingSubscription.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "cancelled",
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to deactivate subscription")
      }

      toast({
        title: "Success",
        description: "Subscription deactivated successfully.",
      })

      mutate()
      setDeactivatingSubscription(null)
    } catch (error) {
      console.error("Error deactivating subscription:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to deactivate subscription",
        variant: "destructive",
      })
    } finally {
      setIsDeactivating(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { className: string }> = {
      active: { className: "bg-green-100 text-green-800" },
      trial: { className: "bg-yellow-100 text-yellow-800" },
      expired: { className: "bg-red-100 text-red-800" },
      cancelled: { className: "bg-gray-100 text-gray-800" },
    }
    const config = variants[status] || variants.active
    return (
      <Badge variant="outline" className={config.className}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle className="text-[#1E3A5F]">Subscriptions</CardTitle>
          <CardDescription>Active and historical subscriptions</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-secondary" />
          </div>
        ) : error ? (
          <p className="text-sm text-red-600 text-center py-8">Failed to load subscriptions</p>
        ) : subscriptions && subscriptions.subscriptions && subscriptions.subscriptions.length > 0 ? (
          <div className="space-y-4">
            {subscriptions.subscriptions.map((subscription: any) => (
              <div
                key={subscription.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex items-center gap-4">
                  <div className="bg-purple-100 p-2 rounded-lg">
                    <CreditCard className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-[#1E3A5F]">{subscription.planName}</p>
                      {getStatusBadge(subscription.status)}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {format(new Date(subscription.startDate), "MMM d, yyyy")} -{" "}
                        {format(new Date(subscription.endDate), "MMM d, yyyy")}
                      </div>
                      <span>•</span>
                      <span>{subscription.billingCycle}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setModifyingSubscription(subscription)}
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Modify
                  </Button>
                  {subscription.status === "active" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDeactivatingSubscription(subscription)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <XCircle className="h-4 w-4 mr-1" />
                      Deactivate
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No subscriptions found</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">Create a subscription to get started</p>
            <Button
              onClick={() => setIsAssignDialogOpen(true)}
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Subscription
            </Button>
          </div>
        )}
      </CardContent>

      <ModifySubscriptionDialog
        open={!!modifyingSubscription}
        onOpenChange={(open: boolean) => !open && setModifyingSubscription(null)}
        subscription={modifyingSubscription}
        onSuccess={() => {
          mutate()
          setModifyingSubscription(null)
        }}
      />

      <AssignSubscriptionDialog
        open={isAssignDialogOpen}
        onOpenChange={setIsAssignDialogOpen}
        tenantId={tenantId}
        onSuccess={() => {
          mutate()
          setIsAssignDialogOpen(false)
        }}
      />

      <AlertDialog
        open={!!deactivatingSubscription}
        onOpenChange={(open: boolean) => !open && setDeactivatingSubscription(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate Subscription</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to deactivate the subscription "{deactivatingSubscription?.planName}"?
              <br />
              <br />
              This will change the subscription status to cancelled and may affect the tenant's access to licensed features.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeactivating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivate}
              disabled={isDeactivating}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeactivating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deactivating...
                </>
              ) : (
                "Deactivate"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

