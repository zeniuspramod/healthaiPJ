"use client"

import { SuperAdminLayout } from "@/components/super-admin-layout"
import { TenantCleanupDashboard } from "@/components/super-admin/tenant-cleanup-dashboard"
import { withSuperAdminPage } from "@/lib/with-super-admin-page"

function CleanupDashboardPage() {
  return (
    <SuperAdminLayout>
      <TenantCleanupDashboard />
    </SuperAdminLayout>
  )
}

export default withSuperAdminPage(CleanupDashboardPage)