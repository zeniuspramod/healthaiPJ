"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui"
import { Loader2, Shield, Info } from "lucide-react"
import useSWR from "swr"
import { Alert, AlertDescription } from "@/components/ui"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface TenantLicenseInfoProps {
  tenantId: string
}

export function TenantLicenseInfo({ tenantId }: TenantLicenseInfoProps) {
  // Fetch active subscription with licenses for this tenant
  const { data: subscriptionsData, isLoading, error } = useSWR(
    `/api/subscriptions?tenantId=${tenantId}&status=active`,
    fetcher
  )

  // Get the active subscription (should only be one active at a time)
  const activeSubscription = subscriptionsData?.subscriptions?.[0]
  const licenses = activeSubscription?.licenses || []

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
              const hasQuantity = license.quantity !== null && license.quantity !== undefined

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
                  
                  {/* Display quantity as read-only */}
                  {hasQuantity && (
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs font-medium text-green-900">
                        Quantity:
                      </span>
                      <span className="text-xs text-green-800 bg-green-100 px-2 py-1 rounded">
                        {license.quantity}
                      </span>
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

