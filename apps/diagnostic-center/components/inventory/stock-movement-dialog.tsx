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
import { RadioGroup, RadioGroupItem } from '@healthai/ui'
import { Loader2, TrendingUp, TrendingDown, RefreshCw, Trash2, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'

interface InventoryItem {
    id: string
    name: string
    sku: string
    currentStock: number
    unit: string
    batchTracking: boolean
    expiryTracking: boolean
}

interface InventoryBatch {
    id: string
    batchNumber: string
    remainingQuantity: number
    expiryDate?: string
}

interface StockMovementDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    item: InventoryItem | null
    onSave: () => void
}

const MOVEMENT_TYPES = [
    { value: 'IN', label: 'Stock IN', icon: TrendingUp, color: 'text-green-600', description: 'Add stock (purchase, return)' },
    { value: 'OUT', label: 'Stock OUT', icon: TrendingDown, color: 'text-blue-600', description: 'Remove stock (usage, sale)' },
    { value: 'ADJUSTMENT', label: 'Adjustment', icon: RefreshCw, color: 'text-orange-600', description: 'Adjust to exact quantity' },
    { value: 'WASTAGE', label: 'Wastage', icon: Trash2, color: 'text-red-600', description: 'Damaged or expired' },
    { value: 'RETURN', label: 'Return', icon: RotateCcw, color: 'text-purple-600', description: 'Return to vendor' }
]

export function StockMovementDialog({ open, onOpenChange, item, onSave }: StockMovementDialogProps) {
    const [loading, setLoading] = useState(false)
    const [batches, setBatches] = useState<InventoryBatch[]>([])
    const [formData, setFormData] = useState({
        type: 'IN',
        quantity: 0,
        batchId: '',
        reason: '',
        notes: ''
    })

    useEffect(() => {
        if (open && item) {
            // Reset form
            setFormData({
                type: 'IN',
                quantity: 0,
                batchId: '',
                reason: '',
                notes: ''
            })

            // Fetch batches if batch tracking is enabled
            if (item.batchTracking) {
                fetchBatches()
            }
        }
    }, [open, item])

    const fetchBatches = async () => {
        if (!item) return

        try {
            const response = await fetch(`/api/inventory/${item.id}/batches`)
            if (response.ok) {
                const data = await response.json()
                setBatches(data)
            }
        } catch (error) {
            console.error('Failed to fetch batches:', error)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!item) return

        // Client-side validation
        if (formData.quantity <= 0) {
            toast.error('Quantity must be greater than 0')
            return
        }

        if ((formData.type === 'OUT' || formData.type === 'WASTAGE') && formData.quantity > item.currentStock) {
            toast.error(`Cannot remove more than available stock (${item.currentStock} ${item.unit})`)
            return
        }

        if (item.batchTracking && (formData.type === 'OUT' || formData.type === 'WASTAGE') && !formData.batchId) {
            toast.error('Please select a batch for this item')
            return
        }

        setLoading(true)
        try {
            const response = await fetch(`/api/inventory/${item.id}/stock-movement`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Failed to record movement')
            }

            toast.success('Stock movement recorded successfully')
            onSave()
            onOpenChange(false)
        } catch (error: any) {
            toast.error(error.message || 'Failed to record movement')
        } finally {
            setLoading(false)
        }
    }

    if (!item) return null

    const selectedType = MOVEMENT_TYPES.find(t => t.value === formData.type)
    const Icon = selectedType?.icon || TrendingUp

    // Calculate new stock
    let newStock = item.currentStock
    if (formData.type === 'IN') {
        newStock += formData.quantity
    } else if (formData.type === 'OUT' || formData.type === 'WASTAGE') {
        newStock -= formData.quantity
    } else if (formData.type === 'ADJUSTMENT') {
        newStock = formData.quantity
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>Record Stock Movement</DialogTitle>
                    <DialogDescription>
                        Update stock for {item.name} ({item.sku})
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Current Stock Info */}
                    <div className="bg-muted p-3 rounded-lg">
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Current Stock</span>
                            <span className="text-lg font-semibold">{item.currentStock} {item.unit}</span>
                        </div>
                    </div>

                    {/* Movement Type */}
                    <div className="space-y-2">
                        <Label>Movement Type *</Label>
                        <RadioGroup
                            value={formData.type}
                            onValueChange={(value) => setFormData({ ...formData, type: value })}
                            className="grid grid-cols-2 gap-2"
                        >
                            {MOVEMENT_TYPES.map((type) => {
                                const TypeIcon = type.icon
                                return (
                                    <div key={type.value}>
                                        <RadioGroupItem
                                            value={type.value}
                                            id={type.value}
                                            className="peer sr-only"
                                        />
                                        <Label
                                            htmlFor={type.value}
                                            className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-3 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                                        >
                                            <TypeIcon className={`h-5 w-5 mb-2 ${type.color}`} />
                                            <span className="text-sm font-medium">{type.label}</span>
                                            <span className="text-xs text-muted-foreground text-center mt-1">
                                                {type.description}
                                            </span>
                                        </Label>
                                    </div>
                                )
                            })}
                        </RadioGroup>
                    </div>

                    {/* Quantity */}
                    <div className="space-y-2">
                        <Label htmlFor="quantity">
                            {formData.type === 'ADJUSTMENT' ? 'New Quantity' : 'Quantity'} ({item.unit}) *
                        </Label>
                        <Input
                            id="quantity"
                            type="number"
                            min="0"
                            step="0.01"
                            value={formData.quantity || ''}
                            onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) || 0 })}
                            required
                        />
                        {formData.quantity > 0 && (
                            <p className="text-xs text-muted-foreground">
                                New stock will be: <span className="font-semibold">{newStock} {item.unit}</span>
                            </p>
                        )}
                    </div>

                    {/* Batch Selection (if batch tracking enabled) */}
                    {item.batchTracking && (formData.type === 'OUT' || formData.type === 'WASTAGE') && (
                        <div className="space-y-2">
                            <Label htmlFor="batch">Batch *</Label>
                            <Select
                                value={formData.batchId}
                                onValueChange={(value) => setFormData({ ...formData, batchId: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select batch" />
                                </SelectTrigger>
                                <SelectContent>
                                    {batches.map((batch) => (
                                        <SelectItem key={batch.id} value={batch.id}>
                                            {batch.batchNumber} - {batch.remainingQuantity} {item.unit}
                                            {batch.expiryDate && ` (Exp: ${new Date(batch.expiryDate).toLocaleDateString()})`}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    {/* Reason */}
                    <div className="space-y-2">
                        <Label htmlFor="reason">Reason</Label>
                        <Input
                            id="reason"
                            value={formData.reason}
                            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                            placeholder="e.g., Daily usage, Physical count"
                        />
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes</Label>
                        <Textarea
                            id="notes"
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            placeholder="Additional notes..."
                            rows={2}
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Record Movement
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
