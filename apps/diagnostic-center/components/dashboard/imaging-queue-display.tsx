"use client"

import { Card, CardContent, CardHeader, CardTitle, Badge } from "@healthai/ui"
import { Clock, User, CheckCircle2, PlayCircle, AlertCircle, Camera } from "lucide-react"
import { useEffect, useState } from "react"

export function ImagingQueueDisplay() {
    const [imagingQueue, setImagingQueue] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [currentTime, setCurrentTime] = useState(Date.now())

    useEffect(() => {
        fetchImagingQueue()

        // Real-time updates via Socket.IO
        const handleQueueUpdate = () => {
            fetchImagingQueue()
        }

        if (typeof window !== 'undefined') {
            const socket = (window as any).socket
            if (socket) {
                socket.on('imaging-order:created', handleQueueUpdate)
                socket.on('imaging-order:started', handleQueueUpdate)
                socket.on('imaging-order:completed', handleQueueUpdate)
                socket.on('queue:item:added', handleQueueUpdate)

                return () => {
                    socket.off('imaging-order:created', handleQueueUpdate)
                    socket.off('imaging-order:started', handleQueueUpdate)
                    socket.off('imaging-order:completed', handleQueueUpdate)
                    socket.off('queue:item:added', handleQueueUpdate)
                }
            }
        }

        // Fallback: Poll every 30 seconds
        const interval = setInterval(fetchImagingQueue, 30000)

        // Update timer every minute
        const timerInterval = setInterval(() => {
            setCurrentTime(Date.now())
        }, 60000)

        return () => {
            clearInterval(interval)
            clearInterval(timerInterval)
        }
    }, [])

    const fetchImagingQueue = async () => {
        try {
            const res = await fetch('/api/imaging-queue')
            if (res.ok) {
                const data = await res.json()
                setImagingQueue(data.queue || [])
            }
        } catch (error) {
            console.error('Error fetching imaging queue:', error)
        } finally {
            setLoading(false)
        }
    }

    const formatWaitingTime = (timestamp: string) => {
        const elapsed = Math.floor((currentTime - new Date(timestamp).getTime()) / 60000)
        if (elapsed < 60) return `${elapsed}m`
        const hours = Math.floor(elapsed / 60)
        const minutes = elapsed % 60
        return `${hours}h ${minutes}m`
    }

    const isWaitingTooLong = (timestamp: string) => {
        const elapsed = Math.floor((currentTime - new Date(timestamp).getTime()) / 60000)
        return elapsed > 30
    }

    if (loading) {
        return (
            <Card className="h-full">
                <CardHeader>
                    <CardTitle className="text-foreground">Imaging Queue</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center p-8 text-muted-foreground">
                        Loading queue...
                    </div>
                </CardContent>
            </Card>
        )
    }

    const waitingPatients = imagingQueue.filter(i => i.status === "scheduled")
    const inProgressPatients = imagingQueue.filter(i => i.status === "in_progress")

    return (
        <Card className="h-full flex flex-col">
            <CardHeader className="pb-3 border-b">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-foreground flex items-center gap-2">
                        <Camera className="h-5 w-5 text-purple-600" />
                        Imaging Queue
                    </CardTitle>
                    <Badge variant="outline" className="bg-purple-100 text-purple-700 border-purple-200">
                        {imagingQueue.length} Total
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-0">
                {imagingQueue.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                        <CheckCircle2 className="h-10 w-10 mb-2 opacity-20" />
                        <p>Queue is empty</p>
                    </div>
                ) : (
                    <div className="divide-y">
                        {/* In Progress Section */}
                        {inProgressPatients.length > 0 && (
                            <div className="bg-purple-50/50">
                                <div className="px-4 py-2 text-xs font-semibold text-purple-700 uppercase tracking-wider flex items-center gap-2">
                                    <PlayCircle className="h-3 w-3" /> In Progress
                                </div>
                                {inProgressPatients.map((item: any, index: number) => (
                                    <div key={item.id || index} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold border-2 border-purple-200">
                                                {item.token}
                                            </div>
                                            <div>
                                                <p className="font-semibold text-foreground">{item.patientName}</p>
                                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                                    <Clock className="h-3 w-3" /> {item.timestamp ? formatWaitingTime(item.timestamp) : '0m'} elapsed
                                                </p>
                                            </div>
                                        </div>
                                        <Badge variant="outline" className="bg-purple-100 text-purple-800 border-purple-200">
                                            Scanning
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Waiting Section */}
                        {waitingPatients.length > 0 && (
                            <div>
                                <div className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-muted/30">
                                    Waiting
                                </div>
                                {waitingPatients.map((item: any) => {
                                    const waitingTooLong = item.timestamp && isWaitingTooLong(item.timestamp)
                                    return (
                                        <div
                                            key={item.id}
                                            className={`p-4 flex items-center justify-between hover:bg-muted/50 transition-colors group ${waitingTooLong ? 'bg-orange-50/50 border-l-4 border-l-orange-500' : ''}`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-full bg-muted text-muted-foreground flex items-center justify-center font-bold border border-border group-hover:border-purple-500 group-hover:text-purple-600 transition-colors">
                                                    {item.token}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-foreground">{item.patientName}</p>
                                                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                                                        <Clock className="h-3 w-3" />
                                                        {item.timestamp ? formatWaitingTime(item.timestamp) : '0m'} waiting
                                                        {waitingTooLong && (
                                                            <AlertCircle className="h-3 w-3 text-orange-600 ml-1" />
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <span className={`text-xs font-mono px-2 py-1 rounded ${waitingTooLong ? 'bg-orange-100 text-orange-700' : 'bg-muted'}`}>
                                                    {item.services?.length || 0} scans
                                                </span>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
