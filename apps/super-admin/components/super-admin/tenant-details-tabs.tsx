"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui"
import {
  Building2,
  HardDrive,
  Stethoscope,
  Shield,
  Share2,
  Users,
  Activity,
  Wrench,
} from "lucide-react"
import { OverviewTab } from "./tabs/overview-tab"
import { DatabaseTab } from "./tabs/database-tab"
import { SpecialtiesTab } from "./tabs/specialties-tab"
import { LicensesTab } from "./tabs/licenses-tab"
import { IntegrationsTab } from "./tabs/integrations-tab"
import { AdministratorsTab } from "./tabs/administrators-tab"
import { ActivityTab } from "./tabs/activity-tab"
import { CleanupTab } from "./tabs/cleanup-tab"

interface TenantDetailsTabsProps {
  tenant: any
  onRefresh: () => void
}

export function TenantDetailsTabs({ tenant, onRefresh }: TenantDetailsTabsProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const defaultTab = searchParams.get("tab") || "overview"
  const [activeTab, setActiveTab] = useState(defaultTab)

  // Update URL when tab changes
  const handleTabChange = (tab: string) => {
    setActiveTab(tab)
    const url = new URL(window.location.href)
    url.searchParams.set("tab", tab)
    router.push(url.pathname + url.search, { scroll: false })
  }

  // Update active tab when URL changes
  useEffect(() => {
    const tab = searchParams.get("tab")
    if (tab && tab !== activeTab) {
      setActiveTab(tab)
    }
  }, [searchParams])

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
      <TabsList>
        <TabsTrigger value="overview">
          <Building2 className="h-4 w-4 mr-2" />
          Overview
        </TabsTrigger>
        <TabsTrigger value="database">
          <HardDrive className="h-4 w-4 mr-2" />
          Database
        </TabsTrigger>
        <TabsTrigger value="specialties">
          <Stethoscope className="h-4 w-4 mr-2" />
          Specialties
        </TabsTrigger>
        <TabsTrigger value="licenses">
          <Shield className="h-4 w-4 mr-2" />
          Subscriptions & Licenses
        </TabsTrigger>
        <TabsTrigger value="integrations">
          <Share2 className="h-4 w-4 mr-2" />
          Integrations
        </TabsTrigger>
        <TabsTrigger value="administrators">
          <Users className="h-4 w-4 mr-2" />
          Tenant Administrators
        </TabsTrigger>
        <TabsTrigger value="activity">
          <Activity className="h-4 w-4 mr-2" />
          Activity
        </TabsTrigger>
        <TabsTrigger value="cleanup">
          <Wrench className="h-4 w-4 mr-2" />
          Cleanup
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview">
        <OverviewTab tenant={tenant} onRefresh={onRefresh} />
      </TabsContent>

      <TabsContent value="database">
        <DatabaseTab
          tenantId={tenant.id}
          tenantName={tenant.name}
          deploymentModel={tenant.deploymentModel || "shared"}
          tenant={{
            subdomain: tenant.subdomain,
            subdomainStatus: tenant.subdomainStatus
          }}
        />
      </TabsContent>

      <TabsContent value="specialties">
        <SpecialtiesTab
          tenantId={tenant.id}
          tenantName={tenant.name}
          specialties={tenant.specialties || []}
          onRefresh={onRefresh}
        />
      </TabsContent>

      <TabsContent value="licenses">
        <LicensesTab tenantId={tenant.id} />
      </TabsContent>

      <TabsContent value="integrations">
        <IntegrationsTab tenantId={tenant.id} />
      </TabsContent>

      <TabsContent value="administrators">
        <AdministratorsTab 
          tenantId={tenant.id} 
          tenantName={tenant.name}
          deploymentModel={tenant.deploymentModel || "shared"}
        />
      </TabsContent>

      <TabsContent value="activity">
        <ActivityTab tenantId={tenant.id} />
      </TabsContent>

      <TabsContent value="cleanup">
        <CleanupTab tenantId={tenant.id} tenantName={tenant.name} onRefresh={onRefresh} />
      </TabsContent>
    </Tabs>
  )
}

