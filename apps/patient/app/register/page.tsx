"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Heart, Loader2 } from "lucide-react"
import Link from "next/link"

import { Suspense } from "react"

function RegisterContent() {
    const router = useRouter()
    const searchParams = useSearchParams()

    // Derived state
    const [resolvingTenant, setResolvingTenant] = useState(true)
    const [resolvedTenant, setResolvedTenant] = useState<{ id: string, name: string } | null>(null)

    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        phone: "",
        dob: "",
        gender: "other",
    })

    // Resolve Tenant on Mount
    useEffect(() => {
        const resolveTenant = async () => {
            setResolvingTenant(true)
            try {
                // 1. Check URL param (Dev override)
                const paramTenantId = searchParams.get('tenantId')
                if (paramTenantId) {
                    setResolvedTenant({ id: paramTenantId, name: 'Test Clinic (Dev)' })
                    setResolvingTenant(false)
                    return
                }

                // 2. Check Subdomain
                // Ensure window is defined (client-side)
                if (typeof window !== 'undefined') {
                    const hostname = window.location.hostname
                    // basic validation: not localhost (unless using subdomain like tenant.localhost), not ip
                    const parts = hostname.split('.')
                    let subdomain = ''

                    // logic: if localhost, look for subdomain.localhost
                    // if example.com, look for subdomain.example.com
                    if (parts.length > 1) {
                        if (hostname.includes('localhost')) {
                            if (parts.length >= 2 && parts[0] !== 'localhost') subdomain = parts[0]
                        } else {
                            // Production logic: assume first part is subdomain
                            // Ignore 'www' ?
                            if (parts[0] !== 'www') subdomain = parts[0]
                        }
                    }

                    if (subdomain) {
                        const res = await fetch(`/api/resolve-tenant?subdomain=${subdomain}`)
                        if (res.ok) {
                            const data = await res.json()
                            setResolvedTenant({ id: data.tenantId, name: data.tenantName || 'Your Clinic' })
                        } else {
                            // handled by UI showing no tenant connected
                        }
                    }
                }
            } catch (e) {
                console.error(e)
            } finally {
                setResolvingTenant(false)
            }
        }
        resolveTenant()
    }, [searchParams])

    const handleChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        setError(null)

        try {
            if (!resolvedTenant?.id) {
                throw new Error('No valid clinic context found. Please ensure you are using the correct clinic URL.')
            }

            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    tenantId: resolvedTenant.id
                })
            })

            const data = await res.json()

            if (!res.ok) {
                throw new Error(data.error || 'Registration failed')
            }

            // Success
            router.push('/login?registered=true')
        } catch (err: any) {
            setError(err.message)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 bg-gradient-to-b from-[#1E3A5F] to-[#2A4A6F]">
            <Card className="w-full max-w-lg shadow-2xl border-0">
                <CardHeader className="text-center pb-2">
                    <div className="mx-auto bg-[#FF6B35] p-3 rounded-full w-fit mb-4 shadow-lg">
                        <Heart className="h-8 w-8 text-white" />
                    </div>
                    <CardTitle className="text-2xl font-bold text-[#1E3A5F]">Create Patient Account</CardTitle>
                    <p className="text-slate-500 text-sm">
                        {resolvingTenant ? (
                            <span className="flex items-center justify-center gap-2">
                                <Loader2 className="h-3 w-3 animate-spin" /> Check clinic...
                            </span>
                        ) : resolvedTenant ? (
                            <span>Registering with <span className="font-semibold text-[#FF6B35]">{resolvedTenant.name}</span></span>
                        ) : (
                            <span className="text-red-500">Clinic Information Not Found</span>
                        )}
                    </p>
                </CardHeader>
                <CardContent>
                    {!resolvedTenant && !resolvingTenant ? (
                        <div className="text-center p-4 bg-red-50 text-red-600 rounded-lg">
                            <p>We could not identify the clinic from this address.</p>
                            <p className="text-sm mt-2">Please ensure you are accessing the portal via the link provided by your healthcare provider.</p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {error && (
                                <div className="p-3 bg-red-50 text-red-600 rounded-md text-sm border border-red-200">
                                    {error}
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="firstName">First Name</Label>
                                    <Input
                                        id="firstName"
                                        required
                                        value={formData.firstName}
                                        onChange={(e) => handleChange('firstName', e.target.value)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="lastName">Last Name</Label>
                                    <Input
                                        id="lastName"
                                        required
                                        value={formData.lastName}
                                        onChange={(e) => handleChange('lastName', e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="email">Email Address</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    required
                                    value={formData.email}
                                    onChange={(e) => handleChange('email', e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="password">Password</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    required
                                    minLength={8}
                                    value={formData.password}
                                    onChange={(e) => handleChange('password', e.target.value)}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="dob">Date of Birth</Label>
                                    <Input
                                        id="dob"
                                        type="date"
                                        required
                                        value={formData.dob}
                                        onChange={(e) => handleChange('dob', e.target.value)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="gender">Gender</Label>
                                    <Select value={formData.gender} onValueChange={(val: string) => handleChange('gender', val)}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="male">Male</SelectItem>
                                            <SelectItem value="female">Female</SelectItem>
                                            <SelectItem value="other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="phone">Phone Number</Label>
                                <Input
                                    id="phone"
                                    type="tel"
                                    required
                                    value={formData.phone}
                                    onChange={(e) => handleChange('phone', e.target.value)}
                                />
                            </div>

                            {/* Clinic Code Field Removed */}

                            <Button type="submit" className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90 mt-4" disabled={isLoading}>
                                {isLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                                Create Account
                            </Button>
                        </form>
                    )}
                </CardContent>
                <CardFooter className="justify-center border-t p-6">
                    <p className="text-sm text-slate-500">
                        Already have an account?{" "}
                        <Link href="/login" className="text-[#FF6B35] hover:underline font-medium">
                            Sign In
                        </Link>
                    </p>
                </CardFooter>
            </Card>
        </div>
    )
}

export default function RegisterPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-[#FF6B35]" /></div>}>
            <RegisterContent />
        </Suspense>
    )
}

