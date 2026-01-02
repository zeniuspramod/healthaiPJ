"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Clock, TrendingUp, Activity, Loader2, Timer, Microscope } from "lucide-react"

interface AnalyticsMetrics {
    avgWaitingTime: number
    avgTAT: number
    avgSampleCollectionTime: number
    avgProcessingTime: number
    avgImagingTime: number
    pendingCommission: number
}

export function AnalyticsCards() {
    const [metrics, setMetrics] = useState<AnalyticsMetrics | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchMetrics = async () => {
            try {
                const res = await fetch('/api/dashboard/stats')
                if (res.ok) {
                    const data = await res.json()
                    setMetrics(data.analytics || null)
                }
            } catch (error) {
                console.error('Failed to fetch analytics:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchMetrics()

        // Refresh every 5 minutes
        const interval = setInterval(fetchMetrics, 300000)
        return () => clearInterval(interval)
    }, [])

    if (loading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                    <Card key={i} className="animate-pulse">
                        <CardHeader className="pb-2">
                            <div className="h-4 bg-muted rounded w-1/2"></div>
                        </CardHeader>
                        <CardContent>
                            <div className="h-8 bg-muted rounded w-1/3"></div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        )
    }

    if (!metrics) {
        return null
    }

    return (
        <div className="space-y-4">
            <h2 className="text-lg font-semibold">Performance Analytics</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Average Waiting Time */}
                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Avg Waiting Time
                        </CardTitle>
                        <div className="p-2 rounded-lg bg-blue-50">
                            <Clock className="h-4 w-4 text-blue-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-foreground">
                            {metrics.avgWaitingTime} min
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Queue to processing
                        </p>
                    </CardContent>
                </Card>

                {/* Average TAT */}
                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Avg TAT
                        </CardTitle>
                        <div className="p-2 rounded-lg bg-green-50">
                            <TrendingUp className="h-4 w-4 text-green-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-foreground">
                            {metrics.avgTAT}h
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Check-in to release
                        </p>
                    </CardContent>
                </Card>

                {/* Sample Collection Time */}
                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Sample Collection
                        </CardTitle>
                        <div className="p-2 rounded-lg bg-purple-50">
                            <Activity className="h-4 w-4 text-purple-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-foreground">
                            {metrics.avgSampleCollectionTime} min
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Average collection time
                        </p>
                    </CardContent>
                </Card>

                {/* Processing Time */}
                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Processing Time
                        </CardTitle>
                        <div className="p-2 rounded-lg bg-orange-50">
                            <Timer className="h-4 w-4 text-orange-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-foreground">
                            {metrics.avgProcessingTime}h
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Lab processing time
                        </p>
                    </CardContent>
                </Card>

                {/* Imaging Time */}
                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Imaging Time
                        </CardTitle>
                        <div className="p-2 rounded-lg bg-cyan-50">
                            <Microscope className="h-4 w-4 text-cyan-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-foreground">
                            {metrics.avgImagingTime} min
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Imaging procedure time
                        </p>
                    </CardContent>
                </Card>

                {/* Pending Commission */}
                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Pending Commission
                        </CardTitle>
                        <div className="p-2 rounded-lg bg-yellow-50">
                            <TrendingUp className="h-4 w-4 text-yellow-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-foreground">
                            ₹{metrics.pendingCommission.toLocaleString('en-IN')}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Owed to providers
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
