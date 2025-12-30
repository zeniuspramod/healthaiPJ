"use client"

import { useState, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Activity, Building2, CheckCircle, Database, Globe, Lock, Mail, Shield, User, Zap, Loader2, XCircle } from "lucide-react"
import { debounce } from "lodash"
import Link from "next/link"

const COUNTRY_STATES: Record<string, string[]> = {
    US: ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'],
    CA: ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador', 'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan', 'Yukon'],
    GB: ['England', 'Scotland', 'Wales', 'Northern Ireland'],
    AU: ['Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia'],
    IN: ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'],
};

const COUNTRY_VALIDATION: Record<string, { zipCode: { pattern: RegExp, placeholder: string, label: string }, phone: { pattern: RegExp, placeholder: string } }> = {
    US: {
        zipCode: { pattern: /^\d{5}(-\d{4})?$/, placeholder: 'e.g., 10001 or 10001-1234', label: 'ZIP Code' },
        phone: { pattern: /^(\+1\s?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/, placeholder: 'e.g., +1 (555) 123-4567' }
    },
    CA: {
        zipCode: { pattern: /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/, placeholder: 'e.g., K1A 0B1', label: 'Postal Code' },
        phone: { pattern: /^(\+1\s?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/, placeholder: 'e.g., +1 (555) 123-4567' }
    },
    GB: {
        zipCode: { pattern: /^[A-Z]{1,2}\d{1,2}[A-Z]?\s?\d[A-Z]{2}$/i, placeholder: 'e.g., SW1A 1AA', label: 'Postcode' },
        phone: { pattern: /^(\+44\s?)?(\(0\)\s?)?(\d{4}\s?\d{6}|\d{3}\s?\d{3}\s?\d{4})$/, placeholder: 'e.g., +44 20 7946 0958' }
    },
    AU: {
        zipCode: { pattern: /^\d{4}$/, placeholder: 'e.g., 2000', label: 'Postcode' },
        phone: { pattern: /^(\+61\s?)?(\(0\)\s?)?\d{1}\s?\d{4}\s?\d{4}$/, placeholder: 'e.g., +61 2 1234 5678' }
    },
    IN: {
        zipCode: { pattern: /^\d{6}$/, placeholder: 'e.g., 110001', label: 'PIN Code' },
        phone: { pattern: /^(\+91\s?)?\d{10}$/, placeholder: 'e.g., +91 9876543210' }
    },
    Other: {
        zipCode: { pattern: /^.+$/, placeholder: 'Enter postal code', label: 'Postal Code' },
        phone: { pattern: /^.+$/, placeholder: 'Enter phone number' }
    }
};

const TIMEZONES = [
    { value: 'UTC', label: 'UTC' },
    { value: 'America/New_York', label: 'Eastern Time (ET)' },
    { value: 'America/Chicago', label: 'Central Time (CT)' },
    { value: 'America/Denver', label: 'Mountain Time (MT)' },
    { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
    { value: 'America/Phoenix', label: 'Arizona Time (MST)' },
    { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
    { value: 'Pacific/Honolulu', label: 'Hawaii Time (HST)' },
    { value: 'Europe/London', label: 'London (GMT)' },
    { value: 'Europe/Paris', label: 'Paris (CET)' },
    { value: 'Asia/Dubai', label: 'Dubai (GST)' },
    { value: 'Asia/Kolkata', label: 'India (IST)' },
    { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
    { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
    { value: 'Australia/Sydney', label: 'Sydney (AEDT)' },
];

export default function SignupPage() {
    const router = useRouter()
    const [step, setStep] = useState(1)
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)

    const [error, setError] = useState<string | null>(null)
    const [phoneError, setPhoneError] = useState<string>('')
    const [zipError, setZipError] = useState<string>('')
    const [subdomainStatus, setSubdomainStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle')
    const [suggestions, setSuggestions] = useState<string[]>([])
    const [provisioningStep, setProvisioningStep] = useState<number>(0)
    // 0: Initial, 1: Creating Tenant, 2: Provisioning DB, 3: Creating Admin, 4: Complete
    const [provisioningLogs, setProvisioningLogs] = useState<string[]>([])

    const [subscriptionPlans, setSubscriptionPlans] = useState<any[]>([])
    const [loadingPlans, setLoadingPlans] = useState(false)
    const [plansError, setPlansError] = useState(false)

    // Master data state
    const [countries, setCountries] = useState<any[]>([])
    const [states, setStates] = useState<any[]>([])
    const [orgTypes, setOrgTypes] = useState<any[]>([])
    const [timezones, setTimezones] = useState<any[]>([])
    const [loadingMasterData, setLoadingMasterData] = useState(false)

    useEffect(() => {
        const fetchPlans = async () => {
            setLoadingPlans(true)
            setPlansError(false)
            try {
                const res = await fetch('/api/subscription-plans')
                if (!res.ok) throw new Error('Failed to fetch plans')
                const data = await res.json()
                setSubscriptionPlans(data.plans || [])

                // Set default plan if available and none selected
                if (data.plans && data.plans.length > 0 && !formData.deployment.subscriptionPlanId) {
                    updateDeploy('subscriptionPlanId', data.plans[0].id)
                }
            } catch (err) {
                console.error('Error loading plans:', err)
                setPlansError(true)
            } finally {
                setLoadingPlans(false)
            }
        }

        // Only fetch when step reaches subscription selection (Step 3)
        if (step === 3) {
            fetchPlans()
        }
    }, [step])

    // Fetch master data on mount
    // TODO: Re-enable when API endpoints are properly configured
    /*
    useEffect(() => {
        const fetchMasterData = async () => {
            setLoadingMasterData(true)
            try {
                const [countriesRes, orgTypesRes, timezonesRes] = await Promise.all([
                    fetch('/api/master/geography/countries'),
                    fetch('/api/master/organization-types'),
                    fetch('/api/master/timezones')
                ])

                if (countriesRes.ok) {
                    const data = await countriesRes.json()
                    setCountries(Array.isArray(data) ? data : data.countries || [])
                } else {
                    console.error('Failed to fetch countries:', countriesRes.status, countriesRes.statusText)
                }
                if (orgTypesRes.ok) {
                    setOrgTypes(await orgTypesRes.json())
                } else {
                    console.error('Failed to fetch org types:', orgTypesRes.status, orgTypesRes.statusText)
                }
                if (timezonesRes.ok) {
                    setTimezones(await timezonesRes.json())
                } else {
                    console.error('Failed to fetch timezones:', timezonesRes.status, timezonesRes.statusText)
                }
            } catch (error) {
                console.error('Error fetching master data:', error)
                // Set error message for user
                setError('Failed to load form data. Please refresh the page.')
            } finally {
                setLoadingMasterData(false)
            }
        }

        fetchMasterData()
    }, [])
    */

    const [formData, setFormData] = useState({
        organization: {
            name: "",
            type: "clinic",
            email: "",
            phone: "",
            street: "",
            city: "",
            state: "",
            zipCode: "",
            country: "US",
            timezone: "UTC"
        },
        admin: {
            firstName: "",
            lastName: "",
            email: "",
            phone: "",
            password: ""
        },
        deployment: {
            model: "shared",
            subdomain: "",
            subscriptionPlanId: "basic"
        }
    })


    // Carousel state
    const [currentPlanIndex, setCurrentPlanIndex] = useState(0)
    const PLANS_PER_PAGE = 3

    const nextPlanPage = useCallback(() => {
        if (subscriptionPlans.length > PLANS_PER_PAGE && currentPlanIndex + PLANS_PER_PAGE < subscriptionPlans.length) {
            setCurrentPlanIndex(prev => prev + 1)
        }
    }, [currentPlanIndex, subscriptionPlans.length])

    const prevPlanPage = useCallback(() => {
        if (currentPlanIndex > 0) {
            setCurrentPlanIndex(prev => prev - 1)
        }
    }, [currentPlanIndex])

    const updateOrg = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, organization: { ...prev.organization, [field]: value } }))
        if (field === 'country') {
            // Reset state, zip, phone on country change
            setFormData(prev => ({
                ...prev,
                organization: {
                    ...prev.organization,
                    country: value,
                    state: '',
                    zipCode: '',
                    phone: ''
                }
            }))
            setPhoneError('')
            setZipError('')
        }
    }

    const updateAdmin = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, admin: { ...prev.admin, [field]: value } }))
    }

    const updateDeploy = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, deployment: { ...prev.deployment, [field]: value } }))
        if (field === 'subdomain') {
            checkSubdomain(value)
        }
    }

    // Fetch states when country changes
    // TODO: Re-enable when API endpoints are properly configured
    /*
    useEffect(() => {
        const fetchStates = async () => {
            if (!formData.organization.country) {
                setStates([])
                return
            }

            try {
                const res = await fetch(`/api/master/geography/states?countryCode=${formData.organization.country}`)
                if (res.ok) {
                    setStates(await res.json())
                } else {
                    setStates([])
                }
            } catch (error) {
                console.error('Error fetching states:', error)
                setStates([])
            }
        }

        fetchStates()
    }, [formData.organization.country])
    */

    // Debounced subdomain check
    const checkSubdomain = useCallback(debounce(async (subdomain: string) => {
        if (!subdomain || subdomain.length < 3) {
            setSubdomainStatus('idle')
            setSuggestions([])
            return
        }
        setSubdomainStatus('checking')
        setSuggestions([])

        try {
            const res = await fetch(`/api/check-subdomain?subdomain=${encodeURIComponent(subdomain)}`)
            const data = await res.json()

            if (data.available) {
                setSubdomainStatus('available')
            } else {
                setSubdomainStatus('taken')
                if (data.suggestions) {
                    setSuggestions(data.suggestions)
                }
            }
        } catch (error) {
            console.error("Subdomain check failed", error)
            // Fallback or just leave as checking/idle? 
            // Better to show error or reset
            setSubdomainStatus('idle')
        }
    }, 500), [])

    const handleNext = () => {
        if (step === 1) {
            const { name, email, street, city, state, zipCode, phone } = formData.organization
            if (!name || !email || !street || !city || !state || !zipCode || !phone) {
                setError("Please fill in all required organization fields")
                return
            }
            if (phoneError || zipError) {
                setError("Please fix the validation errors before proceeding")
                return
            }
        }
        if (step === 2) {
            const { firstName, lastName, email, password } = formData.admin
            if (!firstName || !lastName || !email || !password) {
                setError("Please fill in all required administrator fields, including password")
                return
            }
            if (password.length < 8) {
                setError("Password must be at least 8 characters long")
                return
            }
        }
        if (step === 4) {
            if (!formData.deployment.subdomain) {
                setError("Subdomain is required for your portal URL")
                return
            }
        }
        setError(null)
        setStep(prev => prev + 1)
    }

    const handleBack = () => {
        setError(null)
        setStep(prev => prev - 1)
    }

    const handleSubmit = async () => {
        setLoading(true)
        setError(null)
        setStep(6) // Move to provisioning step
        setProvisioningStep(1)
        setProvisioningLogs(prev => [...prev, "Creating tenant organization record..."])

        try {
            // Start the actual API call
            const apiCall = fetch('/api/register-tenant', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            // Simulate progress for better UX (since the backend call is monolithic)
            // Wait a bit for "Creating Tenant" visual
            await new Promise(r => setTimeout(r, 1500))

            if (formData.deployment.model === 'isolated') {
                setProvisioningStep(2)
                setProvisioningLogs(prev => [...prev, "Provisioning isolated database instance...", "This process may take up to 30 seconds..."])
                // Simulated DB provisioning time or wait for real API if it's slow
                await new Promise(r => setTimeout(r, 2000))
            } else {
                setProvisioningLogs(prev => [...prev, "Configuring shared database schema..."])
                await new Promise(r => setTimeout(r, 1000))
            }

            setProvisioningStep(3)
            setProvisioningLogs(prev => [...prev, "Creating administrator account...", "Setting up security policies..."])

            // Wait for the actual API to finish
            const res = await apiCall
            const data = await res.json()

            if (!res.ok) throw new Error(data.error || 'Registration failed')

            setProvisioningStep(4)
            setProvisioningLogs(prev => [...prev, "Setup complete! Redirecting to your portal..."])
            setSuccess(true)

            // Redirect to subdomain
            setTimeout(() => {
                const protocol = window.location.protocol
                // In dev, we use localhost:3001. In prod, we'd use .healthai.platform
                // For local dev with subdomains, assuming subdomain.localhost:3001 works if hosts file is set,
                // otherwise just localhost:3001?
                // The user explicitly requested: <subdomain>.localhost:3001
                const host = window.location.host // localhost:3001
                const port = window.location.port ? `:${window.location.port}` : ''

                // Construct URL: http://subdomain.localhost:3001
                // Note: Provide fallback if running on weird host
                const baseUrl = host.includes('localhost') ? 'localhost' : 'healthai.platform'
                const redirectUrl = `${protocol}//${formData.deployment.subdomain}.${baseUrl}${port}/login?registered=true`

                window.location.href = redirectUrl
            }, 3000)

        } catch (err: any) {
            setError(err.message)
            setProvisioningStep(0) // Reset to allow retry or showing error state clearly
            setStep(5) // Go back to review
        } finally {
            setLoading(false)
        }
    }

    // Get price for selected country (regional pricing support)
    const getPlanPrice = (plan: any) => {
        // 1. Regional Price
        const regional = plan.pricing?.find((p: any) => p.countryCode === formData.organization.country);
        if (regional) return { price: regional.price, currency: regional.currency };

        // 2. Global Price
        const global = plan.pricing?.find((p: any) => !p.countryCode);
        if (global) return { price: global.price, currency: global.currency };

        // 3. Legacy Fallback
        return { price: plan.price, currency: plan.currency };
    }

    const countryValidation = COUNTRY_VALIDATION[formData.organization.country] || COUNTRY_VALIDATION.Other
    const availableStates = COUNTRY_STATES[formData.organization.country] || []

    const validatePhone = (phone: string) => {
        if (!phone) {
            setPhoneError('')
            return
        }
        if (!countryValidation.phone.pattern.test(phone)) {
            setPhoneError(`Invalid phone format for ${formData.organization.country}.${countryValidation.phone.placeholder}`)
        } else {
            setPhoneError('')
        }
    }

    const validateZipCode = (zipCode: string) => {
        if (!zipCode) {
            setZipError('')
            return
        }
        if (!countryValidation.zipCode.pattern.test(zipCode)) {
            setZipError(`Invalid ${countryValidation.zipCode.label.toLowerCase()} format for ${formData.organization.country}.${countryValidation.zipCode.placeholder}`)
        } else {
            setZipError('')
        }
    }

    // ... (rest of validations and handlers)

    // ... (render)
    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-4xl shadow-xl">
                <CardHeader className="bg-[#1E3A5F] text-white rounded-t-xl p-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-2xl font-bold flex items-center gap-2">
                                <Activity className="h-6 w-6 text-[#FF6B35]" />
                                Register Your Organization
                            </CardTitle>
                            <CardDescription className="text-white/70 mt-2">
                                Join HealthAI Platform - Step {step} of 5
                            </CardDescription>
                        </div>
                        {/* Step Indicators */}
                        <div className="flex gap-2">
                            {[1, 2, 3, 4, 5].map(i => (
                                <div key={i} className={`h - 2 w - 12 rounded - full transition - colors ${i <= step ? 'bg-[#FF6B35]' : 'bg-white/20'} `} />
                            ))}
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="p-8">
                    {error && (
                        <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6 flex items-center gap-2 border border-red-200">
                            <Shield className="h-4 w-4" />
                            {error}
                        </div>
                    )}

                    {step === 1 && (
                        <div className="space-y-6">
                            <h3 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                                <Building2 className="h-5 w-5 text-blue-600" />
                                Organization Details
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label>Organization Name *</Label>
                                    <Input value={formData.organization.name} onChange={(e) => updateOrg('name', e.target.value)} placeholder="Acme Health Clinic" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Type *</Label>
                                    <Select value={formData.organization.type} onValueChange={(val: string) => updateOrg('type', val)}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="clinic">Clinic</SelectItem>
                                            <SelectItem value="hospital">Hospital</SelectItem>
                                            <SelectItem value="practice">Private Practice</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Official Email *</Label>
                                    <Input type="email" value={formData.organization.email} onChange={(e) => updateOrg('email', e.target.value)} placeholder="admin@acmehealth.com" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Phone *</Label>
                                    <Input
                                        value={formData.organization.phone}
                                        onChange={(e) => {
                                            updateOrg('phone', e.target.value)
                                            validatePhone(e.target.value)
                                        }}
                                        onBlur={(e) => validatePhone(e.target.value)}
                                        placeholder={countryValidation.phone.placeholder}
                                        className={phoneError ? 'border-destructive' : ''}
                                    />
                                    {phoneError && <p className="text-xs text-red-500">{phoneError}</p>}
                                </div>
                                <div className="space-y-2">
                                    <Label>Country *</Label>
                                    <Select value={formData.organization.country} onValueChange={(val: string) => updateOrg('country', val)}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="US">United States</SelectItem>
                                            <SelectItem value="CA">Canada</SelectItem>
                                            <SelectItem value="GB">United Kingdom</SelectItem>
                                            <SelectItem value="AU">Australia</SelectItem>
                                            <SelectItem value="IN">India</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Timezone</Label>
                                    <Select value={formData.organization.timezone} onValueChange={(val: string) => updateOrg('timezone', val)}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {TIMEZONES.map(tz => (
                                                <SelectItem key={tz.value} value={tz.value}>{tz.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2 md:col-span-2">
                                    <Label>Street Address *</Label>
                                    <Input value={formData.organization.street} onChange={(e) => updateOrg('street', e.target.value)} placeholder="123 Medical Plaza" />
                                </div>
                                <div className="space-y-2">
                                    <Label>City *</Label>
                                    <Input value={formData.organization.city} onChange={(e) => updateOrg('city', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label>State/Province *</Label>
                                    {availableStates.length > 0 ? (
                                        <Select value={formData.organization.state} onValueChange={(val: string) => updateOrg('state', val)}>
                                            <SelectTrigger><SelectValue placeholder="Select State" /></SelectTrigger>
                                            <SelectContent>
                                                {availableStates.map(state => (
                                                    <SelectItem key={state} value={state}>{state}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    ) : (
                                        <Input value={formData.organization.state} onChange={(e) => updateOrg('state', e.target.value)} />
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <Label>{countryValidation.zipCode.label} *</Label>
                                    <Input
                                        value={formData.organization.zipCode}
                                        onChange={(e) => {
                                            updateOrg('zipCode', e.target.value)
                                            validateZipCode(e.target.value)
                                        }}
                                        onBlur={(e) => validateZipCode(e.target.value)}
                                        placeholder={countryValidation.zipCode.placeholder}
                                        className={zipError ? 'border-destructive' : ''}
                                    />
                                    {zipError && <p className="text-xs text-red-500">{zipError}</p>}
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-6">
                            <h3 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                                <User className="h-5 w-5 text-blue-600" />
                                <User className="h-5 w-5 text-blue-600" />
                                Administrator Account
                            </h3>
                            <p className="text-sm text-slate-500">This user will have full access to manage the organization.</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label>First Name *</Label>
                                    <Input value={formData.admin.firstName} onChange={(e) => updateAdmin('firstName', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Last Name *</Label>
                                    <Input value={formData.admin.lastName} onChange={(e) => updateAdmin('lastName', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Admin Email *</Label>
                                    <Input type="email" value={formData.admin.email} onChange={(e) => updateAdmin('email', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Direct Phone</Label>
                                    <Input value={formData.admin.phone} onChange={(e) => updateAdmin('phone', e.target.value)} />
                                </div>
                                <div className="space-y-2 md:col-span-2">
                                    <Label>Create Password *</Label>
                                    <Input type="password" value={formData.admin.password} onChange={(e) => updateAdmin('password', e.target.value)} placeholder="Minimum 8 characters" />
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-6">
                            <h3 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                                <Activity className="h-5 w-5 text-blue-600" />
                                Select Subscription Plan
                            </h3>
                            <div className="relative">
                                {loadingPlans ? (
                                    <div className="flex justify-center py-12">
                                        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
                                    </div>
                                ) : plansError ? (
                                    <div className="text-center text-red-500 py-8">
                                        Failed to load plans. Please try again.
                                    </div>
                                ) : subscriptionPlans.length > 0 ? (
                                    <>
                                        {/* Navigation Arrows */}
                                        {subscriptionPlans.length > PLANS_PER_PAGE && (
                                            <>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="absolute left-[-1.5rem] top-1/2 -translate-y-1/2 z-10 h-8 w-8 rounded-full bg-white shadow-md border-slate-200"
                                                    onClick={prevPlanPage}
                                                    disabled={currentPlanIndex === 0}
                                                >
                                                    <span className="sr-only">Previous</span>
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="m15 18-6-6 6-6" /></svg>
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    className="absolute right-[-1.5rem] top-1/2 -translate-y-1/2 z-10 h-8 w-8 rounded-full bg-white shadow-md border-slate-200"
                                                    onClick={nextPlanPage}
                                                    disabled={currentPlanIndex + PLANS_PER_PAGE >= subscriptionPlans.length}
                                                >
                                                    <span className="sr-only">Next</span>
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="m9 18 6-6-6-6" /></svg>
                                                </Button>
                                            </>
                                        )}

                                        <div className="grid md:grid-cols-3 gap-6 overflow-hidden">
                                            {subscriptionPlans.slice(currentPlanIndex, currentPlanIndex + PLANS_PER_PAGE).map(plan => (
                                                <div
                                                    key={plan.id}
                                                    className={`p - 6 border - 2 rounded - xl cursor - pointer transition - all ${formData.deployment.subscriptionPlanId === plan.id ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:border-blue-300'} `}
                                                    onClick={() => updateDeploy('subscriptionPlanId', plan.id)}
                                                >
                                                    <div className="flex justify-between items-start mb-2">
                                                        <h4 className="font-bold text-lg">{plan.name}</h4>
                                                        {formData.deployment.subscriptionPlanId === plan.id && <CheckCircle className="h-5 w-5 text-blue-600" />}
                                                    </div>
                                                    <div className="text-2xl font-bold mb-2">
                                                        {(() => {
                                                            const { price, currency } = getPlanPrice(plan);
                                                            const symbol = currency === 'USD' ? '$' : currency === 'INR' ? '₹' : currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : currency;
                                                            return `${symbol}${price}`;
                                                        })()}
                                                        <span className="text-sm font-normal text-slate-500">/{plan.billingCycle}</span>
                                                    </div>
                                                    <p className="text-sm text-slate-600 mb-4">{plan.description}</p>

                                                    {/* License Types Breakdown */}
                                                    {plan.licenseTypes && plan.licenseTypes.length > 0 && (
                                                        <div className="space-y-1 mt-2 pt-2 border-t border-slate-200/50">
                                                            {plan.licenseTypes.map((lt: any) => (
                                                                <div key={lt.id} className="text-xs text-slate-500 flex justify-between">
                                                                    <span>{lt.name}</span>
                                                                    <span className="font-medium">{lt.quantity}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-center text-slate-500 py-8">
                                        No subscription plans available.
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="space-y-6">
                            <h3 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                                <Database className="h-5 w-5 text-blue-600" />
                                Deployment & Subdomain
                            </h3>

                            <div className="space-y-4 p-6 bg-slate-50 border border-slate-200 rounded-lg">
                                <div>
                                    <Label className="text-base font-semibold">Tenant Portal URL *</Label>
                                    <p className="text-sm text-slate-500 mb-2">Choose a unique subdomain for your organization.</p>
                                    <div className="flex items-center gap-2">
                                        <Input
                                            value={formData.deployment.subdomain}
                                            onChange={(e) => updateDeploy('subdomain', e.target.value.toLowerCase())}
                                            placeholder="myclinic"
                                            className="max-w-[300px]"
                                        />
                                        <span className="text-slate-500 font-medium">.healthai.platform</span>
                                    </div>
                                    {subdomainStatus === 'checking' && <div className="flex items-center gap-1 text-sm text-slate-500 mt-1"><Loader2 className="h-3 w-3 animate-spin" /> Checking...</div>}
                                    {subdomainStatus === 'available' && <div className="flex items-center gap-1 text-sm text-green-600 mt-1"><CheckCircle className="h-3 w-3" /> Available</div>}
                                    {subdomainStatus === 'taken' && (
                                        <div className="mt-2 space-y-2">
                                            <div className="flex items-center gap-1 text-sm text-red-600"><XCircle className="h-3 w-3" /> Not available</div>
                                            {suggestions.length > 0 && (
                                                <div className="text-sm">
                                                    <p className="text-slate-500 mb-1">Try these instead:</p>
                                                    <div className="flex flex-wrap gap-2">
                                                        {suggestions.map(s => (
                                                            <button
                                                                key={s}
                                                                onClick={() => updateDeploy('subdomain', s)}
                                                                className="px-2 py-1 bg-blue-50 text-blue-600 rounded-md text-xs hover:bg-blue-100 transition-colors"
                                                            >
                                                                {s}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                <div
                                    className={`p - 6 border - 2 rounded - xl cursor - pointer transition - all ${formData.deployment.model === 'shared' ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:border-blue-300'} `}
                                    onClick={() => updateDeploy('model', 'shared')}
                                >
                                    <div className="flex items-start justify-between mb-4">
                                        <Database className="h-8 w-8 text-blue-600" />
                                        {formData.deployment.model === 'shared' && <CheckCircle className="h-6 w-6 text-blue-600" />}
                                    </div>
                                    <h4 className="font-bold text-lg mb-2">Shared Cloud</h4>
                                    <p className="text-sm text-slate-600">
                                        Cost-effective multi-tenant infrastructure. Best for clinics and small practices.
                                    </p>
                                </div>

                                <div
                                    className={`p - 6 border - 2 rounded - xl cursor - pointer transition - all ${formData.deployment.model === 'isolated' ? 'border-purple-600 bg-purple-50' : 'border-slate-200 hover:border-purple-300'} `}
                                    onClick={() => updateDeploy('model', 'isolated')}
                                >
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="flex gap-2">
                                            <Database className="h-8 w-8 text-purple-600" />
                                            <Lock className="h-4 w-4 text-purple-600" />
                                        </div>
                                        {formData.deployment.model === 'isolated' && <CheckCircle className="h-6 w-6 text-purple-600" />}
                                    </div>
                                    <h4 className="font-bold text-lg mb-2">Isolated Database</h4>
                                    <p className="text-sm text-slate-600">
                                        Dedicated database with enhanced security and compliance. Best for hospitals.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 5 && (
                        <div className="space-y-6">
                            <h3 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                                <CheckCircle className="h-5 w-5 text-blue-600" />
                                Review & Confirm
                            </h3>

                            <div className="bg-slate-50 p-6 rounded-lg space-y-4">
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <span className="block text-slate-500">Organization</span>
                                        <span className="font-medium">{formData.organization.name}</span>
                                    </div>
                                    <div>
                                        <span className="block text-slate-500">Type</span>
                                        <span className="capitalize font-medium">{formData.organization.type}</span>
                                    </div>
                                    <div>
                                        <span className="block text-slate-500">Address</span>
                                        <span className="font-medium">{formData.organization.street}, {formData.organization.city}</span>
                                    </div>
                                    <div>
                                        <span className="block text-slate-500">Country</span>
                                        <span className="font-medium">{formData.organization.country}</span>
                                    </div>
                                    <div>
                                        <span className="block text-slate-500">Administrator</span>
                                        <span className="font-medium">{formData.admin.firstName} {formData.admin.lastName}</span>
                                    </div>
                                    <div>
                                        <span className="block text-slate-500">Email</span>
                                        <span className="font-medium">{formData.admin.email}</span>
                                    </div>
                                    <div>
                                        <span className="block text-slate-500">Selected Plan</span>
                                        <span className="capitalize font-medium text-blue-600">{formData.deployment.subscriptionPlanId}</span>
                                    </div>
                                    <div>
                                        <span className="block text-slate-500">Deployment</span>
                                        <span className="capitalize font-medium text-blue-600">{formData.deployment.model} Model</span>
                                    </div>
                                    <div>
                                        <span className="block text-slate-500">Subdomain</span>
                                        <span className="font-mono">{formData.deployment.subdomain}.healthai.platform</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 p-4 bg-blue-50 text-blue-800 rounded-lg text-sm">
                                <Zap className="h-4 w-4" />
                                By clicking "Create Account", you agree to our Terms of Service and Privacy Policy.
                            </div>
                        </div>
                    )}

                    {step === 6 && (
                        <div className="space-y-8 py-8">
                            <div className="text-center">
                                <h3 className="text-2xl font-bold text-[#1E3A5F] mb-2">Setting Up Your Workspace</h3>
                                <p className="text-slate-500">Please wait while we provision your secure environment.</p>
                            </div>

                            <div className="space-y-6 max-w-md mx-auto">
                                {/* Tenant Record */}
                                <div className="flex items-center gap-4">
                                    <div className={`h - 8 w - 8 rounded - full flex items - center justify - center transition - colors ${provisioningStep > 1 ? 'bg-green-100 text-green-600' : provisioningStep === 1 ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-400'} `}>
                                        {provisioningStep > 1 ? <CheckCircle className="h-5 w-5" /> : provisioningStep === 1 ? <Loader2 className="h-5 w-5 animate-spin" /> : <Building2 className="h-5 w-5" />}
                                    </div>
                                    <div className="flex-1">
                                        <h4 className={`font - medium ${provisioningStep >= 1 ? 'text-slate-900' : 'text-slate-400'} `}>Creating Organization Record</h4>
                                        {provisioningStep === 1 && <p className="text-xs text-blue-600 animate-pulse">Processing...</p>}
                                    </div>
                                </div>

                                {/* Database */}
                                <div className="flex items-center gap-4">
                                    <div className={`h - 8 w - 8 rounded - full flex items - center justify - center transition - colors ${provisioningStep > 2 ? 'bg-green-100 text-green-600' : provisioningStep === 2 ? 'bg-purple-100 text-purple-600' : 'bg-slate-100 text-slate-400'} `}>
                                        {provisioningStep > 2 ? <CheckCircle className="h-5 w-5" /> : provisioningStep === 2 ? <Loader2 className="h-5 w-5 animate-spin" /> : <Database className="h-5 w-5" />}
                                    </div>
                                    <div className="flex-1">
                                        <h4 className={`font - medium ${provisioningStep >= 2 ? 'text-slate-900' : 'text-slate-400'} `}>
                                            {formData.deployment.model === 'isolated' ? 'Provisioning Isolated Database' : 'Configuring Shared Schema'}
                                        </h4>
                                        {provisioningStep === 2 && <p className="text-xs text-purple-600 animate-pulse">Deploying resources...</p>}
                                    </div>
                                </div>

                                {/* Admin */}
                                <div className="flex items-center gap-4">
                                    <div className={`h - 8 w - 8 rounded - full flex items - center justify - center transition - colors ${provisioningStep > 3 ? 'bg-green-100 text-green-600' : provisioningStep === 3 ? 'bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-400'} `}>
                                        {provisioningStep > 3 ? <CheckCircle className="h-5 w-5" /> : provisioningStep === 3 ? <Loader2 className="h-5 w-5 animate-spin" /> : <User className="h-5 w-5" />}
                                    </div>
                                    <div className="flex-1">
                                        <h4 className={`font - medium ${provisioningStep >= 3 ? 'text-slate-900' : 'text-slate-400'} `}>Creating Administrator Account</h4>
                                        {provisioningStep === 3 && <p className="text-xs text-orange-600 animate-pulse">Setting up permissions...</p>}
                                    </div>
                                </div>
                            </div>

                            <div className="bg-slate-900 text-slate-300 p-4 rounded-lg font-mono text-xs h-32 overflow-y-auto">
                                {provisioningLogs.map((log, i) => (
                                    <div key={i} className="mb-1">&gt; {log}</div>
                                ))}
                                {provisioningStep < 4 && <div className="animate-pulse">&gt; ...</div>}
                            </div>
                        </div>
                    )}

                </CardContent>


                <CardFooter className="bg-slate-50 p-6 rounded-b-xl flex justify-between border-t border-slate-200">
                    <Button variant="outline" onClick={handleBack} disabled={step === 1 || loading}>
                        Back
                    </Button>

                    {step < 5 ? (
                        <Button onClick={handleNext} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                            Continue
                        </Button>
                    ) : step === 5 ? (
                        <Button onClick={handleSubmit} disabled={loading} className="bg-green-600 hover:bg-green-700 w-32">
                            {loading ? (
                                <>
                                    <Activity className="mr-2 h-4 w-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                "Create Account"
                            )}
                        </Button>
                    ) : null}
                </CardFooter>
            </Card>
        </div>
    )
}

