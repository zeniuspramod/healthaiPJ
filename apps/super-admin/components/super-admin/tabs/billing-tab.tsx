"use client"

import { useState, useEffect } from "react"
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
    Badge,
    useToast
} from "@healthai/ui"
import { CreditCard, Building, Loader2 } from "lucide-react"
import useSWR, { mutate } from "swr"

interface BillingTabProps {
    tenantId: string
    tenantName: string
}

const fetcher = (url: string) => fetch(url).then(res => res.json())

export function BillingTab({ tenantId, tenantName }: BillingTabProps) {
    const { toast } = useToast()
    const { data: profile, isLoading } = useSWR(`/api/tenants/${tenantId}/billing`, fetcher)

    const [formData, setFormData] = useState({
        legalName: "",
        taxId: "",
        addressLine1: "",
        country: "USA",
        state: "",
    })

    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        if (profile) {
            setFormData({
                legalName: profile.legalName || tenantName,
                taxId: profile.taxId || "",
                addressLine1: profile.addressLine1 || "",
                country: profile.country || "USA",
                state: profile.state || ""
            })
        }
    }, [profile, tenantName])

    const handleSave = async () => {
        setIsSaving(true)
        try {
            const res = await fetch(`/api/tenants/${tenantId}/billing`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (!res.ok) throw new Error('Failed to save')

            await mutate(`/api/tenants/${tenantId}/billing`)
            toast({ title: "Profile Saved", description: "Billing details updated successfully." })
        } catch (error) {
            toast({ title: "Error", description: "Failed to update profile.", variant: "destructive" })
        } finally {
            setIsSaving(false)
        }
    }

    const countries = ["USA", "India", "UK", "Canada", "Australia"]

    const getTaxLabel = (country: string) => {
        switch (country) {
            case "India": return "GSTIN"
            case "UK": return "VAT Number"
            case "Australia": return "ABN"
            default: return "Tax ID / EIN"
        }
    }

    if (isLoading) return <div className="p-8 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>

    return (
        <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
                {/* Billing Profile */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <Building className="h-5 w-5 text-primary" />
                            <CardTitle>Billing Profile</CardTitle>
                        </div>
                        <CardDescription>Legal entity details for taxation and invoicing</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Legal Entity Name</Label>
                            <Input
                                value={formData.legalName}
                                onChange={(e) => setFormData({ ...formData, legalName: e.target.value })}
                                placeholder="Registered Company Name"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Country</Label>
                                <Select
                                    value={formData.country}
                                    onValueChange={(v) => setFormData({ ...formData, country: v })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {countries.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>State / Region</Label>
                                <Input
                                    value={formData.state}
                                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                    placeholder="e.g. Maharashtra"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Billing Address</Label>
                            <Input
                                value={formData.addressLine1}
                                onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                                placeholder="Street Address"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>{getTaxLabel(formData.country)}</Label>
                            <Input
                                value={formData.taxId}
                                onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                                placeholder={`Enter ${getTaxLabel(formData.country)}`}
                            />
                        </div>

                        <Button className="w-full" onClick={handleSave} disabled={isSaving}>
                            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : "Save Profile"}
                        </Button>
                    </CardContent>
                </Card>

                {/* Payment Methods */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <CreditCard className="h-5 w-5 text-primary" />
                            <CardTitle>Payment Method</CardTitle>
                        </div>
                        <CardDescription>Manage cards and payment details (Mocked for Demo)</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex items-center justify-between p-4 border rounded-lg bg-gray-50">
                            <div className="flex items-center gap-3">
                                <div className="h-8 w-12 bg-white border rounded flex items-center justify-center">
                                    <span className="font-bold text-xs text-blue-600">VISA</span>
                                </div>
                                <div>
                                    <p className="font-medium text-sm">Visa ending in 4242</p>
                                    <p className="text-xs text-muted-foreground">Expires 12/2028</p>
                                </div>
                            </div>
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Default</Badge>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
