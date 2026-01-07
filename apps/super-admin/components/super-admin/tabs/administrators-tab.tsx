"use client"

import { useState } from "react"
import { TenantAdministratorsList } from "@/components/super-admin/tenant-administrators-list"
import { CreateTenantAdminDialog } from "@/components/super-admin/create-tenant-admin-dialog"
import { Button } from "@healthai/ui"
import { UserPlus } from "lucide-react"

interface AdministratorsTabProps {
  tenantId: string
  tenantName: string
  deploymentModel?: string
  country?: string
}

export function AdministratorsTab({ tenantId, tenantName, deploymentModel = "shared", country = "USA" }: AdministratorsTabProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const handleAdminCreated = () => {
    setRefreshKey(prev => prev + 1)
    setIsCreateDialogOpen(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-[#1E3A5F]">Tenant Administrators</h3>
          <p className="text-sm text-muted-foreground">
            Manage administrator accounts for {tenantName}
          </p>
        </div>
        <Button
          onClick={() => setIsCreateDialogOpen(true)}
          className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
        >
          <UserPlus className="h-4 w-4 mr-2" />
          Add Administrator
        </Button>
      </div>

      <TenantAdministratorsList
        tenantId={tenantId}
        tenantName={tenantName}
        refreshKey={refreshKey}
      />

      <CreateTenantAdminDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        tenantId={tenantId}
        tenantName={tenantName}
        deploymentModel={deploymentModel}
        country={country}
        onSuccess={handleAdminCreated}
      />
    </div>
  )
}
