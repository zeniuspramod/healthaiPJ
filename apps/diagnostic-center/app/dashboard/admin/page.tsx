"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Badge } from "@healthai/ui"
import { TrendingUp, Users, TestTube, DollarSign, Download, Calendar as CalendarIcon } from "lucide-react"
import { AnalyticsCharts } from "@/components/admin/analytics-charts"
import { ExportDialog } from "@/components/admin/export-dialog"
import { Calendar } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { format, subDays } from "date-fns"
import { cn } from "@/lib/utils"

interface DashboardStats {
    revenue: {
        today: number
        week: number
        month: number
        growth: number
    }
    tests: {
        total: number
        today: number
        growth: number
    }
    patients: {
        total: number
        new: number
        growth: number
    }
    appointments: {
        total: number
        completed: number
        pending: number
    }
}

export default function AdminDashboardPage() {
    const [stats, setStats] = useState<DashboardStats | null>(null)
    const [loading, setLoading] = useState(true)
    const [dateRange, setDateRange] = useState({
        from: subDays(new Date(), 30),
        to: new Date(),
    })
    const [exportDialogOpen, setExportDialogOpen] = useState(false)

    useEffect(() => {
        fetchStats()
    }, [dateRange])

    const fetchStats = async () => {
        try {
            const params = new URLSearchParams({
                startDate: dateRange.from.toISOString(),
                endDate: dateRange.to.toISOString(),
            })
            const res = await fetch(`/api/analytics?${params}`)
            if (res.ok) {
                const data = await res.json()
                setStats(data)
            }
        } catch (error) {
            console.error("Failed to fetch stats", error)
        } finally {
            setLoading(false)
        }
    }

    const metricCards = [
        {
            title: "Total Revenue",
            value: stats ? `₹${stats.revenue.month.toLocaleString('en-IN')}` : "₹0",
            change: stats?.revenue.growth || 0,
            icon: DollarSign,
            color: "text-green-600",
            bgColor: "bg-green-50",
        },
        {
            title: "Tests Conducted",
            value: stats?.tests.total.toString() || "0",
            change: stats?.tests.growth || 0,
            icon: TestTube,
            color: "text-blue-600",
            bgColor: "bg-blue-50",
        },
        {
            title: "Total Patients",
            value: stats?.patients.total.toString() || "0",
            change: stats?.patients.growth || 0,
            icon: Users,
            color: "text-purple-600",
            bgColor: "bg-purple-50",
        },
        {
            title: "Appointments",
            value: stats?.appointments.total.toString() || "0",
            change: ((stats?.appointments.completed || 0) / (stats?.appointments.total || 1)) * 100,
            icon: CalendarIcon,
            color: "text-orange-600",
            bgColor: "bg-orange-50",
        },
    ]

    return (
        <div className="space-y-6 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
                    <p className="text-muted-foreground">Business metrics and analytics</p>
                </div>
                <div className="flex gap-2">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="gap-2">
                                <CalendarIcon className="h-4 w-4" />
                                {format(dateRange.from, "MMM dd")} - {format(dateRange.to, "MMM dd, yyyy")}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                            <div className="p-4 space-y-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full"
                                    onClick={() => setDateRange({ from: subDays(new Date(), 7), to: new Date() })}
                                >
                                    Last 7 Days
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full"
                                    onClick={() => setDateRange({ from: subDays(new Date(), 30), to: new Date() })}
                                >
                                    Last 30 Days
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full"
                                    onClick={() => setDateRange({ from: subDays(new Date(), 90), to: new Date() })}
                                >
                                    Last 90 Days
                                </Button>
                            </div>
                        </PopoverContent>
                    </Popover>
                    <Button onClick={() => setExportDialogOpen(true)} className="gap-2">
                        <Download className="h-4 w-4" />
                        Export Report
                    </Button>
                </div>
            </div>

            {/* Metric Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {metricCards.map((metric) => (
                    <Card key={metric.title}>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                {metric.title}
                            </CardTitle>
                            <div className={cn("p-2 rounded-lg", metric.bgColor)}>
                                <metric.icon className={cn("h-4 w-4", metric.color)} />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-foreground">{metric.value}</div>
                            <div className="flex items-center gap-1 text-xs mt-1">
                                <TrendingUp className={cn("h-3 w-3", metric.change >= 0 ? "text-green-600" : "text-red-600")} />
                                <span className={metric.change >= 0 ? "text-green-600" : "text-red-600"}>
                                    {metric.change >= 0 ? "+" : ""}{metric.change.toFixed(1)}%
                                </span>
                                <span className="text-muted-foreground">vs last period</span>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Analytics Charts */}
            <AnalyticsCharts dateRange={dateRange} />

            <ExportDialog
                open={exportDialogOpen}
                onOpenChange={setExportDialogOpen}
                dateRange={dateRange}
            />
        </div>
    )
}
