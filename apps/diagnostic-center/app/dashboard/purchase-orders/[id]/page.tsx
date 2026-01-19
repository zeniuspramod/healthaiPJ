'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@healthai/ui'
import { Button } from '@healthai/ui'
import { Badge } from '@healthai/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@healthai/ui'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@healthai/ui'
import { Textarea } from '@healthai/ui'
import { ArrowLeft, CheckCircle, Package, Send, X } from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { GRNDialog } from '@/components/purchase-orders/grn-dialog'

interface PurchaseOrderDetails {
    id: string
    poNumber: string
    status: string
    subtotal: number
    cgst: number
    sgst: number
    igst: number
    total: number
    createdAt: string
    expectedDeliveryDate?: string
    notes?: string
    vendor: {
        id: string
        name: string
        code: string
        city?: string
        state?: string
    }
    items: Array<{
        id: string
        quantity: number
        unitPrice: number
        gstRate: number
        gstAmount: number
        totalAmount: number
        inventoryItem: {
            name: string
            unit: string
        }
    }>
}

export default function PurchaseOrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const router = useRouter()
    const [po, setPO] = useState<PurchaseOrderDetails | null>(null)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [approving, setApproving] = useState(false)
    const [grnDialogOpen, setGrnDialogOpen] = useState(false)
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
    const [cancelReason, setCancelReason] = useState('')
    const [resolvedParams, setResolvedParams] = useState<{ id: string } | null>(null)

    useEffect(() => {
        params.then(setResolvedParams)
    }, [params])

    useEffect(() => {
        if (resolvedParams) {
            fetchPODetails()
        }
    }, [resolvedParams])

    const fetchPODetails = async () => {
        if (!resolvedParams) return

        try {
            const response = await fetch(`/api/purchase-orders/${resolvedParams.id}`)
            if (!response.ok) throw new Error('Failed to fetch purchase order')

            const data = await response.json()
            setPO(data)
        } catch (error) {
            console.error('[PO Details] Fetch error:', error)
            toast.error('Failed to load purchase order details')
        } finally {
            setLoading(false)
        }
    }

    const handleApprove = async () => {
        if (!po) return

        setApproving(true)
        try {
            const response = await fetch(`/api/purchase-orders/${po.id}/approve`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ approvedBy: 'current-user-id' }) // TODO: Get from session
            })

            if (!response.ok) {
                const errorData = await response.json()
                console.error('[PO Details] Approve error:', errorData)
                throw new Error(errorData.error || 'Failed to approve purchase order')
            }

            const updatedPO = await response.json()

            toast.success('Purchase order approved successfully')
            await fetchPODetails()
        } catch (error: any) {
            console.error('[PO Details] Approve exception:', error)
            toast.error(error.message || 'Failed to approve purchase order')
        } finally {
            setApproving(false)
        }
    }

    const handleReceive = () => {
        setGrnDialogOpen(true)
    }

    const handleSubmitForApproval = async () => {
        if (!po) return

        setSubmitting(true)
        try {
            const response = await fetch(`/api/purchase-orders/${po.id}/submit`, {
                method: 'PUT'
            })

            if (!response.ok) {
                const errorData = await response.json()
                console.error('[PO Details] Submit error:', errorData)
                throw new Error(errorData.error || 'Failed to submit purchase order')
            }

            const updatedPO = await response.json()

            toast.success('Purchase order submitted for approval')
            await fetchPODetails()
        } catch (error: any) {
            console.error('[PO Details] Submit exception:', error)
            toast.error(error.message || 'Failed to submit purchase order')
        } finally {
            setSubmitting(false)
        }
    }

    const handleCancel = async () => {
        if (!po || !cancelReason || cancelReason.length < 10) {
            toast.error('Please provide a cancellation reason (min 10 characters)')
            return
        }

        try {
            const response = await fetch(`/api/purchase-orders/${po.id}/cancel`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reason: cancelReason })
            })

            if (!response.ok) throw new Error('Failed to cancel purchase order')

            toast.success('Purchase order cancelled')
            setCancelDialogOpen(false)
            setCancelReason('')
            fetchPODetails()
        } catch (error: any) {
            toast.error(error.message || 'Failed to cancel purchase order')
        }
    }

    const getStatusBadge = (status: string) => {
        const statusConfig: Record<string, { className: string; label: string }> = {
            DRAFT: { className: 'bg-gray-500', label: 'Draft' },
            PENDING: { className: 'bg-yellow-600', label: 'Pending' },
            APPROVED: { className: 'bg-blue-600', label: 'Approved' },
            RECEIVED: { className: 'bg-green-600', label: 'Received' },
            CANCELLED: { className: 'bg-red-600', label: 'Cancelled' }
        }

        const config = statusConfig[status] || statusConfig.DRAFT
        return <Badge className={config.className}>{config.label}</Badge>
    }

    if (loading) {
        return <div className="p-8">Loading purchase order details...</div>
    }

    if (!po) {
        return <div className="p-8">Purchase order not found</div>
    }

    const isSameState = po.cgst > 0 || po.sgst > 0

    return (
        <div className="space-y-6 p-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => router.back()}>
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">{po.poNumber}</h1>
                        <p className="text-muted-foreground mt-1">
                            Purchase Order Details
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    {/* Submit for Approval - DRAFT only */}
                    {po.status === 'DRAFT' && (
                        <Button onClick={handleSubmitForApproval} disabled={submitting}>
                            <Send className="h-4 w-4 mr-2" />
                            {submitting ? 'Submitting...' : 'Submit for Approval'}
                        </Button>
                    )}

                    {/* Approve - PENDING only */}
                    {po.status === 'PENDING' && (
                        <Button onClick={handleApprove} disabled={approving}>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            {approving ? 'Approving...' : 'Approve'}
                        </Button>
                    )}

                    {/* Receive (GRN) - APPROVED only */}
                    {po.status === 'APPROVED' && (
                        <Button onClick={handleReceive}>
                            <Package className="h-4 w-4 mr-2" />
                            Receive (GRN)
                        </Button>
                    )}

                    {/* Cancel - DRAFT/PENDING/APPROVED */}
                    {(po.status === 'DRAFT' || po.status === 'PENDING' || po.status === 'APPROVED') && (
                        <Button variant="destructive" onClick={() => setCancelDialogOpen(true)}>
                            <X className="h-4 w-4 mr-2" />
                            Cancel
                        </Button>
                    )}
                </div>
            </div>

            {/* PO Info Card */}
            <Card>
                <CardHeader>
                    <CardTitle>Purchase Order Information</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-sm text-muted-foreground">Vendor</p>
                            <p className="font-medium">{po.vendor.name}</p>
                            <p className="text-sm text-muted-foreground">
                                {po.vendor.city && po.vendor.state && `${po.vendor.city}, ${po.vendor.state}`}
                            </p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Status</p>
                            <div className="mt-1">{getStatusBadge(po.status)}</div>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Created Date</p>
                            <p className="font-medium">
                                {new Date(po.createdAt).toLocaleDateString('en-IN')}
                            </p>
                        </div>
                        {po.expectedDeliveryDate && (
                            <div>
                                <p className="text-sm text-muted-foreground">Expected Delivery</p>
                                <p className="font-medium">
                                    {new Date(po.expectedDeliveryDate).toLocaleDateString('en-IN')}
                                </p>
                            </div>
                        )}
                    </div>
                    {po.notes && (
                        <div className="mt-4">
                            <p className="text-sm text-muted-foreground">Notes</p>
                            <p className="text-sm">{po.notes}</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Items Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Items ({po.items.length})</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Item</TableHead>
                                <TableHead>Unit</TableHead>
                                <TableHead className="text-right">Quantity</TableHead>
                                <TableHead className="text-right">Unit Price</TableHead>
                                <TableHead className="text-right">GST Rate</TableHead>
                                <TableHead className="text-right">GST Amount</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {po.items.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">
                                        {item.inventoryItem.name}
                                    </TableCell>
                                    <TableCell>{item.inventoryItem.unit}</TableCell>
                                    <TableCell className="text-right">{item.quantity}</TableCell>
                                    <TableCell className="text-right">
                                        ₹{item.unitPrice.toFixed(2)}
                                    </TableCell>
                                    <TableCell className="text-right">{item.gstRate}%</TableCell>
                                    <TableCell className="text-right">
                                        ₹{item.gstAmount.toFixed(2)}
                                    </TableCell>
                                    <TableCell className="text-right font-semibold">
                                        ₹{item.totalAmount.toFixed(2)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Totals Card */}
            <Card>
                <CardHeader>
                    <CardTitle>Totals</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Subtotal</span>
                            <span className="font-medium">₹{po.subtotal.toFixed(2)}</span>
                        </div>
                        {isSameState ? (
                            <>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">CGST</span>
                                    <span className="font-medium">₹{po.cgst.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">SGST</span>
                                    <span className="font-medium">₹{po.sgst.toFixed(2)}</span>
                                </div>
                            </>
                        ) : (
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">IGST</span>
                                <span className="font-medium">₹{po.igst.toFixed(2)}</span>
                            </div>
                        )}
                        <div className="flex justify-between border-t pt-2">
                            <span className="text-lg font-bold">Grand Total</span>
                            <span className="text-lg font-bold">₹{po.total.toFixed(2)}</span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* GRN Dialog */}
            <GRNDialog
                open={grnDialogOpen}
                onOpenChange={setGrnDialogOpen}
                purchaseOrder={po}
                onSuccess={fetchPODetails}
            />

            {/* Cancel Dialog */}
            <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Cancel Purchase Order</DialogTitle>
                        <DialogDescription>
                            Please provide a reason for cancelling this purchase order.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <Textarea
                            placeholder="Cancellation reason (minimum 10 characters)"
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            rows={4}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>
                            Close
                        </Button>
                        <Button variant="destructive" onClick={handleCancel}>
                            Confirm Cancellation
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
