"use client"

import { SuperAdminLayout } from "@/components/super-admin-layout"
import { DBManagementDashboard } from "@/components/super-admin/db-management-dashboard"
import { withSuperAdminPage } from "@/lib/with-super-admin-page"

function DBManagementPage() {
  return (
    <SuperAdminLayout>
      <DBManagementDashboard />
    </SuperAdminLayout>
  )
}

export default withSuperAdminPage(DBManagementPage)