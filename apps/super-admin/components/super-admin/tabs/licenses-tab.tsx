"use client"

import { TenantSubscriptionInfo } from "@/components/super-admin/tenant-subscription-info"
import { TenantLicenseInfo } from "@/components/super-admin/tenant-license-info"

interface LicensesTabProps {
  tenantId: string
}

export function LicensesTab({ tenantId }: LicensesTabProps) {
  return (
    <div className="space-y-4">
      <TenantSubscriptionInfo tenantId={tenantId} />
      <TenantLicenseInfo tenantId={tenantId} />
    </div>
  )
}
