import { redirect } from "next/navigation"
import { Button } from "@healthai/ui"
import { Microscope, ArrowRight, Activity, FlaskConical, TestTube, FileText, CheckCircle2, Shield, Zap, Users } from "lucide-react"
import Link from "next/link"
import { headers } from "next/headers"

import { getCurrentUser } from "@/lib/auth"

// Force dynamic rendering since we use headers() for auth and subdomain detection
export const dynamic = 'force-dynamic'

export default async function Home() {
    let session = null

    try {
        session = await getCurrentUser()
    } catch (error) {
        // Session expired or invalid - redirect to login
        console.error('[Home] Auth error:', error)
        redirect('/login')
    }

    // Check session but DO NOT redirect.
    // We want to show the landing page even if logged in, with a "Go to Dashboard" button.

    // --- Subdomain Detection Logic ---
    const headersList = await headers()
    const host = headersList.get("host") || ""

    const parts = host.split('.')
    let isSubdomain = false

    if (host.includes('localhost')) {
        isSubdomain = parts.length >= 2 && !parts[0].includes('localhost')
    } else {
        isSubdomain = parts.length > 2
    }
    // ---------------------------------

    return (
        <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
            {/* Header */}
            <header className="border-b border-white/10 backdrop-blur-sm bg-white/5">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center gap-2">
                            <div className="bg-[#FF6B35] p-2 rounded-lg">
                                <Microscope className="h-6 w-6 text-white" />
                            </div>
                            <span className="text-xl font-bold text-white">HealthAI Diagnostic Portal</span>
                        </div>
                        <div className="flex gap-3">
                            {session ? (
                                <Link href="/dashboard">
                                    <Button className="bg-white text-[#1E3A5F] hover:bg-white/90 font-medium">Go to Dashboard</Button>
                                </Link>
                            ) : (
                                <>
                                    {!isSubdomain && (
                                        <Link href="/signup">
                                            <Button variant="ghost" className="text-white hover:text-white/80 hover:bg-white/10 font-medium">Sign Up</Button>
                                        </Link>
                                    )}
                                    <Link href="/login">
                                        <Button className="bg-white text-[#1E3A5F] hover:bg-white/90 font-medium">Sign In</Button>
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24">
                <div className="text-center max-w-4xl mx-auto">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#4ECDC4]/10 border border-[#4ECDC4]/20 mb-8">
                        <Zap className="h-4 w-4 text-[#4ECDC4]" />
                        <span className="text-sm text-[#4ECDC4] font-medium">Next-Gen Laboratory Management</span>
                    </div>

                    <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
                        Precision Diagnostics for{" "}
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B35] to-[#4ECDC4]">
                            Better Healthcare
                        </span>
                    </h1>

                    <p className="text-xl text-white/70 mb-10 leading-relaxed max-w-3xl mx-auto">
                        Automate your diagnostic workflow, ensure 100% accuracy, and deliver faster results with our
                        AI-powered LIMS platform.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        {session ? (
                            <Link href="/dashboard">
                                <Button
                                    size="lg"
                                    className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold px-8 py-6 text-lg group"
                                >
                                    Go to Dashboard
                                    <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                                </Button>
                            </Link>
                        ) : (
                            <>
                                {!isSubdomain && (
                                    <Link href="/signup">
                                        <Button
                                            size="lg"
                                            className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold px-8 py-6 text-lg group"
                                        >
                                            Get Started
                                            <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                                        </Button>
                                    </Link>
                                )}
                                {isSubdomain && (
                                    <Link href="/login">
                                        <Button
                                            size="lg"
                                            className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold px-8 py-6 text-lg group"
                                        >
                                            Sign In to Lab
                                            <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                                        </Button>
                                    </Link>
                                )}
                            </>
                        )}
                        <Button
                            size="lg"
                            variant="outline"
                            className="border-white/20 text-white hover:bg-white/10 px-8 py-6 text-lg bg-transparent"
                        >
                            Watch Demo
                        </Button>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-20 max-w-5xl mx-auto">
                    {[
                        { value: "1M+", label: "Tests Processed" },
                        { value: "99.9%", label: "Accuracy Rate" },
                        { value: "< 2hr", label: "Turnaround Time" },
                        { value: "ISO", label: "Certified Secure" },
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
                    <h2 className="text-4xl font-bold text-white mb-4">Complete Diagnostic Ecosystem</h2>
                    <p className="text-xl text-white/70 max-w-2xl mx-auto">
                        Everything you need to run a modern, high-volume diagnostic center.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {[
                        {
                            icon: TestTube,
                            title: "Sample Management",
                            description: "End-to-end barcode tracking from collection to disposal.",
                        },
                        {
                            icon: FlaskConical,
                            title: "Analyzer Integration",
                            description:
                                "Direct bidirectional interfacing with all major lab instruments.",
                        },
                        {
                            icon: FileText,
                            title: "Smart Reporting",
                            description: "Auto-verification logic and instant delivery to patients/doctors.",
                        },
                        {
                            icon: Shield,
                            title: "Compliance Ready",
                            description: "Built-in QC tracking and audit trails for CAP/NABL accreditation.",
                        },
                        {
                            icon: Activity,
                            title: "Billing & Revenue",
                            description: "Integrated billing, B2B partner management, and insurance claims.",
                        },
                        {
                            icon: Users,
                            title: "Patient Portal",
                            description: "Give patients instant access to their reports and history.",
                        },
                    ].map((feature) => (
                        <div
                            key={feature.title}
                            className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 hover:bg-white/10 transition-all group"
                        >
                            <div className="bg-[#FF6B35]/10 w-14 h-14 rounded-xl flex items-center justify-center mb-6 group-hover:bg-[#FF6B35]/20 transition-colors">
                                <feature.icon className="h-7 w-7 text-[#FF6B35]" />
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
                            <div className="bg-[#FF6B35] p-2 rounded-lg">
                                <Microscope className="h-5 w-5 text-white" />
                            </div>
                            <span className="text-lg font-bold text-white">HealthAI Diagnostic Portal</span>
                        </div>
                        <div className="flex flex-col md:flex-row items-center gap-4">
                            <p className="text-white/50 text-sm">© 2025 Zenius HealthAI. All rights reserved.</p>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    )
}
