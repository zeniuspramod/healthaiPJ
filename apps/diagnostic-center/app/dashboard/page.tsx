"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Alert, AlertDescription } from "@healthai/ui"
import {
    Users, Calendar, Activity, TrendingUp, Clock, AlertCircle,
    Loader2, TestTube, FileText, CheckCircle2, XCircle
} from "lucide-react"
import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import Link from "next/link"

import { useDashboard } from "@/components/dashboard/dashboard-context"
import { RegistrationModal } from "@/components/front-desk/registration-modal"
import { AppointmentModal } from "@/components/front-desk/appointment-modal"
import { ActiveQueueDisplay } from "@/components/dashboard/active-queue-display"
import { ScheduledAppointmentsWidget } from "@/components/dashboard/scheduled-appointments-widget"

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
    const { data: session } = useSession()
    const { role, activeQueue } = useDashboard()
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

        fetchStats()
    }, [])


    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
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
            <div>
                <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
                <p className="text-muted-foreground">Welcome back, {session?.user?.firstName}! Here's what's happening today.</p>
            </div>

            {/* Stats Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
            </div>

            {/* Revenue Card */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-foreground flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-primary" />
                        Revenue Overview
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-6 md:grid-cols-3">
                        <div className="space-y-2">
                            <p className="text-sm font-medium text-muted-foreground">Today</p>
                            <p className="text-2xl font-bold text-foreground">
                                ₹{stats?.revenue.today.toLocaleString('en-IN')}
                            </p>
                        </div>
                        <div className="space-y-2">
                            <p className="text-sm font-medium text-muted-foreground">This Week</p>
                            <p className="text-2xl font-bold text-foreground">
                                ₹{stats?.revenue.week.toLocaleString('en-IN')}
                            </p>
                        </div>
                        <div className="space-y-2">
                            <p className="text-sm font-medium text-muted-foreground">This Month</p>
                            <p className="text-2xl font-bold text-foreground">
                                ₹{stats?.revenue.month.toLocaleString('en-IN')}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Quick Actions */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-foreground">Quick Actions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-3">

                            <RegistrationModal>
                                <div className="flex items-center gap-3 p-4 rounded-lg border border-border hover:border-primary hover:bg-primary/5 transition-all group cursor-pointer">
                                    <div className="bg-blue-50 p-2 rounded-lg group-hover:bg-blue-100 transition-colors">
                                        <Calendar className="h-5 w-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-foreground">Register Walk-in</p>
                                        <p className="text-xs text-muted-foreground">New patient Check-in</p>
                                    </div>
                                </div>
                            </RegistrationModal>

                            <AppointmentModal>
                                <div className="flex items-center gap-3 p-4 rounded-lg border border-border hover:border-primary hover:bg-primary/5 transition-all group cursor-pointer">
                                    <div className="bg-blue-50 p-2 rounded-lg group-hover:bg-blue-100 transition-colors">
                                        <Calendar className="h-5 w-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-foreground">Book Appointment</p>
                                        <p className="text-xs text-muted-foreground">Schedule patient visit</p>
                                    </div>
                                </div>
                            </AppointmentModal>

                            <Link
                                href="/dashboard/results"
                                className="flex items-center gap-3 p-4 rounded-lg border border-border hover:border-primary hover:bg-primary/5 transition-all group"
                            >
                                <div className="bg-green-50 p-2 rounded-lg group-hover:bg-green-100 transition-colors">
                                    <FileText className="h-5 w-5 text-green-600" />
                                </div>
                                <div>
                                    <p className="font-medium text-foreground">View Results</p>
                                    <p className="text-xs text-muted-foreground">Pending verification</p>
                                </div>
                            </Link>
                        </div>
                    </CardContent>
                </Card>

                {/* Scheduled Appointments and Active Queue */}
                <div className="grid gap-6 md:grid-cols-2">
                    <ScheduledAppointmentsWidget />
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
            </div>

            {/* Active Queue - Replaces Alerts column for better visibility */}
            <div className="h-[400px]">
                <ActiveQueueDisplay />
            </div>
        </div>
    )
}

export default function DashboardPage() {
    return (
        <DashboardContent />
    )
}
