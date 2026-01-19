'use client'

import { useState, useEffect } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@healthai/ui'
import { Button } from '@healthai/ui'
import { Input } from '@healthai/ui'
import { Label } from '@healthai/ui'
import { Textarea } from '@healthai/ui'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface Vendor {
    id?: string
    name: string
    code: string
    contactPerson?: string
    email?: string
    phone?: string
    address?: string
    city?: string
    state?: string
    pincode?: string
    gstNumber?: string
    panNumber?: string
    creditDays: number
    paymentTerms?: string
}

interface VendorFormDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    vendor?: Vendor
    onSave: () => void
}

export function VendorFormDialog({ open, onOpenChange, vendor, onSave }: VendorFormDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState<Vendor>({
        name: '',
        code: '',
        creditDays: 0
    })

    useEffect(() => {
        if (open) {
            if (vendor) {
                setFormData(vendor)
            } else {
                // Reset form for new vendor
                setFormData({
                    name: '',
                    code: '',
                    creditDays: 0
                })
            }
        }
    }, [open, vendor])

    const validateGST = (gst: string): boolean => {
        const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
        return gstRegex.test(gst)
    }

    const validatePAN = (pan: string): boolean => {
        const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
        return panRegex.test(pan)
    }

    const validatePhone = (phone: string): boolean => {
        const phoneRegex = /^[0-9]{10}$/
        return phoneRegex.test(phone.replace(/\s/g, ''))
    }

    const validatePincode = (pincode: string): boolean => {
        const pincodeRegex = /^[0-9]{6}$/
        return pincodeRegex.test(pincode)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        // Client-side validation
        if (!formData.name || !formData.code) {
            toast.error('Name and Code are required')
            return
        }

        if (formData.gstNumber && !validateGST(formData.gstNumber)) {
            toast.error('Invalid GST number format (e.g., 22AAAAA0000A1Z5)')
            return
        }

        if (formData.panNumber && !validatePAN(formData.panNumber)) {
            toast.error('Invalid PAN number format (e.g., AAAAA0000A)')
            return
        }

        if (formData.phone && !validatePhone(formData.phone)) {
            toast.error('Invalid phone number. Must be 10 digits')
            return
        }

        if (formData.pincode && !validatePincode(formData.pincode)) {
            toast.error('Invalid pincode. Must be 6 digits')
            return
        }

        if (formData.creditDays < 0) {
            toast.error('Credit days cannot be negative')
            return
        }

        setLoading(true)
        try {
            const url = vendor ? `/api/vendors/${vendor.id}` : '/api/vendors'
            const method = vendor ? 'PUT' : 'POST'

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Failed to save vendor')
            }

            toast.success(`Vendor ${vendor ? 'updated' : 'created'} successfully`)
            onSave()
            onOpenChange(false)
        } catch (error: any) {
            toast.error(error.message || 'Failed to save vendor')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{vendor ? 'Edit' : 'Add'} Vendor</DialogTitle>
                    <DialogDescription>
                        {vendor ? 'Update' : 'Create a new'} vendor with details
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Basic Info */}
                    <div className="space-y-4 border-b pb-4">
                        <h3 className="font-semibold text-sm">Basic Information</h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Vendor Name *</Label>
                                <Input
                                    id="name"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g., ABC Suppliers"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="code">Vendor Code *</Label>
                                <Input
                                    id="code"
                                    value={formData.code}
                                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                    placeholder="e.g., VEN-001"
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="contactPerson">Contact Person</Label>
                                <Input
                                    id="contactPerson"
                                    value={formData.contactPerson || ''}
                                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                                    placeholder="e.g., John Doe"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="phone">Phone</Label>
                                <Input
                                    id="phone"
                                    value={formData.phone || ''}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    placeholder="10 digits"
                                    maxLength={10}
                                />
                                <p className="text-xs text-muted-foreground">10 digits only</p>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                value={formData.email || ''}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                placeholder="vendor@example.com"
                            />
                        </div>
                    </div>

                    {/* Address */}
                    <div className="space-y-4 border-b pb-4">
                        <h3 className="font-semibold text-sm">Address</h3>

                        <div className="space-y-2">
                            <Label htmlFor="address">Street Address</Label>
                            <Textarea
                                id="address"
                                value={formData.address || ''}
                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                placeholder="Street address..."
                                rows={2}
                            />
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="city">City</Label>
                                <Input
                                    id="city"
                                    value={formData.city || ''}
                                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                    placeholder="e.g., Mumbai"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="state">State</Label>
                                <Input
                                    id="state"
                                    value={formData.state || ''}
                                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                    placeholder="e.g., Maharashtra"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="pincode">Pincode</Label>
                                <Input
                                    id="pincode"
                                    value={formData.pincode || ''}
                                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                                    placeholder="6 digits"
                                    maxLength={6}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Tax Info */}
                    <div className="space-y-4 border-b pb-4">
                        <h3 className="font-semibold text-sm">Tax Information (Indian)</h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="gstNumber">GST Number</Label>
                                <Input
                                    id="gstNumber"
                                    value={formData.gstNumber || ''}
                                    onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value.toUpperCase() })}
                                    placeholder="22AAAAA0000A1Z5"
                                    maxLength={15}
                                />
                                <p className="text-xs text-muted-foreground">15 characters (e.g., 22AAAAA0000A1Z5)</p>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="panNumber">PAN Number</Label>
                                <Input
                                    id="panNumber"
                                    value={formData.panNumber || ''}
                                    onChange={(e) => setFormData({ ...formData, panNumber: e.target.value.toUpperCase() })}
                                    placeholder="AAAAA0000A"
                                    maxLength={10}
                                />
                                <p className="text-xs text-muted-foreground">10 characters (e.g., AAAAA0000A)</p>
                            </div>
                        </div>
                    </div>

                    {/* Payment Terms */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-sm">Payment Terms</h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="creditDays">Credit Days</Label>
                                <Input
                                    id="creditDays"
                                    type="number"
                                    min="0"
                                    value={formData.creditDays}
                                    onChange={(e) => setFormData({ ...formData, creditDays: parseInt(e.target.value) || 0 })}
                                />
                                <p className="text-xs text-muted-foreground">0 for cash payment</p>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="paymentTerms">Payment Terms</Label>
                                <Input
                                    id="paymentTerms"
                                    value={formData.paymentTerms || ''}
                                    onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                                    placeholder="e.g., Net 30, 50% advance"
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {vendor ? 'Update' : 'Create'} Vendor
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
