"use client"

import { VendorManagement } from "@/components/vendors/vendor-management"
import { Building2 } from "lucide-react"

export default function VendorsPage() {
    return (
        <div className="space-y-6 p-8">
            {/* Header */}
            <div>
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">Vendor Management</h1>
                        <p className="text-muted-foreground mt-1">
                            Manage suppliers and vendor relationships
                        </p>
                    </div>
                </div>
            </div>

            {/* Vendor Management Component */}
            <VendorManagement />
        </div>
    )
}
