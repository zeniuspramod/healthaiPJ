"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@healthai/ui"
import { Activity, ArrowRight, BarChart3, Building2, Database, Globe, Lock, ShieldCheck, Users, Zap } from "lucide-react"
import Link from "next/link"

export default function Home() {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm bg-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="bg-[#FF6B35] p-2 rounded-lg">
                <ShieldCheck className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold text-white">HealthAI Command Center</span>
            </div>
            <Link href="/login">
              <Button className="bg-white text-[#1E3A5F] hover:bg-white/90 font-medium">System Login</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24">
        <div className="text-center max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#4ECDC4]/10 border border-[#4ECDC4]/20 mb-8">
            <Lock className="h-4 w-4 text-[#4ECDC4]" />
            <span className="text-sm text-[#4ECDC4] font-medium">Restricted Access • Super Admin Only</span>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
            Global Platform <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B35] to-[#4ECDC4]">
              Administration
            </span>
          </h1>

          <p className="text-xl text-white/70 mb-10 leading-relaxed max-w-3xl mx-auto">
            Centralized control plane for managing multi-tenant healthcare deployments,
            monitoring system health, and ensuring global compliance.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/login">
              <Button
                size="lg"
                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-medium px-8 py-6 text-lg group shadow-lg shadow-[#FF6B35]/20"
              >
                Enter Command Center
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-20 max-w-5xl mx-auto">
          {[
            { value: "99.99%", label: "System Uptime" },
            { value: "Global", label: "Infrastructure" },
            { value: "Zero", label: "Trust Security" },
            { value: "Real-time", label: "Monitoring" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-3xl sm:text-4xl font-bold text-white mb-2">{stat.value}</div>
              <div className="text-sm text-white/60">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Capabilities Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              icon: Building2,
              title: "Tenant Management",
              description: "Provision and manage isolated or shared tenant environments with automated onboarding workflows.",
            },
            {
              icon: Activity,
              title: "System Health",
              description: "Live monitoring of database performance, API latency, and resource utilization across all nodes.",
            },
            {
              icon: Users,
              title: "Access Control",
              description: "Granular role-based access control (RBAC) and security policy enforcement for all users.",
            },
            {
              icon: Database,
              title: "Data Governance",
              description: "Manage database schemas, migrations, and backups for hundreds of tenant databases.",
            },
            {
              icon: Globe,
              title: "Global Config",
              description: "Deploy feature flags and configuration updates instantly across the entire platform.",
            },
            {
              icon: BarChart3,
              title: "Analytics Core",
              description: "Aggregated insights and reporting for platform-wide usage and business metrics.",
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
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-bold text-white">HealthAI Systems</span>
            </div>
            <p className="text-white/50 text-sm">Authorized Personnel Only. Log access is monitored.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
