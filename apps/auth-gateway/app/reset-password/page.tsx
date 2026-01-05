'use client'

import { useState, Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button, Input, Label } from '@healthai/ui'
import { ArrowLeft, Building2, Microscope, Users, ShieldCheck, Lock, AlertCircle, CheckCircle, Loader2, Eye, EyeOff } from 'lucide-react'

function ResetPasswordForm() {
    const searchParams = useSearchParams()
    const router = useRouter()
    const token = searchParams.get('token')

    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const [error, setError] = useState('')

    if (!token) {
        return (
            <div className="text-center space-y-6">
                <div className="bg-red-500/10 border border-red-500/50 text-red-200 px-4 py-4 rounded-lg flex items-center justify-center gap-3">
                    <AlertCircle className="w-6 h-6 text-red-400" />
                    <p className="font-medium">Invalid or missing reset token.</p>
                </div>
                <Button asChild className="w-full bg-white/10 hover:bg-white/20 text-white font-bold h-12">
                    <Link href="/login">Return to Login</Link>
                </Button>
            </div>
        )
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (password !== confirmPassword) {
            setError('Passwords do not match')
            return
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters')
            return
        }

        setLoading(true)
        setError('')
        setSuccess(false)

        try {
            const response = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, password }),
            })

            const data = await response.json()

            if (data.success) {
                setSuccess(true)
                setTimeout(() => {
                    router.push('/login')
                }, 3000)
            } else {
                setError(data.error || 'Failed to reset password')
            }
        } catch (err) {
            setError('An error occurred. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    if (success) {
        return (
            <div className="text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
                <div className="bg-green-500/10 border border-green-500/50 text-green-200 px-4 py-6 rounded-lg flex flex-col items-center gap-3">
                    <CheckCircle className="w-10 h-10 text-green-400" />
                    <div>
                        <p className="font-bold text-lg">Password Reset Successful!</p>
                        <p className="text-sm opacity-80 mt-1">
                            Redirecting you to login...
                        </p>
                    </div>
                </div>
                <Button asChild className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold h-12">
                    <Link href="/login">Sign In Now</Link>
                </Button>
            </div>
        )
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#FF6B35]/10 mb-4">
                    <Lock className="w-6 h-6 text-[#FF6B35]" />
                </div>
                <h2 className="text-2xl font-bold text-white">Reset Password</h2>
                <p className="text-white/60 mt-1">
                    Enter your new password below.
                </p>
            </div>

            {error && (
                <div className="bg-red-500/10 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-6 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" />
                    <span>{error}</span>
                </div>
            )}

            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="password" className="text-white">New Password</Label>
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
                <div className="space-y-2">
                    <Label htmlFor="confirmPassword" className="text-white">Confirm Password</Label>
                    <Input
                        id="confirmPassword"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-[#FF6B35] focus:ring-[#FF6B35] h-12"
                    />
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
                        Resetting...
                    </>
                ) : (
                    'Reset Password'
                )}
            </Button>
        </form>
    )
}

export default function ResetPasswordPage() {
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
                    {/* Left side - Welcome content (Shared Layout) */}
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

                    {/* Right side - Reset Password Card */}
                    <div className="flex justify-center">
                        <div className="w-full max-w-md bg-white/10 backdrop-blur-md border border-white/20 p-8 rounded-2xl shadow-2xl min-h-[500px] flex flex-col justify-center">
                            <Suspense fallback={<div className="text-white text-center">Loading...</div>}>
                                <ResetPasswordForm />
                            </Suspense>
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
