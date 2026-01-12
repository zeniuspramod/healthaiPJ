'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, Input, Label } from '@healthai/ui'
import { Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react'
import { AuthLayout } from '../../components/AuthLayout'
import { AuthCard } from '../../components/AuthCard'
import { MfaVerifyForm } from '../../components/MfaVerifyForm'

// Schema
const loginSchema = z.object({
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(1, 'Password is required')
})

type LoginData = z.infer<typeof loginSchema>

export default function LoginPage() {
    // MFA State
    const [mfaRequired, setMfaRequired] = useState(false)
    const [identityId, setIdentityId] = useState('')
    const [maskedPhone, setMaskedPhone] = useState<string | null>(null)
    const [mfaMethod, setMfaMethod] = useState<string>('app')

    const [loading, setLoading] = useState(false)
    const [apiError, setApiError] = useState('')
    const [showPassword, setShowPassword] = useState(false)

    const {
        register,
        handleSubmit,
        formState: { errors }
    } = useForm<LoginData>({
        resolver: zodResolver(loginSchema)
    })

    const onSubmit = async (data: LoginData) => {
        setLoading(true)
        setApiError('')

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data),
            })

            const result = await response.json()

            if (result.success) {
                if (result.mfaRequired) {
                    setMfaRequired(true)
                    setIdentityId(result.identityId)
                    setMaskedPhone(result.maskedPhone)
                    setMfaMethod(result.mfaMethod)
                    setLoading(false)
                } else {
                    window.location.href = result.redirectUrl
                }
            } else {
                setApiError(result.error || 'Login failed')
                setLoading(false)
            }
        } catch (err) {
            setApiError('An error occurred. Please try again.')
            setLoading(false)
        }
    }

    return (
        <AuthLayout>
            <AuthCard>
                {/* Title (hidden in MFA mode to avoid dupes) */}
                {!mfaRequired && (
                    <div className="text-center mb-6">
                        <h2 className="text-2xl font-bold text-white">Sign In</h2>
                        <p className="text-white/60 mt-1">Access your HealthAI account</p>
                    </div>
                )}

                {apiError && (
                    <div className="bg-red-500/10 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-6 flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" />
                        <span>{apiError}</span>
                    </div>
                )}

                {mfaRequired ? (
                    <MfaVerifyForm
                        identityId={identityId}
                        maskedPhone={maskedPhone}
                        mfaMethod={mfaMethod}
                        onVerifySuccess={(url) => window.location.href = url}
                        onCancel={() => {
                            setMfaRequired(false)
                            setApiError('')
                        }}
                    />
                ) : (
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="email" className="text-white">Email Address</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="you@example.com"
                                className={`bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-[#FF6B35] focus:ring-[#FF6B35] h-12 ${errors.email ? 'border-red-500 ring-red-500' : ''}`}
                                {...register('email')}
                            />
                            {errors.email && (
                                <p className="text-sm text-red-400">{errors.email.message}</p>
                            )}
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
                                    placeholder="••••••••"
                                    className={`bg-white/5 border-white/10 text-white placeholder:text-white/40 pr-10 focus:border-[#FF6B35] focus:ring-[#FF6B35] h-12 ${errors.password ? 'border-red-500 ring-red-500' : ''}`}
                                    {...register('password')}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                            {errors.password && (
                                <p className="text-sm text-red-400">{errors.password.message}</p>
                            )}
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
            </AuthCard>
        </AuthLayout>
    )
}
