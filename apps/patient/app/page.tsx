"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Activity, ArrowRight, Calendar, FileText, Heart, MessageSquare, Pill, Shield, User, CheckCircle2 } from "lucide-react"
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
                <Heart className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold text-white">HealthAI Patient Portal</span>
            </div>
            <div className="flex gap-3">
              <Link href="/register">
                <Button variant="ghost" className="text-white hover:text-white/80 hover:bg-white/10 font-medium">Sign Up</Button>
              </Link>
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
            <Heart className="h-4 w-4 text-[#4ECDC4]" />
            <span className="text-sm text-[#4ECDC4] font-medium">Secure Patient Portal</span>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
            Your Health,{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B35] to-[#4ECDC4]">
              Your Way
            </span>
          </h1>

          <p className="text-xl text-white/70 mb-10 leading-relaxed max-w-3xl mx-auto">
            Access your medical records, schedule appointments, communicate with your healthcare team,
            and manage your health journey - all in one secure platform.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/login">
              <Button
                size="lg"
                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-medium px-8 py-6 text-lg group"
              >
                Access Your Portal
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Button
              size="lg"
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10 px-8 py-6 text-lg bg-transparent"
            >
              Learn More
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-20 max-w-5xl mx-auto">
          {[
            { value: "24/7", label: "Portal Access" },
            { value: "100%", label: "HIPAA Compliant" },
            { value: "Instant", label: "Lab Results" },
            { value: "Secure", label: "Messaging" },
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
          <h2 className="text-4xl font-bold text-white mb-4">Everything You Need to Manage Your Health</h2>
          <p className="text-xl text-white/70 max-w-2xl mx-auto">
            Comprehensive tools designed to put you in control of your healthcare journey.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: FileText,
              title: "Medical Records",
              description: "View your complete medical history, test results, and treatment plans.",
            },
            {
              icon: Calendar,
              title: "Appointments",
              description: "Schedule, reschedule, or cancel appointments with your healthcare providers.",
            },
            {
              icon: MessageSquare,
              title: "Secure Messaging",
              description: "Communicate directly with your care team through encrypted messaging.",
            },
            {
              icon: Pill,
              title: "Prescriptions",
              description: "Track your medications, refill requests, and dosage instructions.",
            },
            {
              icon: Activity,
              title: "Lab Results",
              description: "Access your lab results and diagnostic reports as soon as they're available.",
            },
            {
              icon: User,
              title: "Profile Management",
              description: "Update your personal information, insurance details, and preferences.",
            },
            {
              icon: Shield,
              title: "Privacy & Security",
              description: "Your health information is protected with enterprise-grade security.",
            },
            {
              icon: Heart,
              title: "Health Tracking",
              description: "Monitor your vital signs, symptoms, and overall health progress.",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all group"
            >
              <div className="bg-[#FF6B35]/10 w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:bg-[#FF6B35]/20 transition-colors">
                <feature.icon className="h-6 w-6 text-[#FF6B35]" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
              <p className="text-white/60 text-sm leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="bg-gradient-to-br from-[#FF6B35]/10 to-[#4ECDC4]/10 border border-white/10 rounded-3xl p-12 lg:p-16">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-white mb-6">Take Control of Your Healthcare Journey</h2>
              <p className="text-xl text-white/70 mb-8">
                Join thousands of patients who trust our secure platform to manage their health information and
                communicate with their healthcare providers.
              </p>
              <div className="space-y-4">
                {[
                  "Access medical records anytime, anywhere",
                  "Schedule appointments at your convenience",
                  "Secure messaging with your care team",
                  "Instant access to lab results and reports",
                  "Medication tracking and refill reminders",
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
                  <p className="text-white/60">Sign in to access your patient portal</p>
                </div>
                <Link href="/login" className="block">
                  <Button
                    size="lg"
                    className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-medium py-6 text-lg"
                  >
                    Sign In to Your Portal
                  </Button>
                </Link>
                <p className="text-center text-sm text-white/50">Need help accessing your account? Contact support</p>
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
                <Heart className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-bold text-white">HealthAI Patient Portal</span>
            </div>
            <p className="text-white/50 text-sm">© 2025 HealthAI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}