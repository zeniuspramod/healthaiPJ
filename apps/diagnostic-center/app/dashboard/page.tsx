"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Badge, Button } from "@healthai/ui"
import { Alert, AlertDescription } from "@healthai/ui"
import {
    Users, Calendar, Activity, TrendingUp, Clock, AlertCircle,
    Loader2, TestTube, FileText, CheckCircle2, XCircle
} from "lucide-react"
import { useEffect, useState } from "react"
import Link from "next/link"

import { useDashboard } from "@/components/dashboard/dashboard-context"
import { RegistrationModal } from "@/components/front-desk/registration-modal"
import { AppointmentModal } from "@/components/front-desk/appointment-modal"
import { ActiveQueueDisplay } from "@/components/dashboard/active-queue-display"
import { ImagingQueueDisplay } from "@/components/dashboard/imaging-queue-display"
import { ScheduledAppointmentsWidget } from "@/components/dashboard/scheduled-appointments-widget"
import { RevenueOverviewCard } from "@/components/dashboard/revenue-overview-card"

type DashboardStats = {
    todayAppointments: number
    pendingResults: number
    sampleCollection: number
    totalPatients: number
    completedToday: number
    revenue: {
        today: number
        week: number
        month: number
    }
}

function DashboardContent() {
    const { user, role, activeQueue, isLoading } = useDashboard()
    const [stats, setStats] = useState<DashboardStats | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch("/api/dashboard/stats")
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

        if (user) {
            fetchStats()
        }
    }, [user])


    if (isLoading || loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    // Don't render if user is not loaded
    if (!user) {
        return null
    }

    const dashboardStats = [
        {
            title: "Today's Appointments",
            value: stats?.todayAppointments?.toString() || "0",
            icon: Calendar,
            trend: `${stats?.completedToday || 0} completed`,
            trendUp: true,
            color: "text-blue-600",
            bgColor: "bg-blue-50"
        },
        {
            title: "Pending Results",
            value: stats?.pendingResults?.toString() || "0",
            icon: TestTube,
            trend: "Awaiting verification",
            trendUp: false,
            color: "text-orange-600",
            bgColor: "bg-orange-50"
        },
        {
            title: "Sample Collection Queue",
            value: stats?.sampleCollection?.toString() || "0",
            icon: Activity,
            trend: "Home collections",
            trendUp: false,
            color: "text-purple-600",
            bgColor: "bg-purple-50"
        },
        {
            title: "Total Patients",
            value: stats?.totalPatients?.toString() || "0",
            icon: Users,
            trend: "Active patients",
            trendUp: true,
            color: "text-green-600",
            bgColor: "bg-green-50"
        },
    ]

    return (
        <div className="space-y-6 p-8">
            {/* Header with Quick Actions */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
                    <p className="text-muted-foreground">Welcome back, {user?.firstName}! Here's what's happening today.</p>
                </div>
                <div className="flex gap-2">
                    <RegistrationModal>
                        <Button variant="default" className="gap-2">
                            <Calendar className="h-4 w-4" />
                            Register Walk-in
                        </Button>
                    </RegistrationModal>
                    <AppointmentModal>
                        <Button variant="outline" className="gap-2">
                            <Calendar className="h-4 w-4" />
                            Book Appointment
                        </Button>
                    </AppointmentModal>
                </div>
            </div>

            {/* Stats Grid - 5 Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                {dashboardStats.map((stat) => (
                    <Card key={stat.title} className="hover:shadow-md transition-shadow">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                            <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                                <stat.icon className={`h-4 w-4 ${stat.color}`} />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                            <p className="text-xs text-muted-foreground mt-1">{stat.trend}</p>
                        </CardContent>
                    </Card>
                ))}
                <RevenueOverviewCard />
            </div>

            {/* Middle Row: Lab Queue + Imaging Queue */}
            <div className="grid gap-6 lg:grid-cols-2">
                <ActiveQueueDisplay />
                <ImagingQueueDisplay />
            </div>

            {/* Scheduled Appointments */}
            <ScheduledAppointmentsWidget />

            {/* Recent Activity */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-foreground">Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-green-50 p-2 rounded-lg">
                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                            </div>
                            <div className="flex-1">
                                <p className="text-sm font-medium text-foreground">Sample collected</p>
                                <p className="text-xs text-muted-foreground">Patient: John Doe • 2 mins ago</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="bg-blue-50 p-2 rounded-lg">
                                <FileText className="h-4 w-4 text-blue-600" />
                            </div>
                            <div className="flex-1">
                                <p className="text-sm font-medium text-foreground">Result verified</p>
                                <p className="text-xs text-muted-foreground">Patient: Jane Smith • 5 mins ago</p>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

export default function DashboardPage() {
    return (
        <DashboardContent />
    )
}
