"use client"

import { CampaignBuilder } from "@/components/campaigns/campaign-builder"
import { CampaignList } from "@/components/campaigns/campaign-list"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Megaphone } from "lucide-react"

export default function CampaignsPage() {
    return (
        <div className="space-y-6 p-8">
            {/* Header */}
            <div>
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Megaphone className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">Patient Campaigns</h1>
                        <p className="text-muted-foreground mt-1">
                            Create and manage patient engagement campaigns
                        </p>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="campaigns" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="campaigns">All Campaigns</TabsTrigger>
                    <TabsTrigger value="create">Create Campaign</TabsTrigger>
                </TabsList>

                <TabsContent value="campaigns" className="space-y-4">
                    <CampaignList />
                </TabsContent>

                <TabsContent value="create" className="space-y-4">
                    <CampaignBuilder />
                </TabsContent>
            </Tabs>
        </div>
    )
}
