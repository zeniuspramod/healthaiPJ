"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@healthai/ui"
import { Activity, ArrowRight, Brain, Calendar, Shield, Users, Zap, CheckCircle2 } from "lucide-react"
import Link from "next/link"

export default function Home() {
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const [mounted, setMounted] = useState(false)
  const [isSubdomain, setIsSubdomain] = useState(false)

  useEffect(() => {
    setMounted(true)

    // Detect if we're on a subdomain
    const host = window.location.host
    const parts = host.split('.')

    // localhost:3001 → no subdomain (parts = ['localhost:3001'])
    // myclinic.localhost:3001 → has subdomain (parts = ['myclinic', 'localhost:3001'])
    // healthai.platform → no subdomain
    // myclinic.healthai.platform → has subdomain

    const hasSubdomain = parts.length > 2 || (parts.length === 2 && !parts[0].includes('localhost'))
    setIsSubdomain(hasSubdomain)
  }, [])

  useEffect(() => {
    if (mounted && isAuthenticated) {
      router.push("/dashboard")
    }
  }, [isAuthenticated, router, mounted])

  if (!mounted) {
    return null
  }

  if (isAuthenticated) {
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
                <Activity className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold text-white">Zenius HealthAI - Tenant Portal</span>
            </div>
            <div className="flex gap-3">
              {!isSubdomain && (
                <Link href="/signup">
                  <Button variant="ghost" className="text-white hover:text-white/80 hover:bg-white/10 font-medium">Sign Up</Button>
                </Link>
              )}
              <Link href="/login">
                <Button className="bg-white text-[#1E3A5F] hover:bg-white/90 font-medium">Sign In</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24">
        <div className="text-center max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#4ECDC4]/10 border border-[#4ECDC4]/20 mb-8">
            <Zap className="h-4 w-4 text-[#4ECDC4]" />
            <span className="text-sm text-[#4ECDC4] font-medium">AI-Powered Healthcare Management</span>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
            The Complete Platform for{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B35] to-[#4ECDC4]">
              Modern Healthcare
            </span>
          </h1>

          <p className="text-xl text-white/70 mb-10 leading-relaxed max-w-3xl mx-auto">
            Streamline hospital operations, enhance patient care, and leverage AI-powered insights with our
            comprehensive healthcare management system.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {!isSubdomain && (
              <Link href="/signup">
                <Button
                  size="lg"
                  className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-medium px-8 py-6 text-lg group"
                >
                  Get Started
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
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
            { value: "50K+", label: "Patients Managed" },
            { value: "98%", label: "Satisfaction Rate" },
            { value: "24/7", label: "AI Support" },
            { value: "40%", label: "Time Saved" },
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
          <h2 className="text-4xl font-bold text-white mb-4">Everything You Need to Run a Modern Hospital</h2>
          <p className="text-xl text-white/70 max-w-2xl mx-auto">
            Comprehensive tools designed for healthcare professionals to deliver exceptional patient care.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            {
              icon: Users,
              title: "Patient Management",
              description: "Complete patient records, appointments, and care coordination in one unified platform.",
            },
            {
              icon: Brain,
              title: "AI-Powered Insights",
              description:
                "Leverage machine learning for diagnosis support, treatment recommendations, and predictive analytics.",
            },
            {
              icon: Calendar,
              title: "Smart Scheduling",
              description: "Intelligent appointment booking, staff scheduling, and resource optimization.",
            },
            {
              icon: Shield,
              title: "HIPAA Compliant",
              description: "Enterprise-grade security with full compliance to healthcare data protection standards.",
            },
            {
              icon: Activity,
              title: "Real-Time Monitoring",
              description: "Track vital signs, medical devices, and patient status with live dashboards.",
            },
            {
              icon: Zap,
              title: "Workflow Automation",
              description: "Automate routine tasks, reduce paperwork, and focus on what matters most - patient care.",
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

      {/* Benefits Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="bg-gradient-to-br from-[#FF6B35]/10 to-[#4ECDC4]/10 border border-white/10 rounded-3xl p-12 lg:p-16">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-white mb-6">Transform Your Healthcare Operations</h2>
              <p className="text-xl text-white/70 mb-8">
                Join leading hospitals and clinics that trust Zenius HealthAI to deliver exceptional patient care and
                operational efficiency.
              </p>
              <div className="space-y-4">
                {[
                  "Reduce administrative overhead by 40%",
                  "Improve patient satisfaction scores",
                  "AI-powered clinical decision support",
                  "Seamless integration with existing systems",
                  "24/7 technical support and training",
                ].map((benefit) => (
                  <div key={benefit} className="flex items-start gap-3">
                    <CheckCircle2 className="h-6 w-6 text-[#4ECDC4] flex-shrink-0 mt-0.5" />
                    <span className="text-white/90">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8">
              <div className="space-y-6">
                <div className="text-center pb-6 border-b border-white/10">
                  <h3 className="text-2xl font-bold text-white mb-2">Ready to Get Started?</h3>
                  <p className="text-white/60">Sign in to access your dashboard</p>
                </div>
                <Link href="/login" className="block">
                  <Button
                    size="lg"
                    className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-medium py-6 text-lg"
                  >
                    Sign In to Dashboard
                  </Button>
                </Link>
                <p className="text-center text-sm text-white/50">Need help? Contact our support team</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="bg-[#FF6B35] p-2 rounded-lg">
                <Activity className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-bold text-white">Zenius HealthAI - Tenant Portal</span>
            </div>
            <div className="flex flex-col md:flex-row items-center gap-4">
              <p className="text-white/50 text-sm">Â© 2025 Zenius HealthAI. All rights reserved.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

