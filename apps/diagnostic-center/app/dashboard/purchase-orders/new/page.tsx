'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@healthai/ui'
import { Button } from '@healthai/ui'
import { Input } from '@healthai/ui'
import { Label } from '@healthai/ui'
import { Textarea } from '@healthai/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@healthai/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@healthai/ui'
import { ArrowLeft, Plus, Trash2, Save, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface Vendor {
    id: string
    name: string
    state: string
    gstNumber: string
}

interface InventoryItem {
    id: string
    name: string
    sku: string
    unit: string
    unitPrice: number
    gstRate: number
}

interface POItem {
    inventoryItemId: string
    name: string
    quantity: number
    unitPrice: number
    gstRate: number
    unit: string
}

export default function CreatePurchaseOrderPage() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const [loading, setLoading] = useState(false)
    const [vendors, setVendors] = useState<Vendor[]>([])
    const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([])

    // Form State
    const [vendorId, setVendorId] = useState('')
    const [expectedDate, setExpectedDate] = useState('')
    const [notes, setNotes] = useState('')
    const [items, setItems] = useState<POItem[]>([])

    // Item Entry State
    const [selectedItemId, setSelectedItemId] = useState('')
    const [quantity, setQuantity] = useState(1)

    useEffect(() => {
        fetchVendors()
        fetchInventory()

        // Pre-select vendor from URL params
        const vendorParam = searchParams.get('vendor')
        if (vendorParam) {
            setVendorId(vendorParam)
        }
    }, [])

    const fetchVendors = async () => {
        try {
            const res = await fetch('/api/vendors')
            if (res.ok) setVendors(await res.json())
        } catch (error) {
            toast.error('Failed to load vendors')
        }
    }

    const fetchInventory = async () => {
        try {
            const res = await fetch('/api/inventory?limit=100') // Fetch plenty for selection
            if (res.ok) setInventoryItems(await res.json())
        } catch (error) {
            toast.error('Failed to load inventory')
        }
    }

    const handleAddItem = () => {
        if (!selectedItemId || quantity <= 0) return

        const invItem = inventoryItems.find(i => i.id === selectedItemId)
        if (!invItem) return

        const newItem: POItem = {
            inventoryItemId: invItem.id,
            name: invItem.name,
            quantity: quantity,
            unitPrice: invItem.unitPrice,
            gstRate: invItem.gstRate,
            unit: invItem.unit
        }

        setItems([...items, newItem])
        setSelectedItemId('')
        setQuantity(1)
    }

    const handleRemoveItem = (index: number) => {
        const newItems = [...items]
        newItems.splice(index, 1)
        setItems(newItems)
    }

    const calculateTotals = () => {
        return items.reduce((acc, item) => {
            const itemTotal = item.quantity * item.unitPrice
            const tax = (itemTotal * item.gstRate) / 100
            return {
                subtotal: acc.subtotal + itemTotal,
                tax: acc.tax + tax,
                total: acc.total + itemTotal + tax
            }
        }, { subtotal: 0, tax: 0, total: 0 })
    }

    const handleSubmit = async () => {
        if (!vendorId) {
            toast.error('Please select a vendor')
            return
        }
        if (items.length === 0) {
            toast.error('Please add at least one item')
            return
        }

        setLoading(true)
        try {
            const response = await fetch('/api/purchase-orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    vendorId,
                    expectedDeliveryDate: expectedDate ? new Date(expectedDate) : undefined,
                    notes,
                    items: items.map(i => ({
                        inventoryItemId: i.inventoryItemId,
                        quantity: i.quantity,
                        unitPrice: i.unitPrice,
                        gstRate: i.gstRate
                    }))
                })
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Failed to create purchase order')
            }

            toast.success('Purchase order created successfully')
            router.push('/dashboard/purchase-orders')
        } catch (error: any) {
            toast.error(error.message || 'Failed to create purchase order')
        } finally {
            setLoading(false)
        }
    }

    const totals = calculateTotals()

    return (
        <div className="space-y-6 p-8">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Create Purchase Order</h1>
                    <p className="text-muted-foreground mt-1">
                        Create a new purchase order for vendor
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
                {/* Main Form */}
                <div className="col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Vendor & Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Vendor *</Label>
                                    <Select value={vendorId} onValueChange={setVendorId}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select vendor" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {vendors.map(v => (
                                                <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Expected Delivery</Label>
                                    <Input
                                        type="date"
                                        value={expectedDate}
                                        onChange={e => setExpectedDate(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Notes</Label>
                                <Textarea
                                    placeholder="Add any notes..."
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Items</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Add Item Row */}
                            <div className="flex items-end gap-2 border-b pb-4">
                                <div className="flex-1 space-y-2">
                                    <Label>Item</Label>
                                    <Select value={selectedItemId} onValueChange={setSelectedItemId}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select item" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {inventoryItems.map(item => (
                                                <SelectItem key={item.id} value={item.id}>
                                                    {item.name} (SKU: {item.sku})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="w-24 space-y-2">
                                    <Label>Qty</Label>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={quantity}
                                        onChange={e => setQuantity(parseInt(e.target.value) || 0)}
                                    />
                                </div>
                                <Button onClick={handleAddItem}>
                                    <Plus className="h-4 w-4 mr-2" />
                                    Add
                                </Button>
                            </div>

                            {/* Items Table */}
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Item</TableHead>
                                        <TableHead className="text-right">Qty</TableHead>
                                        <TableHead className="text-right">Unit Price</TableHead>
                                        <TableHead className="text-right">Tax</TableHead>
                                        <TableHead className="text-right">Total</TableHead>
                                        <TableHead></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {items.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center text-muted-foreground">
                                                No items added
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        items.map((item, idx) => (
                                            <TableRow key={idx}>
                                                <TableCell>
                                                    <div>{item.name}</div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {item.unit}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right">{item.quantity}</TableCell>
                                                <TableCell className="text-right">₹{item.unitPrice}</TableCell>
                                                <TableCell className="text-right">{item.gstRate}%</TableCell>
                                                <TableCell className="text-right">
                                                    ₹{((item.quantity * item.unitPrice) * (1 + item.gstRate / 100)).toFixed(2)}
                                                </TableCell>
                                                <TableCell>
                                                    <Button variant="ghost" size="sm" onClick={() => handleRemoveItem(idx)}>
                                                        <Trash2 className="h-4 w-4 text-red-500" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>

                {/* Sidebar Summary */}
                <div className="space-y-6 h-fit">
                    <Card>
                        <CardHeader>
                            <CardTitle>Summary</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span>₹{totals.subtotal.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Tax (Approx)</span>
                                    <span>₹{totals.tax.toFixed(2)}</span>
                                </div>
                                <div className="border-t pt-2 flex justify-between font-bold text-lg">
                                    <span>Total</span>
                                    <span>₹{totals.total.toFixed(2)}</span>
                                </div>
                            </div>

                            <Button className="w-full" size="lg" onClick={handleSubmit} disabled={loading}>
                                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                Create Purchase Order
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
