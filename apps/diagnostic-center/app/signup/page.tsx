"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Activity, Building2, CheckCircle, Loader2, User, XCircle } from "lucide-react"
import Link from "next/link"

const INDIAN_STATES = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
    'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
    'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
    'Uttarakhand', 'West Bengal'
]

export default function SignupPage() {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [subdomainStatus, setSubdomainStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle')

    const [formData, setFormData] = useState({
        organizationName: "",
        subdomain: "",
        city: "",
        state: "",
        adminFirstName: "",
        adminLastName: "",
        adminEmail: "",
        adminPhone: "",
        adminPassword: ""
    })

    const updateField = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }))
        if (field === 'subdomain') {
            checkSubdomain(value)
        }
    }

    const checkSubdomain = async (subdomain: string) => {
        if (!subdomain || subdomain.length < 3) {
            setSubdomainStatus('idle')
            return
        }
        setSubdomainStatus('checking')

        try {
            const res = await fetch(`/api/check-subdomain?subdomain=${encodeURIComponent(subdomain)}`)
            const data = await res.json()
            setSubdomainStatus(data.available ? 'available' : 'taken')
        } catch (error) {
            console.error("Subdomain check failed", error)
            setSubdomainStatus('idle')
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        // Validation
        if (!formData.organizationName || !formData.subdomain || !formData.city || !formData.state) {
            setError("Please fill in all organization fields")
            setLoading(false)
            return
        }

        if (!formData.adminFirstName || !formData.adminLastName || !formData.adminEmail || !formData.adminPassword) {
            setError("Please fill in all administrator fields")
            setLoading(false)
            return
        }

        if (formData.adminPassword.length < 8) {
            setError("Password must be at least 8 characters long")
            setLoading(false)
            return
        }

        if (subdomainStatus !== 'available') {
            setError("Please choose an available subdomain")
            setLoading(false)
            return
        }

        try {
            const res = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            const data = await res.json()

            if (!res.ok) throw new Error(data.error || 'Registration failed')

            // Redirect to login
            const protocol = window.location.protocol
            const host = window.location.host
            const port = window.location.port ? `:${window.location.port}` : ''
            const baseUrl = host.includes('localhost') ? 'localhost' : 'healthai.platform'
            const redirectUrl = `${protocol}//${formData.subdomain}.${baseUrl}${port}/login?registered=true`

            window.location.href = redirectUrl

        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
            <Card className="w-full max-w-2xl shadow-2xl">
                <CardHeader className="bg-[#1E3A5F] text-white rounded-t-xl p-8">
                    <CardTitle className="text-3xl font-bold flex items-center gap-2">
                        <Activity className="h-8 w-8 text-[#FF6B35]" />
                        Register Your Diagnostic Center
                    </CardTitle>
                    <CardDescription className="text-white/80 mt-2">
                        Join HealthAI Platform - Quick Setup for Diagnostic Centers
                    </CardDescription>
                </CardHeader>

                <form onSubmit={handleSubmit}>
                    <CardContent className="p-8 space-y-8">
                        {error && (
                            <div className="bg-red-50 text-red-600 p-4 rounded-md flex items-center gap-2 border border-red-200">
                                <XCircle className="h-4 w-4" />
                                {error}
                            </div>
                        )}

                        {/* Organization Details */}
                        <div className="space-y-4">
                            <h3 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                                <Building2 className="h-5 w-5 text-blue-600" />
                                Diagnostic Center Details
                            </h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="md:col-span-2 space-y-2">
                                    <Label>Diagnostic Center Name *</Label>
                                    <Input
                                        value={formData.organizationName}
                                        onChange={(e) => updateField('organizationName', e.target.value)}
                                        placeholder="Dr. Pansare Diagnostic Center"
                                    />
                                </div>

                                <div className="md:col-span-2 space-y-2">
                                    <Label>Portal Subdomain *</Label>
                                    <div className="flex items-center gap-2">
                                        <Input
                                            value={formData.subdomain}
                                            onChange={(e) => updateField('subdomain', e.target.value.toLowerCase())}
                                            placeholder="drpansare"
                                            className="max-w-[250px]"
                                        />
                                        <span className="text-slate-500 font-medium">.healthai.platform</span>
                                    </div>
                                    {subdomainStatus === 'checking' && <div className="flex items-center gap-1 text-sm text-slate-500"><Loader2 className="h-3 w-3 animate-spin" /> Checking...</div>}
                                    {subdomainStatus === 'available' && <div className="flex items-center gap-1 text-sm text-green-600"><CheckCircle className="h-3 w-3" /> Available</div>}
                                    {subdomainStatus === 'taken' && <div className="flex items-center gap-1 text-sm text-red-600"><XCircle className="h-3 w-3" /> Not available</div>}
                                </div>

                                <div className="space-y-2">
                                    <Label>City *</Label>
                                    <Input
                                        value={formData.city}
                                        onChange={(e) => updateField('city', e.target.value)}
                                        placeholder="Mumbai"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>State *</Label>
                                    <Select value={formData.state} onValueChange={(val) => updateField('state', val)}>
                                        <SelectTrigger><SelectValue placeholder="Select State" /></SelectTrigger>
                                        <SelectContent>
                                            {INDIAN_STATES.map(state => (
                                                <SelectItem key={state} value={state}>{state}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>

                        {/* Administrator Account */}
                        <div className="space-y-4">
                            <h3 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                                <User className="h-5 w-5 text-blue-600" />
                                Administrator Account
                            </h3>
                            <p className="text-sm text-slate-500">This user will have full access to manage the diagnostic center.</p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>First Name *</Label>
                                    <Input
                                        value={formData.adminFirstName}
                                        onChange={(e) => updateField('adminFirstName', e.target.value)}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Last Name *</Label>
                                    <Input
                                        value={formData.adminLastName}
                                        onChange={(e) => updateField('adminLastName', e.target.value)}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Email *</Label>
                                    <Input
                                        type="email"
                                        value={formData.adminEmail}
                                        onChange={(e) => updateField('adminEmail', e.target.value)}
                                        placeholder="admin@drpansare.com"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Phone *</Label>
                                    <Input
                                        value={formData.adminPhone}
                                        onChange={(e) => updateField('adminPhone', e.target.value)}
                                        placeholder="+91 9876543210"
                                    />
                                </div>

                                <div className="md:col-span-2 space-y-2">
                                    <Label>Password *</Label>
                                    <Input
                                        type="password"
                                        value={formData.adminPassword}
                                        onChange={(e) => updateField('adminPassword', e.target.value)}
                                        placeholder="Minimum 8 characters"
                                    />
                                </div>
                            </div>
                        </div>
                    </CardContent>

                    <CardFooter className="bg-slate-50 p-8 rounded-b-xl flex justify-between">
                        <Link href="/login">
                            <Button type="button" variant="outline">Already have an account? Sign In</Button>
                        </Link>
                        <Button type="submit" disabled={loading || subdomainStatus !== 'available'} className="bg-[#1E3A5F] hover:bg-[#2A4A6F]">
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                'Create Diagnostic Center'
                            )}
                        </Button>
                    </CardFooter>
                </form>
            </Card>
        </div>
    )
}
