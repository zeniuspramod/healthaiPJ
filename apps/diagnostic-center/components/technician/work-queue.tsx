"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from "@healthai/ui"
import { TestTube, Play, FileText, CheckCircle, Clock } from "lucide-react"
import { SampleCollectionModal } from "./sample-collection-modal"
import { ResultEntryModal } from "./result-entry-modal"
import { useQueueUpdates } from "@/lib/socket/use-socket-events"

interface QueueItem {
    id: string
    token: string
    patientName: string
    tests: string[]
    status: 'pending_collection' | 'collected' | 'processing' | 'completed'
    priority: 'normal' | 'urgent'
    waitTime: string
}

export function TechnicianWorkQueue() {
    const [activeTab, setActiveTab] = useState<'collection' | 'processing'>('collection')
    const [items, setItems] = useState<QueueItem[]>([])
    const [loading, setLoading] = useState(true)

    // Initial data fetch
    useEffect(() => {
        const fetchQueue = async () => {
            try {
                // Fetch lab orders based on active tab
                const status = activeTab === 'collection'
                    ? 'pending_collection'
                    : 'collected'

                const res = await fetch(`/api/lab-orders?status=${status}`)
                if (res.ok) {
                    const data = await res.json()
                    const queueItems = (data || []).map((order: any) => ({
                        id: order.id,
                        token: order.orderNumber || 'N/A',
                        patientName: order.patient
                            ? `${order.patient.firstName} ${order.patient.lastName}`
                            : 'Unknown',
                        tests: order.items?.map((item: any) =>
                            item.test?.name || item.package?.name || item.name
                        ) || [],
                        status: order.status,
                        priority: order.priority || 'normal',
                        waitTime: calculateWaitTime(order.createdAt)
                    }))
                    setItems(queueItems)
                }
            } catch (error) {
                console.error('Error fetching lab orders:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchQueue()
    }, [activeTab])

    // Socket.IO real-time updates for lab orders
    useEffect(() => {
        const handleLabOrderUpdate = () => {
            // Refetch when lab order status changes
            const fetchQueue = async () => {
                const status = activeTab === 'collection'
                    ? 'pending_collection'
                    : 'collected'

                const res = await fetch(`/api/lab-orders?status=${status}`)
                if (res.ok) {
                    const data = await res.json()
                    const queueItems = (data || []).map((order: any) => ({
                        id: order.id,
                        token: order.orderNumber || 'N/A',
                        patientName: order.patient
                            ? `${order.patient.firstName} ${order.patient.lastName}`
                            : 'Unknown',
                        tests: order.items?.map((item: any) =>
                            item.test?.name || item.package?.name || item.name
                        ) || [],
                        status: order.status,
                        priority: order.priority || 'normal',
                        waitTime: calculateWaitTime(order.createdAt)
                    }))
                    setItems(queueItems)
                }
            }
            fetchQueue()
        }

        if (typeof window !== 'undefined') {
            const socket = (window as any).socket
            if (socket) {
                socket.on('lab-order:collected', handleLabOrderUpdate)
                socket.on('lab-order:results-entered', handleLabOrderUpdate)
                socket.on('queue:item:added', handleLabOrderUpdate) // Also listen to new registrations

                return () => {
                    socket.off('lab-order:collected', handleLabOrderUpdate)
                    socket.off('lab-order:results-entered', handleLabOrderUpdate)
                    socket.off('queue:item:added', handleLabOrderUpdate)
                }
            }
        }
    }, [activeTab])

    const calculateWaitTime = (createdAt: string) => {
        if (!createdAt) return '0m'
        const diff = Date.now() - new Date(createdAt).getTime()
        const minutes = Math.floor(diff / 60000)
        return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h`
    }

    const filteredItems = items.filter(item =>
        activeTab === 'collection' ? item.status === 'pending_collection' : item.status === 'collected'
    )

    return (
        <Card className="h-full">
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                    <TestTube className="h-5 w-5 text-primary" />
                    Technician Work Queue
                </CardTitle>
                <div className="flex p-1 bg-muted rounded-lg">
                    <button
                        className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'collection' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                        onClick={() => setActiveTab('collection')}
                    >
                        Sample Collection
                    </button>
                    <button
                        className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'processing' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                        onClick={() => setActiveTab('processing')}
                    >
                        Processing / Results
                    </button>
                </div>
            </CardHeader>
            <CardContent>
                {filteredItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                        <CheckCircle className="h-12 w-12 mb-2 opacity-20" />
                        <p>No pending items in {activeTab}</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredItems.map(item => (
                            <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors group">
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg border-2 ${item.priority === 'urgent' ? 'bg-red-50 text-red-600 border-red-200' : 'bg-blue-50 text-blue-600 border-blue-200'}`}>
                                        {item.token}
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-foreground flex items-center gap-2">
                                            {item.patientName}
                                            {item.priority === 'urgent' && <Badge variant="destructive" className="h-5 text-[10px]">URGENT</Badge>}
                                        </h4>
                                        <p className="text-sm text-muted-foreground">
                                            {item.tests.join(', ')}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="text-right text-xs text-muted-foreground hidden sm:block">
                                        <p className="flex items-center gap-1 justify-end"><Clock className="h-3 w-3" /> {item.waitTime} waiting</p>
                                        <p>ID: {item.id}</p>
                                    </div>
                                    <Button size="sm" className="gap-2" asChild>
                                        {activeTab === 'collection' ? (
                                            <SampleCollectionModal trigger={
                                                <button className="flex items-center gap-2 bg-primary text-primary-foreground h-9 px-4 py-2 rounded-md hover:bg-primary/90 text-sm font-medium">
                                                    Collect Sample <Play className="h-3 w-3" />
                                                </button>
                                            } />
                                        ) : (
                                            <ResultEntryModal
                                                trigger={
                                                    <button className="flex items-center gap-2 bg-primary text-primary-foreground h-9 px-4 py-2 rounded-md hover:bg-primary/90 text-sm font-medium">
                                                        Enter Result <FileText className="h-3 w-3" />
                                                    </button>
                                                }
                                                patientName={item.patientName}
                                                tests={item.tests}
                                            />
                                        )}
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
