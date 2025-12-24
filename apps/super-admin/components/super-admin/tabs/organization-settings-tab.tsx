"use client"

import { useState, useEffect, useMemo } from "react"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
    Button,
    Input,
    Label,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    useToast,
    Separator,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    Badge
} from "@healthai/ui"
import { Building2, MapPin, BadgeCheck, Loader2, Plus } from "lucide-react"
import useSWR, { mutate } from "swr"

const fetcher = (url: string) => fetch(url).then(res => res.json())

interface State {
    id: string
    code: string
    name: string
}

interface Country {
    id: string
    code: string
    name: string
    states: State[]
    // states: State[] // This will be removed if the lightweight endpoint is used for countries
}

export function OrganizationSettingsTab() {
    const { toast } = useToast()

    // Fetch Settings & Master Data
    const { data: settings, isLoading: isLoadingSettings } = useSWR('/api/settings/organization', fetcher)
    const { data: countries } = useSWR<Country[]>('/api/master/geography/countries', fetcher)

    const [formData, setFormData] = useState({
        companyName: "",
        taxId: "",
        addressLine1: "",
        city: "",
        state: "",
        postalCode: "",
        country: ""
    })

    // Lazy Load States
    // We need to resolve the Country Code from the Country Name if formData.country is a Name
    // But ideally formData.country SHOULD be a code.
    // The database stores "country" as String.
    // The wizard stored "USA", "India". My seed uses "US", "IN".
    // Let's assume we want to store ISO CODES ("US", "IN") in the DB for cleaner data, OR matching names?
    // The prompt said "update the database with all the countries...". I did that with Codes.
    // I should make the UI store CODES.

    const selectedCountryCode = useMemo(() => {
        if (!countries || !formData.country) return null;
        const c = countries.find(c => c.code === formData.country || c.name === formData.country);
        return c?.code;
    }, [countries, formData.country]);

    const { data: states } = useSWR<State[]>(
        selectedCountryCode ? `/api/master/geography/states?countryCode=${selectedCountryCode}` : null,
        fetcher
    )

    const [isSaving, setIsSaving] = useState(false)
    const [isBankingOpen, setIsBankingOpen] = useState(false)

    useEffect(() => {
        if (settings) {
            // If settings has "United States" (legacy name), try to map it to code "US" if possible or keep as is.
            // But for now just load what is there.
            setFormData({
                companyName: settings.companyName || "",
                taxId: settings.taxId || "",
                addressLine1: settings.addressLine1 || "",
                city: settings.city || "",
                state: settings.state || "",
                postalCode: settings.postalCode || "",
                country: settings.country || ""
            })
        }
    }, [settings])

    const handleSave = async () => {
        if (!formData.companyName) {
            toast({ title: "Validation Error", description: "Company Name is required.", variant: "destructive" })
            return
        }

        setIsSaving(true)
        try {
            const res = await fetch('/api/settings/organization', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (!res.ok) throw new Error('Failed to save')

            await mutate('/api/settings/organization')
            toast({ title: "Settings Saved", description: "Organization details updated successfully." })
        } catch (error) {
            console.error(error)
            toast({ title: "Error", description: "Failed to update settings.", variant: "destructive" })
        } finally {
            setIsSaving(false)
        }
    }

    const getTaxLabel = (countryCode: string) => {
        switch (countryCode) {
            case "IN":
            case "India": return "GSTIN"
            case "GB":
            case "UK": return "VAT Number"
            case "AU":
            case "Australia": return "ABN"
            default: return "Tax ID / EIN"
        }
    }

    if (isLoadingSettings) return <div className="p-8 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-primary" />
                    <CardTitle>Organization Profile</CardTitle>
                </div>
                <CardDescription>
                    Configure your organization's legal and billing details. These details will appear on invoices generated for tenants.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                        <Label>Organization / Company Name</Label>
                        <Input
                            value={formData.companyName}
                            onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                            placeholder="e.g. HealthAI Corp"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>{getTaxLabel(formData.country)}</Label>
                        <div className="relative">
                            <BadgeCheck className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                className="pl-9"
                                value={formData.taxId}
                                onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                                placeholder={`Enter ${getTaxLabel(formData.country)}`}
                            />
                        </div>
                    </div>
                </div>

                <Separator />

                <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <h3 className="font-medium">Operational Address</h3>
                    </div>

                    <div className="space-y-2">
                        <Label>Address Line 1</Label>
                        <Input
                            value={formData.addressLine1}
                            onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                            placeholder="Street Address"
                        />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="space-y-2">
                            <Label>Country</Label>
                            <Select
                                value={formData.country}
                                onValueChange={(v) => setFormData({ ...formData, country: v, state: "" })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Country" />
                                </SelectTrigger>
                                <SelectContent>
                                    {countries?.map((c) => (
                                        <SelectItem key={c.id} value={c.code || c.name}>{c.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>State / Region</Label>
                            {states && states.length > 0 ? (
                                <Select
                                    value={formData.state}
                                    onValueChange={(v) => setFormData({ ...formData, state: v })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select State" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {states.map((s) => (
                                            <SelectItem key={s.id} value={s.code || s.name}>{s.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            ) : (
                                <Input
                                    value={formData.state}
                                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                    placeholder="State Code"
                                />
                            )}
                            <p className="text-[10px] text-muted-foreground">Used for Tax Calculation</p>
                        </div>
                        <div className="space-y-2">
                            <Label>City</Label>
                            <Input
                                value={formData.city}
                                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                placeholder="City"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Postal Code</Label>
                            <Input
                                value={formData.postalCode}
                                onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                                placeholder="ZIP / PIN"
                            />
                        </div>
                    </div>
                </div>

                <Separator />

                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                            <h3 className="font-medium">Banking Configuration</h3>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setIsBankingOpen(true)}>
                            <Plus className="h-4 w-4 mr-2" /> Add Bank Account
                        </Button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        {settings?.bankingDetails?.map((bank: any) => (
                            <Card key={bank.id} className="bg-muted/50">
                                <CardContent className="p-4 space-y-2">
                                    <div className="flex justify-between items-start">
                                        <Badge variant="outline">{bank.countryCode}</Badge>
                                        {/* <Button variant="ghost" size="icon" className="h-6 w-6"><Trash2 className="h-3 w-3" /></Button> */}
                                    </div>
                                    <div className="font-semibold">{bank.bankName}</div>
                                    <div className="text-sm text-muted-foreground break-all">
                                        <span className="font-medium text-foreground">A/C:</span> {bank.accountNumber}
                                    </div>
                                    <div className="text-sm text-muted-foreground">
                                        <span className="font-medium text-foreground">Code:</span> {bank.routingCode}
                                    </div>
                                    <div className="text-sm text-muted-foreground">
                                        <span className="font-medium text-foreground">Beneficiary:</span> {bank.beneficiaryName}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                        {(!settings?.bankingDetails || settings.bankingDetails.length === 0) && (
                            <div className="col-span-2 text-center py-8 border-2 border-dashed rounded-lg text-muted-foreground text-sm">
                                No banking details configured. Please add one per operating country.
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex justify-end pt-4">
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : "Save Changes"}
                    </Button>
                </div>
            </CardContent>

            <AddBankingDialog
                open={isBankingOpen}
                onOpenChange={setIsBankingOpen}
                countries={countries || []}
                onSuccess={() => mutate('/api/settings/organization')}
            />
        </Card>
    )
}

function AddBankingDialog({ open, onOpenChange, countries, onSuccess }: { open: boolean, onOpenChange: (Open: boolean) => void, countries: Country[], onSuccess: () => void }) {
    const { toast } = useToast()
    const [isSaving, setIsSaving] = useState(false)
    const [formData, setFormData] = useState({
        countryCode: "",
        bankName: "",
        accountNumber: "",
        routingCode: "",
        swiftCode: "",
        beneficiaryName: ""
    })

    const handleSubmit = async () => {
        setIsSaving(true)
        try {
            const res = await fetch('/api/settings/organization/banking', {
                method: 'POST',
                body: JSON.stringify(formData)
            })

            if (!res.ok) throw new Error("Failed to save")

            toast({ title: "Bank Added", description: "Banking details saved successfully." })
            onSuccess()
            onOpenChange(false)
            setFormData({ countryCode: "", bankName: "", accountNumber: "", routingCode: "", swiftCode: "", beneficiaryName: "" })

        } catch (error) {
            toast({ title: "Error", description: "Failed to save banking details.", variant: "destructive" })
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add Bank Account</DialogTitle>
                    <DialogDescription>Add banking details for a specific country to be displayed on invoices.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                        <Label>Country</Label>
                        <Select onValueChange={(v) => setFormData({ ...formData, countryCode: v })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select Country" />
                            </SelectTrigger>
                            <SelectContent>
                                {countries.map(c => (
                                    <SelectItem key={c.id} value={c.code}>{c.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Bank Name</Label>
                        <Input placeholder="e.g. HDFC Bank" onChange={(e) => setFormData({ ...formData, bankName: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                        <Label>Account Number</Label>
                        <Input placeholder="Account Number" onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>IFSC / Routing Code</Label>
                            <Input placeholder="Code" onChange={(e) => setFormData({ ...formData, routingCode: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <Label>SWIFT Code (Optional)</Label>
                            <Input placeholder="SWIFT" onChange={(e) => setFormData({ ...formData, swiftCode: e.target.value })} />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label>Beneficiary Name</Label>
                        <Input placeholder="Account Holder Name" onChange={(e) => setFormData({ ...formData, beneficiaryName: e.target.value })} />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSubmit} disabled={isSaving}>
                        {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : "Save Details"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
