"use client"

import { useDashboard } from "@/components/dashboard/dashboard-context"
import { Card, CardContent, CardHeader, CardTitle, Badge } from "@healthai/ui"
import { Clock, User, CheckCircle2, PlayCircle, AlertCircle } from "lucide-react"
import { useEffect, useState } from "react"

export function ActiveQueueDisplay() {
    const { activeQueue, loading } = useDashboard()
    const [currentTime, setCurrentTime] = useState(Date.now())

    // Update current time every minute for real-time waiting timers
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(Date.now())
        }, 60000) // Update every minute

        return () => clearInterval(interval)
    }, [])

    const formatWaitingTime = (timestamp: string) => {
        const elapsed = Math.floor((currentTime - new Date(timestamp).getTime()) / 60000)
        if (elapsed < 60) {
            return `${elapsed}m`
        }
        const hours = Math.floor(elapsed / 60)
        const minutes = elapsed % 60
        return `${hours}h ${minutes}m`
    }

    const isWaitingTooLong = (timestamp: string) => {
        const elapsed = Math.floor((currentTime - new Date(timestamp).getTime()) / 60000)
        return elapsed > 30 // Highlight if waiting more than 30 minutes
    }

    if (loading) {
        return (
            <Card className="h-full">
                <CardHeader>
                    <CardTitle className="text-foreground">Active Queue</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center p-8 text-muted-foreground">
                        Loading queue...
                    </div>
                </CardContent>
            </Card>
        )
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case "waiting": return "bg-yellow-100 text-yellow-800 border-yellow-200"
            case "sampling": return "bg-blue-100 text-blue-800 border-blue-200"
            case "processing": return "bg-purple-100 text-purple-800 border-purple-200"
            case "completed": return "bg-green-100 text-green-800 border-green-200"
            case "cancelled": return "bg-red-100 text-red-800 border-red-200"
            default: return "bg-gray-100 text-gray-800 border-gray-200"
        }
    }

    const waitingPatients = activeQueue?.filter((i: any) => i.status === "waiting") || []
    const inProgressPatients = activeQueue?.filter((i: any) => i.status === "sampling" || i.status === "processing") || []

    return (
        <Card className="h-full flex flex-col">
            <CardHeader className="pb-3 border-b">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-foreground flex items-center gap-2">
                        <User className="h-5 w-5 text-primary" />
                        Live Queue
                    </CardTitle>
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                        {activeQueue?.length || 0} Total
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-0">
                {(!activeQueue || activeQueue.length === 0) ? (
                    <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                        <CheckCircle2 className="h-10 w-10 mb-2 opacity-20" />
                        <p>Queue is empty</p>
                    </div>
                ) : (
                    <div className="divide-y">
                        {/* In Progress Section */}
                        {inProgressPatients.length > 0 && (
                            <div className="bg-blue-50/50">
                                <div className="px-4 py-2 text-xs font-semibold text-blue-700 uppercase tracking-wider flex items-center gap-2">
                                    <PlayCircle className="h-3 w-3" /> In Progress
                                </div>
                                {inProgressPatients.map((item: any, index: number) => (
                                    <div key={item.id || index} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold border-2 border-blue-200">
                                                {item.token}
                                            </div>
                                            <div>
                                                <p className="font-semibold text-foreground">{item.patientName}</p>
                                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                                    <Clock className="h-3 w-3" /> {item.timestamp ? formatWaitingTime(item.timestamp) : '0m'} elapsed
                                                </p>
                                            </div>
                                        </div>
                                        <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200">
                                            Serving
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
                                            className={`p-4 flex items-center justify-between hover:bg-muted/50 transition-colors group ${waitingTooLong ? 'bg-orange-50/50 border-l-4 border-l-orange-500' : ''
                                                }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-full bg-muted text-muted-foreground flex items-center justify-center font-bold border border-border group-hover:border-primary/50 group-hover:text-primary transition-colors">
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
                                                <span className={`text-xs font-mono px-2 py-1 rounded ${waitingTooLong ? 'bg-orange-100 text-orange-700' : 'bg-muted'
                                                    }`}>
                                                    {item.tests?.length || 0} tests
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
