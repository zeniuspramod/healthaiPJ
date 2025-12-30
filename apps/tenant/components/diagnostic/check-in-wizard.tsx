"use client"

import { useState, useEffect } from "react"
import {
    Card, CardContent, CardHeader, CardTitle,
    Button, Input, Label, Select,
    SelectContent, SelectItem, SelectTrigger, SelectValue,
    Tabs, TabsList, TabsTrigger, TabsContent,
    useToast, Badge
} from "@healthai/ui"
import { Search, ShoppingCart, User, CreditCard, CheckCircle2, ChevronRight, ChevronLeft, Loader2 } from "lucide-react"
import { FastTrackRegistrationForm } from "@/components/patients/fast-track-registration-form"
import { ReferringProviderDialog } from "@/components/diagnostic/referring-provider-dialog"
import { useTenantConfig } from "@/lib/hooks/use-tenant-config"

interface CheckInWizardProps {
    onComplete?: () => void
}

export function CheckInWizard({ onComplete }: CheckInWizardProps) {
    const { toast } = useToast()
    const { formatCurrency } = useTenantConfig()
    const [step, setStep] = useState(1)
    const [patient, setPatient] = useState<any>(null)
    const [cart, setCart] = useState<any[]>([])
    const [availableTests, setAvailableTests] = useState<any[]>([])
    const [availablePackages, setAvailablePackages] = useState<any[]>([])

    // Search State
    const [searchQuery, setSearchQuery] = useState("")
    const [searchResults, setSearchResults] = useState<any[]>([])
    const [isSearching, setIsSearching] = useState(false)

    // Referral State
    const [providers, setProviders] = useState<any[]>([])
    const [selectedProviderId, setSelectedProviderId] = useState<string>("")
    const [internalDoctorId, setInternalDoctorId] = useState<string>("")

    // Billing
    const [paymentMode, setPaymentMode] = useState("CASH")
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Rate List State
    const [rateLists, setRateLists] = useState<any[]>([])
    const [selectedRateList, setSelectedRateList] = useState<string>("")

    // Initial Data Fetch
    useEffect(() => {
        const init = async () => {
            // Fetch Providers
            try {
                const res = await fetch("/api/referrals/providers?active=true")
                if (res.ok) setProviders(await res.json())
            } catch (e) { console.error(e) }

            // Fetch Rate Lists
            try {
                const res = await fetch("/api/billing/rate-lists")
                if (res.ok) {
                    const data = await res.json()
                    setRateLists(data)
                    // Set default if exists? Or empty for Standard
                    const def = data.find((r: any) => r.isDefault)
                    if (def) setSelectedRateList(def.id)
                }
            } catch (e) { console.error(e) }

            // Fetch packages (assuming packages don't depend on rate list for now)
            try {
                const pkgRes = await fetch("/api/laboratory/packages")
                if (pkgRes.ok) setAvailablePackages(await pkgRes.json())
            } catch (e) { console.error(e) }
        }
        init()
    }, [])

    // Fetch Tests when Rate List changes
    useEffect(() => {
        const fetchTests = async () => {
            try {
                let url = "/api/laboratory/tests?active=true"
                if (selectedRateList) url += `&rateListId=${selectedRateList}`

                const res = await fetch(url)
                if (res.ok) setAvailableTests(await res.json())

            } catch (e) { console.error(e) }
        }
        fetchTests()
    }, [selectedRateList])

    const handleSearch = async () => {
        if (!searchQuery) return
        setIsSearching(true)
        try {
            const res = await fetch(`/api/patients?search=${searchQuery}`)
            if (res.ok) {
                const data = await res.json()
                setSearchResults(data.patients || [])
            }
        } catch (e) { toast({ title: "Search failed", variant: "destructive" }) }
        finally { setIsSearching(false) }
    }

    const addToCart = (item: any, type: 'TEST' | 'PACKAGE') => {
        setCart([...cart, { ...item, type }])
        toast({ title: "Added to cart", description: item.name })
    }

    const removeFromCart = (index: number) => {
        const newCart = [...cart]
        newCart.splice(index, 1)
        setCart(newCart)
    }

    const totalAmount = cart.reduce((sum, item) => sum + item.price, 0)

    const handleCheckout = async () => {
        if (!patient) return toast({ title: "No Patient", description: "Select a patient first", variant: "destructive" })
        if (cart.length === 0) return toast({ title: "Empty Cart", description: "Add tests to cart", variant: "destructive" })

        setIsSubmitting(true)
        try {
            const res = await fetch("/api/billing/invoices", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    patientId: patient.id,
                    referringProviderId: selectedProviderId || undefined,
                    items: cart.map(i => ({
                        id: i.id,
                        type: i.type,
                        name: i.name,
                        price: i.price
                    })),
                    paymentMode
                })
            })

            if (!res.ok) throw new Error("Checkout failed")

            toast({ title: "Check-in Successful", description: "Invoice and Lab Order created." })
            onComplete?.()
            // Reset wizard?
            setStep(1)
            setPatient(null)
            setCart([])
        } catch (error) {
            toast({ title: "Error", description: "Failed to complete check-in", variant: "destructive" })
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="flex gap-6 h-[600px]">
            {/* Left : Steps Content */}
            <div className="flex-1 space-y-6">

                {/* Step Indicator */}
                <div className="flex items-center space-x-4 text-sm font-medium">
                    <div className={`px-3 py-1 rounded-full ${step === 1 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>1. Patient</div>
                    <div className="h-px bg-border flex-1" />
                    <div className={`px-3 py-1 rounded-full ${step === 2 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>2. Tests</div>
                    <div className="h-px bg-border flex-1" />
                    <div className={`px-3 py-1 rounded-full ${step === 3 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>3. Referral</div>
                    <div className="h-px bg-border flex-1" />
                    <div className={`px-3 py-1 rounded-full ${step === 4 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>4. Pay</div>
                </div>

                <Card className="h-full">
                    <CardHeader>
                        <CardTitle>
                            {step === 1 && "Patient Identification"}
                            {step === 2 && "Select Tests & Packages"}
                            {step === 3 && "Referral Details"}
                            {step === 4 && "Review & Payment"}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="h-[400px] overflow-y-auto">

                        {step === 1 && (
                            <div className="space-y-4">
                                {patient ? (
                                    <div className="flex items-center justify-between p-4 border rounded-lg bg-primary/5">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                                                <User className="h-6 w-6 text-primary" />
                                            </div>
                                            <div>
                                                <div className="font-bold">{patient.firstName} {patient.lastName}</div>
                                                <div className="text-sm text-muted-foreground">{patient.phone} | Age: 34</div>
                                            </div>
                                        </div>
                                        <Button variant="outline" size="sm" onClick={() => setPatient(null)}>Change</Button>
                                    </div>
                                ) : (
                                    <Tabs defaultValue="search">
                                        <TabsList className="w-full">
                                            <TabsTrigger value="search" className="flex-1">Search Database</TabsTrigger>
                                            <TabsTrigger value="new" className="flex-1">New Patient</TabsTrigger>
                                        </TabsList>
                                        <TabsContent value="new" className="mt-4">
                                            <FastTrackRegistrationForm onSuccess={(id, data) => setPatient(data)} />
                                        </TabsContent>
                                        <TabsContent value="search" className="mt-4">
                                            <div className="flex gap-2">
                                                <Input
                                                    placeholder="Search by Name, Phone or MRN..."
                                                    value={searchQuery}
                                                    onChange={(e) => setSearchQuery(e.target.value)}
                                                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                                />
                                                <Button size="icon" onClick={handleSearch} disabled={isSearching}>
                                                    {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                                                </Button>
                                            </div>

                                            <div className="mt-4 space-y-2 max-h-[250px] overflow-y-auto">
                                                {searchResults.length > 0 ? (
                                                    searchResults.map(p => (
                                                        <div key={p.id} className="flex items-center justify-between p-3 border rounded hover:bg-muted cursor-pointer" onClick={() => setPatient(p)}>
                                                            <div>
                                                                <div className="font-medium">{p.firstName} {p.lastName}</div>
                                                                <div className="text-xs text-muted-foreground">{p.phone} | {p.mrn}</div>
                                                            </div>
                                                            <Button size="sm" variant="ghost">Select</Button>
                                                        </div>
                                                    ))
                                                ) : (
                                                    searchQuery && !isSearching && <div className="text-center text-sm text-muted-foreground">No patients found.</div>
                                                )}
                                            </div>
                                        </TabsContent>
                                    </Tabs>
                                )}
                            </div>
                        )}

                        {step === 2 && (
                            <div className="space-y-4">
                                <div className="flex gap-4">
                                    <div className="flex-1 relative">
                                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            placeholder="Search tests..."
                                            className="pl-9"
                                        />
                                    </div>
                                    <div className="w-[200px]">
                                        <Select value={selectedRateList} onValueChange={setSelectedRateList}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Price List" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="">Standard Rates</SelectItem>
                                                {rateLists.map(rl => (
                                                    <SelectItem key={rl.id} value={rl.id}>{rl.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <h4 className="mb-2 font-medium">Packages</h4>
                                        <div className="space-y-2">
                                            {availablePackages.map(pkg => (
                                                <div key={pkg.id} className="flex justify-between items-center p-2 border rounded hover:bg-muted cursor-pointer" onClick={() => addToCart(pkg, 'PACKAGE')}>
                                                    <div>
                                                        <div className="font-medium">{pkg.name}</div>
                                                        <div className="text-xs text-muted-foreground">{pkg.code}</div>
                                                    </div>
                                                    <Badge variant="outline">{formatCurrency(pkg.price)}</Badge>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="mb-2 font-medium">Individual Tests</h4>
                                        <div className="space-y-2 h-[350px] overflow-y-auto">
                                            {availableTests.map(test => (
                                                <div key={test.id} className="flex justify-between items-center p-2 border rounded hover:bg-muted cursor-pointer" onClick={() => addToCart(test, 'TEST')}>
                                                    <div>
                                                        <div className="font-medium">{test.name}</div>
                                                        <div className="text-xs text-muted-foreground">{test.code}</div>
                                                    </div>
                                                    <span className="text-sm font-medium">{formatCurrency(test.price)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {step === 3 && (
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <Label>Referring Doctor (External)</Label>
                                    <div className="flex gap-2">
                                        <Select value={selectedProviderId} onValueChange={setSelectedProviderId}>
                                            <SelectTrigger className="flex-1">
                                                <SelectValue placeholder="Select Referring Provider" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {providers.map(p => (
                                                    <SelectItem key={p.id} value={p.id}>{p.name} {p.clinicName ? `(${p.clinicName})` : ''}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <ReferringProviderDialog
                                            onSuccess={(newProvider) => {
                                                setProviders([...providers, newProvider])
                                                setSelectedProviderId(newProvider.id)
                                            }}
                                        />
                                    </div>
                                    <p className="text-xs text-muted-foreground">Select external doctor for commission tracking.</p>
                                </div>

                                <div className="space-y-2 opacity-50 pointer-events-none">
                                    <Label>Internal Doctor (Optional)</Label>
                                    <Select disabled>
                                        <SelectTrigger><SelectValue placeholder="Assign Internal Doctor" /></SelectTrigger>
                                    </Select>
                                </div>
                            </div>
                        )}

                        {step === 4 && (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center p-4 border rounded bg-muted/50">
                                    <span className="font-medium">Total Amount Due</span>
                                    <span className="text-2xl font-bold text-primary">{formatCurrency(totalAmount)}</span>
                                </div>

                                <div className="space-y-2">
                                    <Label>Payment Mode</Label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {['CASH', 'CARD', 'UPI', 'INSURANCE'].map(mode => (
                                            <div
                                                key={mode}
                                                className={`flex flex-col items-center justify-center p-3 border rounded cursor-pointer ${paymentMode === mode ? 'border-primary bg-primary/10' : 'hover:bg-muted'}`}
                                                onClick={() => setPaymentMode(mode)}
                                            >
                                                <CreditCard className="h-5 w-5 mb-1" />
                                                <span className="text-xs font-medium">{mode}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                    </CardContent>
                    <div className="flex justify-between p-6 border-t mt-auto">
                        <Button variant="ghost" disabled={step === 1} onClick={() => setStep(step - 1)}>
                            <ChevronLeft className="mr-2 h-4 w-4" /> Back
                        </Button>

                        {step < 4 ? (
                            <Button onClick={() => setStep(step + 1)} disabled={step === 1 && !patient}>
                                Next <ChevronRight className="ml-2 h-4 w-4" />
                            </Button>
                        ) : (
                            <Button onClick={handleCheckout} disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Confirm & Check-in
                            </Button>
                        )}
                    </div>
                </Card>
            </div>

            {/* Right: Cart Summary */}
            <div className="w-[300px]">
                <Card className="h-full flex flex-col">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <ShoppingCart className="h-5 w-5" /> Summary
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 overflow-y-auto">
                        {cart.length === 0 ? (
                            <div className="text-center text-muted-foreground py-8">Cart is empty</div>
                        ) : (
                            <div className="space-y-3">
                                {cart.map((item, idx) => (
                                    <div key={idx} className="flex justify-between items-start text-sm">
                                        <div>
                                            <div className="font-medium">{item.name}</div>
                                            <div className="text-xs text-muted-foreground">{item.type}</div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span>{formatCurrency(item.price)}</span>
                                            <div className="text-destructive cursor-pointer" onClick={() => removeFromCart(idx)}>×</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                    <div className="p-6 border-t bg-muted/20">
                        <div className="flex justify-between font-bold text-lg">
                            <span>Total</span>
                            <span>{formatCurrency(totalAmount)}</span>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    )
}
