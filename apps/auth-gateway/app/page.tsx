import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@healthai/ui'
import { ArrowRight, Brain, Globe, MessageSquare, Video, Activity, Users, Database, LayoutDashboard } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm bg-white/5 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-white px-3 py-1.5 rounded-lg shadow-md">
              <Image
                src="/zenius-logo.png"
                alt="Zenius IT Services"
                width={120}
                height={40}
                className="h-8 w-auto"
                priority
              />
            </div>
          </div>
          <div className="flex gap-4">
            <Link href="/login">
              <Button className="bg-white text-[#1E3A5F] hover:bg-white/90 font-medium">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-20 pb-24">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#4ECDC4]/10 border border-[#4ECDC4]/20 mb-8">
            <Brain className="h-4 w-4 text-[#4ECDC4]" />
            <span className="text-sm text-[#4ECDC4] font-medium">Next-Gen AI Healthcare Platform</span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            The Future of
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B35] to-[#4ECDC4]">
              AI in Healthcare
            </span>
          </h1>
          <p className="text-xl text-white/70 mb-12 max-w-3xl mx-auto leading-relaxed">
            A comprehensive ecosystem integrating <strong>EHR</strong>, <strong>In-Patient & Out-Patient</strong> care,
            <strong>Telehealth</strong>, and intelligent <strong>Campaign Management</strong>.
            Empowering providers with data-driven insights.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Link href="/login">
              <Button size="lg" className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold px-10 py-7 text-xl group h-auto">
                Access Platform
                <ArrowRight className="ml-2 h-6 w-6 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-4 gap-6 mt-24 max-w-7xl mx-auto">
          <FeatureCard
            icon={<Database className="w-8 h-8 text-[#FF6B35]" />}
            title="Comprehensive EHR"
            description="Centralized patient records with AI-driven insights and diagnostic history."
          />
          <FeatureCard
            icon={<Activity className="w-8 h-8 text-[#FF6B35]" />}
            title="IPD & OPD"
            description="Seamless admission, ward management, and outpatient consultation workflows."
          />
          <FeatureCard
            icon={<Video className="w-8 h-8 text-[#FF6B35]" />}
            title="Telehealth"
            description="Integrated video consultations and remote patient monitoring capabilities."
          />
          <FeatureCard
            icon={<LayoutDashboard className="w-8 h-8 text-[#FF6B35]" />}
            title="Lead Generation"
            description="Campaign management and CRM tools to drive patient acquisition and growth."
          />
        </div>

        {/* Modules */}
        <div className="mt-24 max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">Complete Healthcare Suite</h2>
            <p className="text-xl text-white/70 max-w-2xl mx-auto">
              Everything you need to deliver superior care and operational excellence.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <ModuleCard title="🏥 Smart Hospital" description="Complete automation for admissions, billing, and resource allocation." />
            <ModuleCard title="🧪 Diagnostic LIMS" description="Advanced sample processing with automated machine interfacing." />
            <ModuleCard title="💊 Pharmacy & Inventory" description="Stock management, e-prescriptions, and automated reordering." />
            <ModuleCard title="📢 Communications" description="Integrated SMS, Email, and WhatsApp for patient engagement." />
            <ModuleCard title="👥 Campaign Manager" description="Targeted health campaigns and lead tracking analytics." />
            <ModuleCard title="🤖 AI Clinical Support" description="Predictive analytics and decision support for clinicians." />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 mt-24 py-8">
        <div className="container mx-auto px-4 text-center text-white/50">
          <p>© 2026 Zenius IT Services. All rights reserved.</p>
          <p className="mt-2 text-sm">Powered by HealthAI Platform</p>
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 hover:bg-white/10 transition-all">
      <div className="bg-[#FF6B35]/10 w-14 h-14 rounded-xl flex items-center justify-center mb-6">
        {icon}
      </div>
      <h3 className="text-xl font-semibold text-white mb-3">{title}</h3>
      <p className="text-white/60 leading-relaxed text-sm">{description}</p>
    </div>
  )
}

function ModuleCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 p-6 rounded-lg hover:bg-white/10 transition-colors">
      <h4 className="text-lg font-semibold text-white mb-2">{title}</h4>
      <p className="text-sm text-white/60">{description}</p>
    </div>
  )
}
