import { Building2, Microscope, Users, ShieldCheck } from 'lucide-react'

export function AuthFeatureGrid() {
    return (
        <div className="space-y-8">
            <div className="space-y-4">
                <h1 className="text-4xl font-bold text-white leading-tight">
                    Unified Healthcare{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B35] to-[#4ECDC4]">
                        Platform Access
                    </span>
                </h1>
                <p className="text-xl text-white/70 leading-relaxed">
                    Seamlessly connect to clinical, diagnostic, and patient services with a single, secure identity.
                </p>
            </div>

            {/* Features */}
            <div className="grid sm:grid-cols-2 gap-6">
                <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-[#FF6B35]/10 rounded-lg flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-[#FF6B35]" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-white">Hospital Management</h3>
                        <p className="text-sm text-white/60">Comprehensive EMR & Admin tools.</p>
                    </div>
                </div>

                <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-[#4ECDC4]/10 rounded-lg flex items-center justify-center">
                        <Microscope className="h-5 w-5 text-[#4ECDC4]" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-white">Diagnostic LIMS</h3>
                        <p className="text-sm text-white/60">Advanced sample processing & reporting.</p>
                    </div>
                </div>

                <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-[#FF6B35]/10 rounded-lg flex items-center justify-center">
                        <Users className="h-5 w-5 text-[#FF6B35]" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-white">Patient Portal</h3>
                        <p className="text-sm text-white/60">Telehealth, appointments & records.</p>
                    </div>
                </div>

                <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-[#4ECDC4]/10 rounded-lg flex items-center justify-center">
                        <ShieldCheck className="h-5 w-5 text-[#4ECDC4]" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-white">Enterprise Security</h3>
                        <p className="text-sm text-white/60">HIPAA compliant access control.</p>
                    </div>
                </div>
            </div>
        </div>
    )
}
