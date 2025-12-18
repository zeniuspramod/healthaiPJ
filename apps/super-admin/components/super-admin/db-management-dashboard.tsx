
"use client"

import { useState } from "react"
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Database, Server, Trash2 } from "lucide-react"
import { SharedDatabaseTab } from "./tabs/shared-database-tab"
import { IsolatedDatabasesTab } from "./tabs/isolated-databases-tab"
import { TenantCleanupDashboard } from "./tenant-cleanup-dashboard"

export function DBManagementDashboard() {
  const [activeTab, setActiveTab] = useState("shared")

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#1E3A5F]">Database Management</h1>
        <p className="text-muted-foreground mt-2">
          Comprehensive database operations for shared and isolated databases
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="shared" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Shared Database
          </TabsTrigger>
          <TabsTrigger value="isolated" className="flex items-center gap-2">
            <Server className="h-4 w-4" />
            Isolated Databases
          </TabsTrigger>
          <TabsTrigger value="cleanup" className="flex items-center gap-2">
            <Trash2 className="h-4 w-4" />
            Cleanup
          </TabsTrigger>
        </TabsList>

        <TabsContent value="shared" className="space-y-6">
          <SharedDatabaseTab />
        </TabsContent>

        <TabsContent value="isolated" className="space-y-6">
          <IsolatedDatabasesTab />
        </TabsContent>

        <TabsContent value="cleanup" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-[#1E3A5F] flex items-center gap-2">
                <Trash2 className="h-5 w-5" />
                Database Cleanup Operations
              </CardTitle>
              <CardDescription>
                Manage cleanup operations for orphaned resources and failed provisioning
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TenantCleanupDashboard />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}