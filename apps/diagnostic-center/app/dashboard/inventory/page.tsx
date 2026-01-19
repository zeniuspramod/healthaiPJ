"use client"

import { InventoryManagement } from "@/components/inventory/inventory-management"
import { Package2 } from "lucide-react"

export default function InventoryPage() {
    return (
        <div className="space-y-6 p-8">
            {/* Header */}
            <div>
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Package2 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">Inventory Management</h1>
                        <p className="text-muted-foreground mt-1">
                            Manage reagents, consumables, equipment parts, and supplies
                        </p>
                    </div>
                </div>
            </div>

            {/* Inventory Management Component */}
            <InventoryManagement />
        </div>
    )
}
