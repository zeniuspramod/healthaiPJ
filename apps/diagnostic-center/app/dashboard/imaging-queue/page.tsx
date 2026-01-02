import { ImagingWorkQueue } from "@/components/imaging/imaging-work-queue"

export const metadata = {
    title: 'Imaging Queue | Diagnostic Center',
    description: 'Manage imaging service orders and queue'
}

export default function ImagingQueuePage() {
    return (
        <div className="p-8 h-[calc(100vh-64px)]">
            <ImagingWorkQueue />
        </div>
    )
}
