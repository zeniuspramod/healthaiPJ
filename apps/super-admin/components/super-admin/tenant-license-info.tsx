"use client"

import { useState } from "react"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Alert,
  AlertDescription,
  Button,
  Input,
  Badge,
  useToast,
} from "@healthai/ui"
import { Loader2, Shield, Info, Edit, Check, X } from "lucide-react"
import useSWR from "swr"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface TenantLicenseInfoProps {
  tenantId: string
}

export function TenantLicenseInfo({ tenantId }: TenantLicenseInfoProps) {
  const { toast } = useToast()
  const [editingLicense, setEditingLicense] = useState<any>(null)
  const [quantity, setQuantity] = useState<number>(1)
  const [isSaving, setIsSaving] = useState(false)

  // Fetch active subscription with licenses for this tenant
  const { data: subscriptionsData, isLoading, error, mutate } = useSWR(
    `/api/subscriptions?tenantId=${tenantId}&status=active`,
    fetcher
  )

  // Get the active subscription (should only be one active at a time)
  const activeSubscription = subscriptionsData?.subscriptions?.[0]
  const licenses = activeSubscription?.licenses || []

  // Handler to start editing a license quantity
  const handleEditQuantity = (license: any) => {
    setEditingLicense(license)
    setQuantity(license.quantity || 1)
  }

  // Handler to save the updated quantity
  const handleSaveQuantity = async () => {
    if (!editingLicense || !activeSubscription) return

    setIsSaving(true)
    try {
      const response = await fetch(
        `/api/subscriptions/${activeSubscription.id}/licenses/${editingLicense.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quantity })
        }
      )

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Failed to update license quantity')
      }

      toast({
        title: 'Success',
        description: 'License quantity updated successfully'
      })

      mutate() // Refresh data
      setEditingLicense(null)
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update quantity',
        variant: 'destructive'
      })
    } finally {
      setIsSaving(false)
    }
  }

  // Handler to cancel editing
  const handleCancelEdit = () => {
    setEditingLicense(null)
    setQuantity(1)
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle className="text-[#1E3A5F]">Licenses</CardTitle>
          <CardDescription>Licenses included in the subscription plan</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <Alert className="mb-4 bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-sm text-blue-900">
            Licenses are managed through subscription plans. To modify licenses, update or change the tenant's subscription plan.
          </AlertDescription>
        </Alert>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-secondary" />
          </div>
        ) : error ? (
          <p className="text-sm text-red-600 text-center py-8">Failed to load licenses</p>
        ) : licenses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {licenses.map((license: any) => {
              // Show quantity editing if license type supports it (metadata) OR if quantity value exists
              const hasQuantity = license.licenseType.hasQuantity || (license.quantity !== null && license.quantity !== undefined)

              return (
                <div
                  key={license.id}
                  className="flex flex-col p-4 border rounded-lg bg-green-50 border-green-200"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="p-2 rounded-lg flex-shrink-0 bg-green-100">
                        <Shield className="h-5 w-5 text-green-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium text-green-900">
                            {license.licenseType.name}
                          </p>
                          {license.licenseType.category && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-green-200 text-green-800">
                              {license.licenseType.category}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {license.licenseType.description && (
                    <p className="text-xs text-muted-foreground mb-2">
                      {license.licenseType.description}
                    </p>
                  )}

                  {/* Quantity display and editing */}
                  {hasQuantity && (
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs font-medium text-green-900">
                        Quantity:
                      </span>
                      {editingLicense?.id === license.id ? (
                        <>
                          <Input
                            type="number"
                            min="1"
                            value={quantity}
                            onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                            className="w-20 h-7 text-xs"
                            disabled={isSaving}
                          />
                          <Button
                            size="sm"
                            onClick={handleSaveQuantity}
                            disabled={isSaving}
                            className="h-7 w-7 p-0 bg-green-600 hover:bg-green-700"
                          >
                            {isSaving ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Check className="h-3 w-3" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleCancelEdit}
                            disabled={isSaving}
                            className="h-7 w-7 p-0"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </>
                      ) : (
                        <>
                          <Badge variant="outline" className="bg-green-100 text-green-800">
                            {license.quantity}
                          </Badge>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEditQuantity(license)}
                            className="h-7 w-7 p-0 hover:bg-green-200"
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                        </>
                      )}
                    </div>
                  )}

                  <div className="mt-2 text-right">
                    <span className="text-xs text-green-700 font-medium">
                      Included in Plan
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-8">
            <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No licenses assigned</p>
            <p className="text-xs text-muted-foreground mt-1">
              {activeSubscription
                ? "This subscription plan does not include any licenses"
                : "No active subscription found. Create a subscription to assign licenses."}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

