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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@healthai/ui'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface PurchaseOrder {
    id: string
    poNumber: string
    items: Array<{
        id: string
        quantity: number
        inventoryItem: {
            name: string
            unit: string
        }
    }>
}

interface GRNDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    purchaseOrder: PurchaseOrder
    onSuccess: () => void
}

interface GRNItem {
    purchaseOrderItemId: string
    receivedQuantity: number
}

export function GRNDialog({ open, onOpenChange, purchaseOrder, onSuccess }: GRNDialogProps) {
    const [loading, setLoading] = useState(false)
    const [grnNumber, setGrnNumber] = useState('')
    const [receivedDate, setReceivedDate] = useState(new Date().toISOString().split('T')[0])
    const [notes, setNotes] = useState('')
    const [receivedQuantities, setReceivedQuantities] = useState<Record<string, number>>({})

    useEffect(() => {
        if (open) {
            // Generate GRN number
            const now = new Date()
            const grnNum = `GRN-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`
            setGrnNumber(grnNum)

            // Initialize received quantities with ordered quantities
            const initialQuantities: Record<string, number> = {}
            purchaseOrder.items.forEach(item => {
                initialQuantities[item.id] = item.quantity
            })
            setReceivedQuantities(initialQuantities)
        }
    }, [open, purchaseOrder])

    const handleQuantityChange = (itemId: string, value: string) => {
        const quantity = parseInt(value) || 0
        setReceivedQuantities(prev => ({
            ...prev,
            [itemId]: quantity
        }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        // Validate all quantities
        for (const item of purchaseOrder.items) {
            const received = receivedQuantities[item.id] || 0
            if (received > item.quantity) {
                toast.error(`Received quantity for ${item.inventoryItem.name} cannot exceed ordered quantity`)
                return
            }
            if (received < 0) {
                toast.error(`Received quantity cannot be negative`)
                return
            }
        }

        // Check if at least one item is being received
        const hasItems = Object.values(receivedQuantities).some(qty => qty > 0)
        if (!hasItems) {
            toast.error('At least one item must have a received quantity greater than 0')
            return
        }

        setLoading(true)
        try {
            const grnData = {
                grnNumber,
                receivedAt: new Date(receivedDate),
                items: Object.entries(receivedQuantities)
                    .filter(([_, qty]) => qty > 0)
                    .map(([itemId, qty]) => ({
                        purchaseOrderItemId: itemId,
                        receivedQuantity: qty
                    })),
                notes,
                receivedBy: 'current-user-id' // TODO: Get from session
            }

            const response = await fetch(`/api/purchase-orders/${purchaseOrder.id}/receive`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(grnData)
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Failed to process GRN')
            }

            toast.success('GRN processed successfully. Stock has been updated.')
            onSuccess()
            onOpenChange(false)
        } catch (error: any) {
            toast.error(error.message || 'Failed to process GRN')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Goods Receipt Note (GRN)</DialogTitle>
                    <DialogDescription>
                        Process goods receipt for PO: {purchaseOrder.poNumber}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* GRN Details */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="grnNumber">GRN Number</Label>
                            <Input
                                id="grnNumber"
                                value={grnNumber}
                                onChange={(e) => setGrnNumber(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="receivedDate">Received Date</Label>
                            <Input
                                id="receivedDate"
                                type="date"
                                value={receivedDate}
                                onChange={(e) => setReceivedDate(e.target.value)}
                                max={new Date().toISOString().split('T')[0]}
                                required
                            />
                        </div>
                    </div>

                    {/* Items Table */}
                    <div className="space-y-2">
                        <Label>Items</Label>
                        <div className="border rounded-lg">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Item</TableHead>
                                        <TableHead>Unit</TableHead>
                                        <TableHead className="text-right">Ordered</TableHead>
                                        <TableHead className="text-right">Received</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {purchaseOrder.items.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-medium">
                                                {item.inventoryItem.name}
                                            </TableCell>
                                            <TableCell>{item.inventoryItem.unit}</TableCell>
                                            <TableCell className="text-right">
                                                {item.quantity}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    max={item.quantity}
                                                    value={receivedQuantities[item.id] || 0}
                                                    onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                                                    className="w-24 text-right"
                                                    required
                                                />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Enter the actual quantity received for each item. Cannot exceed ordered quantity.
                        </p>
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes (Optional)</Label>
                        <Textarea
                            id="notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Any notes about the delivery..."
                            rows={3}
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Process GRN & Update Stock
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
