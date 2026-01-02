"use client"

import { SuperAdminLayout } from "@/components/super-admin-layout"
import { PlatformCampaignList } from "@/components/campaigns/platform-campaign-list"
import { PlatformCampaignBuilder } from "@/components/campaigns/platform-campaign-builder"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Plus, List } from "lucide-react"

export default function CampaignsPage() {
    return (
        <SuperAdminLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Platform Campaigns</h1>
                    <p className="text-muted-foreground mt-2">
                        Manage B2B campaigns for tenant acquisition and engagement
                    </p>
                </div>

                <Tabs defaultValue="list" className="space-y-4">
                    <TabsList>
                        <TabsTrigger value="list" className="flex items-center gap-2">
                            <List className="h-4 w-4" />
                            Campaign List
                        </TabsTrigger>
                        <TabsTrigger value="create" className="flex items-center gap-2">
                            <Plus className="h-4 w-4" />
                            Create Campaign
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="list">
                        <PlatformCampaignList />
                    </TabsContent>

                    <TabsContent value="create">
                        <PlatformCampaignBuilder />
                    </TabsContent>
                </Tabs>
            </div>
        </SuperAdminLayout>
    )
}
