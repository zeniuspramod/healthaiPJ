'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Button, Input, Label } from '@healthai/ui'
import { ArrowLeft, Building2, Microscope, Users, ShieldCheck, Eye, EyeOff, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'

export default function ChangePasswordPage() {
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showCurrentPassword, setShowCurrentPassword] = useState(false)
    const [showNewPassword, setShowNewPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')
        setSuccess(false)

        // Validation
        if (newPassword.length < 8) {
            setError('New password must be at least 8 characters long')
            setLoading(false)
            return
        }

        if (newPassword !== confirmPassword) {
            setError('New passwords do not match')
            setLoading(false)
            return
        }

        try {
            const response = await fetch('/api/auth/change-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ currentPassword, newPassword })
            })

            const data = await response.json()

            if (data.success) {
                setSuccess(true)
                setCurrentPassword('')
                setNewPassword('')
                setConfirmPassword('')

                // Redirect to login after 2 seconds
                setTimeout(() => {
                    window.location.href = '/login'
                }, 2000)
            } else {
                setError(data.error || 'Password change failed')
            }
        } catch (err) {
            setError('An error occurred. Please try again.')
        } finally {
            setLoading(false)
        }
    }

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
                    {/* Left side - Welcome content (IDENTICAL to Login Page) */}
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

                    {/* Right side - Change Password form */}
                    <div className="flex justify-center">
                        <div className="w-full max-w-md bg-white/10 backdrop-blur-md border border-white/20 p-8 rounded-2xl shadow-2xl">
                            <div className="text-center mb-6">
                                <h2 className="text-2xl font-bold text-white">Change Password</h2>
                                <p className="text-white/60 mt-1">Update your account credentials</p>
                            </div>

                            {/* Error Alert */}
                            {error && (
                                <div className="bg-red-500/10 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-6 flex items-start gap-3">
                                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" />
                                    <span>{error}</span>
                                </div>
                            )}

                            {/* Success Alert */}
                            {success && (
                                <div className="bg-green-500/10 border border-green-500/50 text-green-200 px-4 py-3 rounded-lg mb-6 flex items-start gap-3">
                                    <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-green-400" />
                                    <span>Password changed! Redirecting...</span>
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div>
                                    <Label htmlFor="currentPassword" className="text-white">Current Password</Label>
                                    <div className="relative mt-1">
                                        <Input
                                            id="currentPassword"
                                            type={showCurrentPassword ? 'text' : 'password'}
                                            value={currentPassword}
                                            onChange={(e) => setCurrentPassword(e.target.value)}
                                            placeholder="••••••••"
                                            required
                                            className="bg-white/5 border-white/10 text-white placeholder:text-white/40 pr-10 focus:border-[#FF6B35] focus:ring-[#FF6B35] h-12"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                                        >
                                            {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <Label htmlFor="newPassword" className="text-white">New Password</Label>
                                    <div className="relative mt-1">
                                        <Input
                                            id="newPassword"
                                            type={showNewPassword ? 'text' : 'password'}
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="••••••••"
                                            required
                                            className="bg-white/5 border-white/10 text-white placeholder:text-white/40 pr-10 focus:border-[#FF6B35] focus:ring-[#FF6B35] h-12"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowNewPassword(!showNewPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                                        >
                                            {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                    <p className="text-xs text-white/40 mt-1">Minimum 8 characters</p>
                                </div>

                                <div>
                                    <Label htmlFor="confirmPassword" className="text-white">Confirm New Password</Label>
                                    <div className="relative mt-1">
                                        <Input
                                            id="confirmPassword"
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="••••••••"
                                            required
                                            className="bg-white/5 border-white/10 text-white placeholder:text-white/40 pr-10 focus:border-[#FF6B35] focus:ring-[#FF6B35] h-12"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                                        >
                                            {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={loading || success}
                                    className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold h-12 text-lg"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                            Processing...
                                        </>
                                    ) : (
                                        'Change Password'
                                    )}
                                </Button>
                            </form>

                            <div className="mt-8 pt-6 border-t border-white/10 text-center">
                                <Link href="/login" className="text-sm text-[#4ECDC4] hover:text-[#4ECDC4]/80 transition-colors">
                                    ← Back to Login
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
