'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { SuperAdminLayout } from '@/components/super-admin-layout'
import { SuperAdminAPIKeysSection } from '@/components/super-admin/super-admin-api-keys-section'
import { SuperAdministratorsTab } from '@/components/super-admin/tabs/super-administrators-tab'
import { PasswordManagementTab } from '@/components/super-admin/tabs/password-management-tab'
import { EmailConfigurationTab } from '@/components/super-admin/tabs/email-configuration-tab'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Settings, Key, Users, Lock, Mail } from 'lucide-react'

export default function SettingsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const defaultTab = searchParams.get('tab') || 'super-admins'
  const [activeTab, setActiveTab] = useState(defaultTab)

  // Update URL when tab changes
  const handleTabChange = (tab: string) => {
    setActiveTab(tab)
    const url = new URL(window.location.href)
    url.searchParams.set('tab', tab)
    router.push(url.pathname + url.search, { scroll: false })
  }

  // Update active tab when URL changes
  useEffect(() => {
    const tab = searchParams.get('tab')
    if (tab && tab !== activeTab) {
      setActiveTab(tab)
    }
  }, [searchParams])

  return (
    <SuperAdminLayout>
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
          <TabsList className="grid w-full grid-cols-4">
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
            </TabsTrigger>
            <TabsTrigger value="api-keys" className="flex items-center gap-2">
              <Key className="h-4 w-4" />
              API Keys
            </TabsTrigger>
          </TabsList>

          <TabsContent value="super-admins">
            <SuperAdministratorsTab />
          </TabsContent>

          <TabsContent value="password">
            <PasswordManagementTab />
          </TabsContent>

          <TabsContent value="email">
            <EmailConfigurationTab />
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
    </SuperAdminLayout>
  )
}