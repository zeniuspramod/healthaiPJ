import { Metadata } from "next"
import { DispensingQueue } from "@/components/pharmacy/dispensing-queue"

export const metadata: Metadata = {
    title: "Pharmacy Dispensing",
    description: "Process prescription orders",
}

export default function DispensingPage() {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Prescription Dispensing</h2>
            </div>
            <DispensingQueue />
        </div>
    )
}
