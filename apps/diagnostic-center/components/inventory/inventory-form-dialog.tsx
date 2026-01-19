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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@healthai/ui'
import { Switch } from '@healthai/ui'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface InventoryItem {
    id?: string
    name: string
    sku: string
    category: string
    subcategory?: string
    description?: string
    currentStock: number
    minStock: number
    maxStock?: number
    unit: string
    unitPrice: number
    gstRate: number
    hsnCode?: string
    batchTracking: boolean
    expiryTracking: boolean
    vendorId?: string
}

interface Vendor {
    id: string
    name: string
    code: string
}

interface InventoryFormDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    item?: InventoryItem
    onSave: () => void
}

const CATEGORIES = [
    { value: 'reagent', label: 'Reagent' },
    { value: 'consumable', label: 'Consumable' },
    { value: 'equipment_part', label: 'Equipment Part' },
    { value: 'general_supply', label: 'General Supply' }
]

const UNITS = [
    { value: 'ml', label: 'ml' },
    { value: 'L', label: 'L' },
    { value: 'pieces', label: 'Pieces' },
    { value: 'boxes', label: 'Boxes' },
    { value: 'kg', label: 'kg' },
    { value: 'g', label: 'g' },
    { value: 'units', label: 'Units' }
]

const GST_RATES = [0, 5, 12, 18, 28]

