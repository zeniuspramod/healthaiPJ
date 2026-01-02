"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { TrendingUp, Loader2 } from "lucide-react"

export function RevenueOverviewCard() {
    const [revenue, setRevenue] = useState<number>(0)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchRevenue = async () => {
            try {
                const res = await fetch('/api/dashboard/stats')
                if (res.ok) {
                    const data = await res.json()
                    setRevenue(data.revenue?.today || 0)
                }
            } catch (error) {
                console.error('Failed to fetch revenue:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchRevenue()
    }, [])

    return (
        <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                    Today's Revenue
                </CardTitle>
                <div className="p-2 rounded-lg bg-green-50">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                </div>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                ) : (
                    <>
                        <div className="text-2xl font-bold text-foreground">
                            ₹{revenue.toLocaleString('en-IN')}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            From payments collected
                        </p>
                    </>
                )}
            </CardContent>
        </Card>
    )
}
