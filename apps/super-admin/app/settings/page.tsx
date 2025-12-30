'use client'

import React, { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { SuperAdminLayout } from '@/components/super-admin-layout'
import { SuperAdminAPIKeysSection } from '@/components/super-admin/super-admin-api-keys-section'
import { SuperAdministratorsTab } from '@/components/super-admin/tabs/super-administrators-tab'
import { PasswordManagementTab } from '@/components/super-admin/tabs/password-management-tab'
import { EmailConfigurationTab } from '@/components/super-admin/tabs/email-configuration-tab'
import { PlatformIntegrationsTab } from '@/components/super-admin/tabs/platform-integrations-tab'
import { Tabs, TabsContent, TabsList, TabsTrigger, Card, CardContent, Separator, Badge } from "@healthai/ui"
import { OrganizationSettingsTab } from '@/components/super-admin/tabs/organization-settings-tab'
import { Settings, Key, Users, Lock, Mail, Building2, Package } from 'lucide-react'


const SettingsContent = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const activeTab = searchParams.get('tab') || 'organization'

  // Update URL when tab changes
  const handleTabChange = (tab: string) => {
    if (tab === activeTab) return
    const url = new URL(window.location.href)
    url.searchParams.set('tab', tab)
    router.replace(url.pathname + url.search, { scroll: false })
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="bg-secondary p-2 rounded-lg">
          <Settings className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#1E3A5F]">Settings</h1>
          <p className="text-muted-foreground">
            Manage system-wide configurations and security settings
          </p>
        </div>
      </div>

      <Separator />

      {/* Tabbed Interface */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="organization" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Organization Profile
          </TabsTrigger>
          <TabsTrigger value="super-admins" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Super Administrators
          </TabsTrigger>
          <TabsTrigger value="password" className="flex items-center gap-2">
            <Lock className="h-4 w-4" />
            Password Management
          </TabsTrigger>
          <TabsTrigger value="email" className="flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Email Configuration
            <Badge variant="outline" className="ml-1 text-xs">Legacy</Badge>
          </TabsTrigger>
          <TabsTrigger value="platform-integrations" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Platform Integrations
            <Badge className="ml-1 text-xs bg-green-500">New</Badge>
          </TabsTrigger>
          <TabsTrigger value="api-keys" className="flex items-center gap-2">
            <Key className="h-4 w-4" />
            API Keys
          </TabsTrigger>
        </TabsList>

        <TabsContent value="organization">
          <OrganizationSettingsTab />
        </TabsContent>

        <TabsContent value="super-admins">
          <SuperAdministratorsTab />
        </TabsContent>

        <TabsContent value="password">
          <PasswordManagementTab />
        </TabsContent>

        <TabsContent value="email">
          <EmailConfigurationTab />
        </TabsContent>

        <TabsContent value="platform-integrations">
          <PlatformIntegrationsTab />
        </TabsContent>

        <TabsContent value="api-keys">
          <Card>
            <CardContent className="pt-6">
              <SuperAdminAPIKeysSection />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default function SettingsPage() {
  return (
    <SuperAdminLayout>
      <Suspense fallback={
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin text-secondary rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" role="status">
            <span className="!absolute !-m-px !h-px !w-px !overflow-hidden !whitespace-nowrap !border-0 !p-0 ![clip:rect(0,0,0,0)]">Loading...</span>
          </div>
        </div>
      }>
        <SettingsContent />
      </Suspense>
    </SuperAdminLayout>
  )
}