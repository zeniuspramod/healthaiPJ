'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@healthai/ui'
import { Button } from '@healthai/ui'
import { Input } from '@healthai/ui'
import { Label } from '@healthai/ui'
import { useToast } from "@healthai/ui"
import { Activity, TestTube, Microscope, FileText, ArrowLeft, Loader2, FlaskConical, ClipboardList } from 'lucide-react'
import Link from 'next/link'

export default function LoginPage() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')

    const { toast } = useToast()
    const router = useRouter()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)

        try {
            const result = await signIn('credentials', {
                email,
                password,
                redirect: false,
            })

            if (result?.ok) {
                toast({
                    title: "Access Granted",
                    description: "Welcome to the Diagnostic Center Portal."
                })
                router.push('/dashboard')
                router.refresh()
            } else {
                const errorMsg = result?.error || "Invalid credentials or unauthorized access."
                setError(errorMsg)
                toast({
                    title: "Access Denied",
                    description: errorMsg,
                    variant: "destructive"
                })
            }
        } catch (err) {
            setError("An unexpected error occurred.")
            toast({
                title: "Login Error",
                description: "An unexpected error occurred.",
                variant: "destructive"
            })
        } finally {
            setIsLoading(false)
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
                                <div className="bg-[#FF6B35] p-2 rounded-lg">
                                    <Microscope className="h-6 w-6 text-white" />
                                </div>
                                <span className="text-xl font-bold">HealthAI Diagnostic Portal</span>
                            </div>
                        </Link>
                        <div className="text-sm text-white/60">
                            Precision Diagnostics • Advanced Reporting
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
                                Advanced Laboratory{' '}
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B35] to-[#4ECDC4]">
                                    Management System
                                </span>
                            </h1>
                            <p className="text-xl text-white/70 leading-relaxed">
                                Streamline sample tracking, automate reporting, and deliver faster results with our specialized diagnostic platform.
                            </p>
                        </div>

                        {/* Features */}
                        <div className="grid sm:grid-cols-2 gap-6">
                            <div className="flex items-start space-x-3">
                                <div className="flex-shrink-0 w-10 h-10 bg-[#FF6B35]/10 rounded-lg flex items-center justify-center">
                                    <TestTube className="h-5 w-5 text-[#FF6B35]" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-white">Sample Accession</h3>
                                    <p className="text-sm text-white/60">Barcode tracking & workflow automation.</p>
                                </div>
                            </div>

                            <div className="flex items-start space-x-3">
                                <div className="flex-shrink-0 w-10 h-10 bg-[#4ECDC4]/10 rounded-lg flex items-center justify-center">
                                    <FlaskConical className="h-5 w-5 text-[#4ECDC4]" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-white">Lab Processing</h3>
                                    <p className="text-sm text-white/60">Integrated instrument interfaces.</p>
                                </div>
                            </div>

                            <div className="flex items-start space-x-3">
                                <div className="flex-shrink-0 w-10 h-10 bg-[#FF6B35]/10 rounded-lg flex items-center justify-center">
                                    <FileText className="h-5 w-5 text-[#FF6B35]" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-white">Smart Reporting</h3>
                                    <p className="text-sm text-white/60">Automated result verification & delivery.</p>
                                </div>
                            </div>

                            <div className="flex items-start space-x-3">
                                <div className="flex-shrink-0 w-10 h-10 bg-[#4ECDC4]/10 rounded-lg flex items-center justify-center">
                                    <Activity className="h-5 w-5 text-[#4ECDC4]" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-white">Analytics</h3>
                                    <p className="text-sm text-white/60">Turnaround time & revenue metrics.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right side - Login form */}
                    <div className="flex justify-center">
                        <Card className="w-full max-w-md bg-white/10 backdrop-blur-sm border-white/20">
                            <CardHeader className="text-center">
                                <CardTitle className="text-2xl text-white">
                                    Lab Staff Sign In
                                </CardTitle>
                                <CardDescription className="text-white/70">
                                    Access your diagnostic dashboard
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="email" className="text-white">Email Address</Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            placeholder="tech@lab.com"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                            className="h-12 bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:border-[#4ECDC4]"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="password" className="text-white">Password</Label>
                                        <Input
                                            id="password"
                                            type="password"
                                            placeholder="Enter your password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            required
                                            className="h-12 bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:border-[#4ECDC4]"
                                        />
                                    </div>

                                    {error && (
                                        <div className="text-sm text-red-200 bg-red-500/20 p-3 rounded-md border border-red-500/30">
                                            {error}
                                        </div>
                                    )}

                                    <Button
                                        type="submit"
                                        className="w-full h-12 text-base bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-semibold"
                                        disabled={isLoading}
                                    >
                                        {isLoading ? (
                                            <>
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                Signing In...
                                            </>
                                        ) : (
                                            'Sign In'
                                        )}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <footer className="border-t border-white/10 mt-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="text-center text-sm text-white/50">
                        <p>© 2025 HealthAI Diagnostic Portal. Precision & Excellence.</p>
                    </div>
                </div>
            </footer>
        </div>
    )
}
