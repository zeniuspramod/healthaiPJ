"use client"

import { PurchaseOrderList } from "@/components/purchase-orders/purchase-order-list"
import { ShoppingCart } from "lucide-react"

export default function PurchaseOrdersPage() {
    return (
        <div className="space-y-6 p-8">
            {/* Header */}
            <div>
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <ShoppingCart className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">Purchase Orders</h1>
                        <p className="text-muted-foreground mt-1">
                            Manage purchase orders and goods receipt notes
                        </p>
                    </div>
                </div>
            </div>

            {/* Purchase Order List Component */}
            <PurchaseOrderList />
        </div>
    )
}
