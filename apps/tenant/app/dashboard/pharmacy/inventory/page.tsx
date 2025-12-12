import { Metadata } from "next"
import { InventoryList } from "@/components/pharmacy/inventory-list"

export const metadata: Metadata = {
    title: "Pharmacy Inventory",
    description: "Manage medication inventory and stock",
}

export default function InventoryPage() {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Pharmacy Inventory</h2>
            </div>
            <InventoryList />
        </div>
    )
}
