"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, Badge, Button } from "@healthai/ui"
import { Microscope, FileCheck, Clock, AlertTriangle } from "lucide-react"
import { VerificationModal } from "./verification-modal"
import { useVerificationUpdates } from "@/lib/socket/use-socket-events"
import { toast } from "sonner"

interface ResultItem {
    id: string
    reportNumber: string
    patientName: string
    tests: string[]
    status: 'pending_verification' | 'verified'
    priority: 'normal' | 'urgent'
    submittedBy: string
    submittedAt: string
    hasCriticalValues: boolean
}

export function VerificationQueue() {
    const [items, setItems] = useState<ResultItem[]>([])
    const [loading, setLoading] = useState(true)

    // Initial data fetch
    useEffect(() => {
        const fetchQueue = async () => {
            try {
                const res = await fetch('/api/results/verification-queue')
                if (res.ok) {
                    const data = await res.json()
                    setItems(data)
                }
            } catch (error) {
                console.error('Error fetching verification queue:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchQueue()
    }, [])

    // Socket.IO real-time updates (replaces polling!)
    useVerificationUpdates(
        (data) => setItems(prev => [...prev, data.result as ResultItem]),
        (data) => setItems(prev => prev.filter(i => i.id !== data.resultId)),
        (data) => {
            toast.error('🚨 Critical Value Alert', {
                description: `${data.result.patientName} - Critical values detected`,
                duration: 10000
            })
        }
    )

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Verification Queue</h2>
                    <p className="text-muted-foreground">Review and sign pending lab reports</p>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Auto-refresh in 25s</span>
                    <Button variant="outline" size="sm">Refresh Now</Button>
                </div>
            </div>

            <div className="grid gap-4">
                {items.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                            <Microscope className="h-12 w-12 mb-4 opacity-20" />
                            <p>No reports pending verification</p>
                        </CardContent>
                    </Card>
                ) : (
                    items.map(item => (
                        <Card key={item.id} className="hover:bg-muted/30 transition-colors border-l-4 border-l-primary/50">
                            <CardContent className="p-6 flex items-center justify-between">
                                <div className="flex items-start gap-4">
                                    <div className={`p-3 rounded-full ${item.hasCriticalValues ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                                        <FileCheck className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className="font-semibold text-lg">{item.patientName}</h3>
                                            <Badge variant="outline">{item.reportNumber}</Badge>
                                            {item.priority === 'urgent' && <Badge variant="destructive" className="text-[10px]">URGENT</Badge>}
                                        </div>
                                        <p className="text-sm font-medium mb-1">{item.tests.join(', ')}</p>
                                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                            <span className="flex items-center gap-1"><UserIcon className="h-3 w-3" /> {item.submittedBy}</span>
                                            <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {item.submittedAt}</span>
                                        </div>
                                        {item.hasCriticalValues && (
                                            <div className="flex items-center gap-1 text-red-600 text-xs font-semibold mt-2">
                                                <AlertTriangle className="h-3 w-3" />
                                                Contains Critical Values
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <VerificationModal
                                        reportId={item.reportNumber}
                                        patientName={item.patientName}
                                        hasCritical={item.hasCriticalValues}
                                        trigger={
                                            <Button>
                                                Review & Sign
                                            </Button>
                                        }
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    )
}

function UserIcon({ className }: { className?: string }) {
    return (
        <svg
            className={className}
            // eslint-disable-next-line no-restricted-syntax
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
        </svg>
    )
}
