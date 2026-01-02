"use client"

import { LeadManagement } from "@/components/leads/lead-management"
import { UserCheck } from "lucide-react"

export default function LeadsPage() {
    return (
        <div className="space-y-6 p-8">
            {/* Header */}
            <div>
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <UserCheck className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">Patient Leads</h1>
                        <p className="text-muted-foreground mt-1">
                            Manage and track patient leads and inquiries
                        </p>
                    </div>
                </div>
            </div>

            {/* Lead Management Component */}
            <LeadManagement />
        </div>
    )
}
