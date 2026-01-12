'use client'

import { useState, Suspense } from 'react'
import Image from 'next/image' // Not needed in main
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, Input, Label } from '@healthai/ui'
import { Lock, AlertCircle, CheckCircle, Loader2, Eye, EyeOff } from 'lucide-react'
import { AuthLayout } from '../../components/AuthLayout'
import { AuthCard } from '../../components/AuthCard'

// Schema
const resetPasswordSchema = z.object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
})

type ResetPasswordData = z.infer<typeof resetPasswordSchema>

function ResetPasswordForm() {
    const searchParams = useSearchParams()
    const router = useRouter()

    const token = searchParams.get('token')
    const email = searchParams.get('email')

    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const [apiError, setApiError] = useState('')
    const [showPassword, setShowPassword] = useState(false)

    const {
        register,
        handleSubmit,
        formState: { errors }
    } = useForm<ResetPasswordData>({
        resolver: zodResolver(resetPasswordSchema)
    })

    if (!token || !email) {
        return (
            <div className="bg-red-500/10 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg flex items-start gap-3">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" />
                <span>Invalid reset link. Missing required parameters.</span>
            </div>
        )
    }

    const onSubmit = async (data: ResetPasswordData) => {
        setLoading(true)
        setApiError('')

        try {
            const response = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    token,
                    email,
                    password: data.password
                }),
            })

            const result = await response.json()

            if (result.success) {
                setSuccess(true)
                // Redirect after 3s
                setTimeout(() => router.push('/login'), 3000)
            } else {
                setApiError(result.error || 'Password reset failed')
            }
        } catch (err) {
            setApiError('An error occurred. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    if (success) {
        return (
            <div className="text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-500/20 mb-2">
                    <CheckCircle className="w-8 h-8 text-green-400" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-white mb-2">Password Reset!</h2>
                    <p className="text-white/70">
                        Your password has been updated successfully. Redirecting to login...
                    </p>
                </div>
                <div className="flex justify-center">
                    <Loader2 className="w-8 h-8 text-[#FF6B35] animate-spin" />
                </div>
                <Button asChild className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold h-12">
                    <Link href="/login">Go to Login Now</Link>
                </Button>
            </div>
        )
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#FF6B35]/10 mb-4">
                    <Lock className="w-6 h-6 text-[#FF6B35]" />
                </div>
                <h2 className="text-2xl font-bold text-white">Reset Password</h2>
                <p className="text-white/60 mt-1">Create a new secure password</p>
            </div>

            {apiError && (
                <div className="bg-red-500/10 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-6 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" />
                    <span>{apiError}</span>
                </div>
            )}

            <div className="space-y-2">
                <Label htmlFor="email" className="text-white">Email</Label>
                <Input
                    id="email"
                    type="email"
                    value={email}
                    disabled
                    className="bg-white/5 border-white/10 text-white/50 cursor-not-allowed h-12"
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="password" className="text-white">New Password</Label>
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

            <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-white">Confirm Password</Label>
                <Input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    className={`bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-[#FF6B35] focus:ring-[#FF6B35] h-12 ${errors.confirmPassword ? 'border-red-500 ring-red-500' : ''}`}
                    {...register('confirmPassword')}
                />
                {errors.confirmPassword && (
                    <p className="text-sm text-red-400">{errors.confirmPassword.message}</p>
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
        <AuthLayout>
            <AuthCard className="min-h-[500px] flex flex-col justify-center">
                <Suspense fallback={<div className="text-white text-center">Loading...</div>}>
                    <ResetPasswordForm />
                </Suspense>
            </AuthCard>
        </AuthLayout>
    )
}
