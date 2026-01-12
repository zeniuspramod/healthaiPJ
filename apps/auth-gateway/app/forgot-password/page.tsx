'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, Input, Label } from '@healthai/ui'
import { Mail, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'
import { AuthLayout } from '../../components/AuthLayout'
import { AuthCard } from '../../components/AuthCard'

// Schema
const forgotPasswordSchema = z.object({
    email: z.string().email('Please enter a valid email address')
})

type ForgotPasswordData = z.infer<typeof forgotPasswordSchema>

export default function ForgotPasswordPage() {
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const [apiError, setApiError] = useState('')

    const {
        register,
        handleSubmit,
        formState: { errors }
    } = useForm<ForgotPasswordData>({
        resolver: zodResolver(forgotPasswordSchema)
    })

    const onSubmit = async (data: ForgotPasswordData) => {
        setLoading(true)
        setApiError('')
        setSuccess(false)

        try {
            const response = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: data.email }),
            })

            const result = await response.json()

            if (result.success) {
                setSuccess(true)
            } else {
                setApiError(result.error || 'Failed to send reset link')
            }
        } catch (err) {
            setApiError('An error occurred. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <AuthLayout>
            <AuthCard className="min-h-[500px] flex flex-col justify-center">
                <div className="text-center mb-6">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#FF6B35]/10 mb-4">
                        <Mail className="w-6 h-6 text-[#FF6B35]" />
                    </div>
                    <h2 className="text-2xl font-bold text-white">Forgot Password?</h2>
                    <p className="text-white/60 mt-1">
                        Enter your email address and we'll send you a link to reset your password.
                    </p>
                </div>

                {/* Error Alert */}
                {apiError && (
                    <div className="bg-red-500/10 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-6 flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" />
                        <span>{apiError}</span>
                    </div>
                )}

                {/* Success State */}
                {success ? (
                    <div className="text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
                        <div className="bg-green-500/10 border border-green-500/50 text-green-200 px-4 py-6 rounded-lg flex flex-col items-center gap-3">
                            <CheckCircle className="w-10 h-10 text-green-400" />
                            <div>
                                <p className="font-bold text-lg">Reset Link Sent!</p>
                                <p className="text-sm opacity-80 mt-1">
                                    Check your email for instructions to reset your password.
                                </p>
                            </div>
                        </div>
                        <Button asChild className="w-full bg-white/10 hover:bg-white/20 text-white font-bold h-12">
                            <Link href="/login">Return to Login</Link>
                        </Button>
                    </div>
                ) : (
                    /* Default Form State */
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

                        <Button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold h-12 text-lg"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                    Sending Link...
                                </>
                            ) : (
                                'Send Reset Link'
                            )}
                        </Button>

                        <div className="text-center pt-2">
                            <Link
                                href="/login"
                                className="text-sm text-[#4ECDC4] hover:text-[#4ECDC4]/80 transition-colors font-medium"
                            >
                                ← Back to Sign In
                            </Link>
                        </div>
                    </form>
                )}
            </AuthCard>
        </AuthLayout>
    )
}
