import { redirect } from "next/navigation"
import { Users, Calendar, Activity, FileText } from "lucide-react"
import Link from "next/link"

import { getCurrentUser } from "@/lib/auth"

// Force dynamic rendering since we use headers() for auth
export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
    const user = await getCurrentUser()

    // If not authenticated, redirect to login
    if (!user) {
        redirect('/login')
    }

    return (
        <div className="space-y-6">
            {/* Welcome Section */}
            <div>
                <h1 className="text-2xl font-bold text-foreground">
                    Welcome back, {user.firstName || user.name}!
                </h1>
                <p className="text-muted-foreground mt-1">
                    Here's what's happening at your hospital today.
                </p>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: "Today's Appointments", value: "24", icon: Calendar, color: "bg-info" },
                    { label: "Active Patients", value: "156", icon: Users, color: "bg-success" },
                    { label: "IPD Admissions", value: "12", icon: Activity, color: "bg-accent" },
                    { label: "Pending Bills", value: "8", icon: FileText, color: "bg-warning" },
                ].map((stat) => (
                    <div key={stat.label} className="bg-card rounded-xl border p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-muted-foreground">{stat.label}</p>
                                <p className="text-3xl font-bold text-foreground mt-1">{stat.value}</p>
                            </div>
                            <div className={`${stat.color} p-3 rounded-lg`}>
                                <stat.icon className="h-6 w-6 text-white" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Actions */}
            <div className="bg-card rounded-xl border p-6">
                <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                        { label: "Register Patient", icon: Users, href: "/dashboard/patients/register" },
                        { label: "New Appointment", icon: Calendar, href: "/dashboard/opd/appointments/new" },
                        { label: "IPD Admission", icon: Activity, href: "/dashboard/ipd/admissions/new" },
                        { label: "Create Invoice", icon: FileText, href: "/dashboard/billing/invoices/new" },
                    ].map((action) => (
                        <Link
                            key={action.label}
                            href={action.href}
                            className="flex flex-col items-center gap-2 p-4 rounded-lg border hover:border-primary hover:bg-primary/5 transition-colors"
                        >
                            <action.icon className="h-8 w-8 text-primary" />
                            <span className="text-sm font-medium text-foreground">{action.label}</span>
                        </Link>
                    ))}
                </div>
            </div>

            {/* Session Info (Debug) */}
            <div className="bg-muted/50 rounded-xl p-6">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">Session Info (Debug)</h3>
                <div className="text-sm text-muted-foreground space-y-1">
                    <p><span className="font-medium">User ID:</span> {user.id}</p>
                    <p><span className="font-medium">Email:</span> {user.email}</p>
                    <p><span className="font-medium">Role:</span> {user.role}</p>
                    <p><span className="font-medium">Tenant ID:</span> {user.tenantId}</p>
                    <p><span className="font-medium">Tenant Name:</span> {user.tenantName}</p>
                </div>
            </div>
        </div>
    )
}