export function InventoryFormDialog({ open, onOpenChange, item, onSave }: InventoryFormDialogProps) {
    const [loading, setLoading] = useState(false)
    const [vendors, setVendors] = useState<Vendor[]>([])
    const [formData, setFormData] = useState<InventoryItem>({
        name: '',
        sku: '',
        category: 'reagent',
        currentStock: 0,
        minStock: 0,
        unit: 'pieces',
        unitPrice: 0,
        gstRate: 18,
        batchTracking: false,
        expiryTracking: false
    })

    useEffect(() => {
        if (open) {
            fetchVendors()
            if (item) {
                setFormData(item)
            } else {
                // Reset form for new item
                setFormData({
                    name: '',
                    sku: '',
                    category: 'reagent',
                    currentStock: 0,
                    minStock: 0,
                    unit: 'pieces',
                    unitPrice: 0,
                    gstRate: 18,
                    batchTracking: false,
                    expiryTracking: false
                })
            }
        }
    }, [open, item])

    const fetchVendors = async () => {
        try {
            const response = await fetch('/api/vendors')
            if (response.ok) {
                const data = await response.json()
                setVendors(data)
            }
        } catch (error) {
            console.error('Failed to fetch vendors:', error)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        // Client-side validation
        if (!formData.name || !formData.sku) {
            toast.error('Name and SKU are required')
            return
        }

        if (formData.minStock < 0) {
            toast.error('Minimum stock cannot be negative')
            return
        }

        if (formData.maxStock && formData.maxStock < formData.minStock) {
            toast.error('Maximum stock cannot be less than minimum stock')
            return
        }

        setLoading(true)
        try {
            const url = item ? `/api/inventory/${item.id}` : '/api/inventory'
            const method = item ? 'PUT' : 'POST'

            // For updates, only send valid schema fields (exclude id, vendor, isActive, etc.)
            const payload = item ? {
                name: formData.name,
                sku: formData.sku,
                category: formData.category,
                ...(formData.subcategory && { subcategory: formData.subcategory }),
                ...(formData.description && { description: formData.description }),
                currentStock: formData.currentStock,
                minStock: formData.minStock,
                ...(formData.maxStock && { maxStock: formData.maxStock }),
                unit: formData.unit,
                unitPrice: formData.unitPrice,
                gstRate: formData.gstRate,
                ...(formData.hsnCode && { hsnCode: formData.hsnCode }),
                batchTracking: formData.batchTracking,
                expiryTracking: formData.expiryTracking,
                ...(formData.vendorId && { vendorId: formData.vendorId })
            } : formData

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })

            if (!response.ok) {
                const error = await response.json()
                console.error('Update failed:', error)
                throw new Error(error.error || 'Failed to save item')
            }

            toast.success(`Item ${item ? 'updated' : 'created'} successfully`)
            onSave()
            onOpenChange(false)
        } catch (error: any) {
            toast.error(error.message || 'Failed to save item')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{item ? 'Edit' : 'Add'} Inventory Item</DialogTitle>
                    <DialogDescription>
                        {item ? 'Update' : 'Create a new'} inventory item with details
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Basic Info */}
                    <div className="space-y-4 border-b pb-4">
                        <h3 className="font-semibold text-sm">Basic Information</h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Name *</Label>
                                <Input
                                    id="name"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g., Glucose Reagent"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="sku">SKU *</Label>
                                <Input
                                    id="sku"
                                    value={formData.sku}
                                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                                    placeholder="e.g., REG-001"
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="category">Category *</Label>
                                <Select
                                    value={formData.category}
                                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {CATEGORIES.map((cat) => (
                                            <SelectItem key={cat.value} value={cat.value}>
                                                {cat.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="subcategory">Subcategory</Label>
                                <Input
                                    id="subcategory"
                                    value={formData.subcategory || ''}
                                    onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                                    placeholder="e.g., Chemistry"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                value={formData.description || ''}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Item description..."
                                rows={2}
                            />
                        </div>
                    </div>

                    {/* Stock Management */}
                    <div className="space-y-4 border-b pb-4">
                        <h3 className="font-semibold text-sm">Stock Management</h3>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="currentStock">Current Stock</Label>
                                <Input
                                    id="currentStock"
                                    type="number"
                                    min="0"
                                    value={formData.currentStock}
                                    onChange={(e) => setFormData({ ...formData, currentStock: parseFloat(e.target.value) || 0 })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="minStock">Min Stock *</Label>
                                <Input
                                    id="minStock"
                                    type="number"
                                    min="0"
                                    value={formData.minStock}
                                    onChange={(e) => setFormData({ ...formData, minStock: parseFloat(e.target.value) || 0 })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="maxStock">Max Stock</Label>
                                <Input
                                    id="maxStock"
                                    type="number"
                                    min="0"
                                    value={formData.maxStock || ''}
                                    onChange={(e) => setFormData({ ...formData, maxStock: parseFloat(e.target.value) || undefined })}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="unit">Unit *</Label>
                            <Select
                                value={formData.unit}
                                onValueChange={(value) => setFormData({ ...formData, unit: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {UNITS.map((unit) => (
                                        <SelectItem key={unit.value} value={unit.value}>
                                            {unit.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Pricing & Tax */}
                    <div className="space-y-4 border-b pb-4">
                        <h3 className="font-semibold text-sm">Pricing & Tax</h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="unitPrice">Unit Price (₹) *</Label>
                                <Input
                                    id="unitPrice"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formData.unitPrice}
                                    onChange={(e) => setFormData({ ...formData, unitPrice: parseFloat(e.target.value) || 0 })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="gstRate">GST Rate (%) *</Label>
                                <Select
                                    value={formData.gstRate.toString()}
                                    onValueChange={(value) => setFormData({ ...formData, gstRate: parseInt(value) })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {GST_RATES.map((rate) => (
                                            <SelectItem key={rate} value={rate.toString()}>
                                                {rate}%
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="hsnCode">HSN Code</Label>
                            <Input
                                id="hsnCode"
                                value={formData.hsnCode || ''}
                                onChange={(e) => setFormData({ ...formData, hsnCode: e.target.value })}
                                placeholder="e.g., 38220000"
                                maxLength={8}
                            />
                            <p className="text-xs text-muted-foreground">6-8 digits</p>
                        </div>
                    </div>

                    {/* Tracking & Vendor */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-sm">Tracking & Vendor</h3>

                        <div className="flex items-center justify-between">
                            <Label htmlFor="batchTracking">Batch Tracking</Label>
                            <Switch
                                id="batchTracking"
                                checked={formData.batchTracking}
                                onCheckedChange={(checked) => setFormData({ ...formData, batchTracking: checked })}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <Label htmlFor="expiryTracking">Expiry Tracking</Label>
                            <Switch
                                id="expiryTracking"
                                checked={formData.expiryTracking}
                                onCheckedChange={(checked) => setFormData({ ...formData, expiryTracking: checked })}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="vendor">Vendor</Label>
                            <Select
                                value={formData.vendorId || 'none'}
                                onValueChange={(value) => setFormData({ ...formData, vendorId: value === 'none' ? undefined : value })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select vendor" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">No vendor</SelectItem>
                                    {vendors.map((vendor) => (
                                        <SelectItem key={vendor.id} value={vendor.id}>
                                            {vendor.name} ({vendor.code})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {item ? 'Update' : 'Create'} Item
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
