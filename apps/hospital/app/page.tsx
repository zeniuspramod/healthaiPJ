import { redirect } from "next/navigation"
import { Button } from "@healthai/ui"
import { Building2, ArrowRight, Users, Calendar, FileText, Shield, Activity, Stethoscope } from "lucide-react"
import Link from "next/link"

import { getCurrentUser } from "@/lib/auth"

// Force dynamic rendering since we use headers() for auth
export const dynamic = 'force-dynamic'

export default async function Home() {
    const session = await getCurrentUser()

    // If not authenticated, redirect to login (which redirects to Auth Gateway)
    if (!session) {
        redirect('/login')
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-[#1E40AF] via-[#2563EB] to-[#1E40AF]">
            {/* Header */}
            <header className="border-b border-white/10 backdrop-blur-sm bg-white/5">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center gap-2">
                            <div className="bg-white p-2 rounded-lg">
                                <Building2 className="h-6 w-6 text-[#1E40AF]" />
                            </div>
                            <span className="text-xl font-bold text-white">HealthAI Hospital Portal</span>
                        </div>
                        <div className="flex gap-3">
                            <Link href="/dashboard">
                                <Button className="bg-white text-[#1E40AF] hover:bg-white/90 font-medium">
                                    Go to Dashboard
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24">
                <div className="text-center max-w-4xl mx-auto">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 mb-8">
                        <Shield className="h-4 w-4 text-white" />
                        <span className="text-sm text-white font-medium">DISHA & DPDP Compliant</span>
                    </div>

                    <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
                        Modern Hospital{" "}
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-teal-300">
                            Management
                        </span>
                    </h1>

                    <p className="text-xl text-white/70 mb-10 leading-relaxed max-w-3xl mx-auto">
                        Streamline your hospital operations with our comprehensive management system.
                        Built for Indian healthcare with GST compliance, government ID validation, and
                        multi-tenant architecture.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link href="/dashboard">
                            <Button
                                size="lg"
                                className="bg-white text-[#1E40AF] hover:bg-white/90 font-bold px-8 py-6 text-lg group"
                            >
                                Go to Dashboard
                                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                            </Button>
                        </Link>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-20 max-w-5xl mx-auto">
                    {[
                        { value: "OPD", label: "Queue Management" },
                        { value: "IPD", label: "Ward Management" },
                        { value: "GST", label: "Compliant Billing" },
                        { value: "RBAC", label: "Role-Based Access" },
                    ].map((stat) => (
                        <div key={stat.label} className="text-center">
                            <div className="text-3xl sm:text-4xl font-bold text-white mb-2">{stat.value}</div>
                            <div className="text-sm text-white/60">{stat.label}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Features Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
                <div className="text-center mb-16">
                    <h2 className="text-4xl font-bold text-white mb-4">Complete Hospital Ecosystem</h2>
                    <p className="text-xl text-white/70 max-w-2xl mx-auto">
                        Everything you need to run a modern hospital in India.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {[
                        {
                            icon: Users,
                            title: "Patient Management",
                            description: "Register patients with Aadhaar/ABHA validation and encrypted storage.",
                        },
                        {
                            icon: Calendar,
                            title: "OPD & Appointments",
                            description: "Queue management, walk-ins, and scheduled appointments.",
                        },
                        {
                            icon: Activity,
                            title: "IPD & Wards",
                            description: "Bed management, admissions, discharges, and nursing tasks.",
                        },
                        {
                            icon: Stethoscope,
                            title: "Emergency Care",
                            description: "Triage queue, rapid registration, and critical alerts.",
                        },
                        {
                            icon: FileText,
                            title: "GST Billing",
                            description: "Compliant invoicing with CGST/SGST/IGST and HSN codes.",
                        },
                        {
                            icon: Shield,
                            title: "Security & Compliance",
                            description: "DISHA audit logging, DPDP consent, and field encryption.",
                        },
                    ].map((feature) => (
                        <div
                            key={feature.title}
                            className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 hover:bg-white/10 transition-all group"
                        >
                            <div className="bg-white/10 w-14 h-14 rounded-xl flex items-center justify-center mb-6 group-hover:bg-white/20 transition-colors">
                                <feature.icon className="h-7 w-7 text-white" />
                            </div>
                            <h3 className="text-xl font-semibold text-white mb-3">{feature.title}</h3>
                            <p className="text-white/60 leading-relaxed">{feature.description}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-white/10 mt-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                            <div className="bg-white p-2 rounded-lg">
                                <Building2 className="h-5 w-5 text-[#1E40AF]" />
                            </div>
                            <span className="text-lg font-bold text-white">HealthAI Hospital Portal</span>
                        </div>
                        <p className="text-white/50 text-sm">© 2026 Zenius HealthAI. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        </div>
    )
}
