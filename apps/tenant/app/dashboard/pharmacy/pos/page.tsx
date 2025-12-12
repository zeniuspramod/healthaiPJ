import { Metadata } from "next"
import { POSInterface } from "@/components/pharmacy/pos-interface"

export const metadata: Metadata = {
    title: "Pharmacy POS",
    description: "Point of Sale for Pharmacy",
}

export default function POSPage() {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Point of Sale</h2>
            </div>
            <POSInterface />
        </div>
    )
}
