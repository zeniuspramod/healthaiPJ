
import { VerificationQueueTable } from "@/components/results/verification-queue-table"

export default function ResultsPage() {
    return (
        <div className="p-8 h-[calc(100vh-64px)]">
            <VerificationQueueTable />
        </div>
    )
}
