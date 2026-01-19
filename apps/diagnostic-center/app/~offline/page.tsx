import { Metadata } from 'next'
import { ReloadButton } from '@/components/offline-button'

export const metadata: Metadata = {
    title: 'Offline | Diagnostic Center',
    description: 'You are currently offline',
}

export default function OfflinePage() {
    return (
        <div className="flex h-screen w-full flex-col items-center justify-center bg-gray-50 p-4">
            <div className="text-center">
                <h1 className="mb-2 text-3xl font-bold text-gray-900">You are offline</h1>
                <p className="mb-6 text-gray-600">
                    Please check your internet connection to continue using the Diagnostic Center.
                </p>
                <ReloadButton />
            </div>
        </div>
    )
}
