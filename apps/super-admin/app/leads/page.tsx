"use client"

import { SuperAdminLayout } from "@/components/super-admin-layout"
import { PlatformLeadManagement } from "@/components/leads/platform-lead-management"

export default function LeadsPage() {
    return (
        <SuperAdminLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Platform Leads</h1>
                    <p className="text-muted-foreground mt-2">
                        Manage B2B leads and track tenant acquisition pipeline
                    </p>
                </div>

                <PlatformLeadManagement />
            </div>
        </SuperAdminLayout>
    )
}
