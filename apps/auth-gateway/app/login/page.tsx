'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Button, Input, Label } from '@healthai/ui'
import { ArrowLeft, Building2, Microscope, Users, ShieldCheck, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react'

export default function LoginPage() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    // MFA State
    const [mfaRequired, setMfaRequired] = useState(false)
    const [mfaToken, setMfaToken] = useState('')
    const [identityId, setIdentityId] = useState('')
    const [maskedPhone, setMaskedPhone] = useState<string | null>(null)
    const [mfaMethod, setMfaMethod] = useState<string>('app')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            })

            const data = await response.json()

            if (data.success) {
                if (data.mfaRequired) {
                    setMfaRequired(true)
                    setIdentityId(data.identityId)
                    setMaskedPhone(data.maskedPhone)
                    setMfaMethod(data.mfaMethod)
                    setLoading(false)
                } else {
                    window.location.href = data.redirectUrl
                }
            } else {
                setError(data.error || 'Login failed')
                setLoading(false)
            }
        } catch (err) {
            setError('An error occurred. Please try again.')
            setLoading(false)
        }
    }

    const handleMfaSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const response = await fetch('/api/auth/mfa/verify', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ identityId, token: mfaToken }),
            })

            const data = await response.json()

            if (data.success) {
                window.location.href = data.redirectUrl
            } else {
                setError(data.error || 'MFA verification failed')
                setLoading(false)
            }
        } catch (err) {
            setError('An error occurred during verification.')
            setLoading(false)
        }
    }

    // MFA UI Renderer
    const renderMfaForm = () => (
        <form onSubmit={handleMfaSubmit} className="space-y-6">
            <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#FF6B35]/10 mb-4">
                    <ShieldCheck className="w-6 h-6 text-[#FF6B35]" />
                </div>
                <h3 className="text-xl font-bold text-white">Two-Factor Authentication</h3>
                <p className="text-white/60 mt-1">
                    {mfaMethod === 'sms'
                        ? `Enter the code sent to ${maskedPhone}`
                        : 'Enter the code from your authenticator app'}
                </p>
            </div>

            <div className="space-y-2">
                <Label htmlFor="mfaToken" className="text-white">Authentication Code</Label>
                <Input
                    id="mfaToken"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    maxLength={6}
                    value={mfaToken}
                    onChange={(e) => setMfaToken(e.target.value)}
                    placeholder="000000"
                    required
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/40 text-center text-2xl tracking-[0.5em] h-14 focus:border-[#FF6B35] focus:ring-[#FF6B35]"
                />
            </div>

            <Button
                type="submit"
                disabled={loading}
                className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold h-12 text-lg"
            >
                {loading ? (
                    <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Verifying...
                    </>
                ) : (
                    'Verify Identity'
                )}
            </Button>

            <button
                type="button"
                onClick={() => {
                    setMfaRequired(false)
                    setMfaToken('')
                    setError('')
                }}
                className="w-full text-white/50 hover:text-white text-sm mt-4"
            >
                Start Over
            </button>
        </form>
    )

    return (
        <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
            {/* Header */}
            <header className="border-b border-white/10 backdrop-blur-sm bg-white/5">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <Link href="/" className="flex items-center gap-2 text-white hover:text-white/80 transition-colors">
                            <ArrowLeft className="h-5 w-5" />
                            <div className="flex items-center gap-2">
                                <div className="bg-white px-2 py-1.5 rounded-lg shadow-sm">
                                    <Image
                                        src="/zenius-logo.png"
                                        alt="Zenius Logo"
                                        width={80}
                                        height={27}
                                        className="h-6 w-auto"
                                    />
                                </div>
                                <span className="text-xl font-bold">HealthAI Auth Gateway</span>
                            </div>
                        </Link>
                        <div className="text-sm text-white/60 hidden sm:block">
                            Unified Access • Enterprise Security
                        </div>
                    </div>
                </div>
            </header>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid lg:grid-cols-2 gap-12 items-center">
                    {/* Left side - Welcome content */}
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

                    {/* Right side - Login form */}
                    <div className="flex justify-center">
                        <div className="w-full max-w-md bg-white/10 backdrop-blur-md border border-white/20 p-8 rounded-2xl shadow-2xl">
                            {/* Title (hidden in MFA mode to avoid dupes, or change text) */}
                            {!mfaRequired && (
                                <div className="text-center mb-6">
                                    <h2 className="text-2xl font-bold text-white">Sign In</h2>
                                    <p className="text-white/60 mt-1">Access your HealthAI account</p>
                                </div>
                            )}

                            {error && (
                                <div className="bg-red-500/10 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-6 flex items-start gap-3">
                                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" />
                                    <span>{error}</span>
                                </div>
                            )}

                            {mfaRequired ? renderMfaForm() : (
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="email" className="text-white">Email Address</Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="you@example.com"
                                            required
                                            className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-[#FF6B35] focus:ring-[#FF6B35] h-12"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="password" className="text-white">Password</Label>
                                            <Link
                                                href="/forgot-password"
                                                className="text-sm text-[#4ECDC4] hover:text-[#4ECDC4]/80 transition-colors"
                                                tabIndex={-1}
                                            >
                                                Forgot Password?
                                            </Link>
                                        </div>
                                        <div className="relative">
                                            <Input
                                                id="password"
                                                type={showPassword ? 'text' : 'password'}
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                placeholder="••••••••"
                                                required
                                                className="bg-white/5 border-white/10 text-white placeholder:text-white/40 pr-10 focus:border-[#FF6B35] focus:ring-[#FF6B35] h-12"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                                            >
                                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                            </button>
                                        </div>
                                    </div>

                                    <Button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold h-12 text-lg"
                                    >
                                        {loading ? (
                                            <>
                                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                                Signing In...
                                            </>
                                        ) : (
                                            'Sign In'
                                        )}
                                    </Button>
                                </form>
                            )}

                            <div className="mt-8 pt-6 border-t border-white/10 text-center">
                                <p className="text-xs text-white/40">
                                    By signing in, you agree to our Terms of Service and Privacy Policy.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <footer className="border-t border-white/10 mt-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="text-center text-sm text-white/50">
                    <p>© 2026 Zenius HealthAI. Secure Unified Access.</p>
                </div>
            </footer>
        </div>
    )
}
