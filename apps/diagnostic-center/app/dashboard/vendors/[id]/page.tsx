'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@healthai/ui'
import { Badge } from '@healthai/ui'
import { Button } from '@healthai/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@healthai/ui'
import { Separator } from '@healthai/ui'
import {
    ArrowLeft,
    Edit,
    Plus,
    Building2,
    MapPin,
    Phone,
    Mail,
    FileText,
    CreditCard,
    Package,
    ShoppingCart,
    TrendingUp,
    Calendar,
    Ban,
    CheckCircle
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { VendorFormDialog } from '@/components/vendors/vendor-form-dialog'

interface VendorDetails {
    id: string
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
    isActive: boolean
    purchaseOrders: Array<{
        id: string
        poNumber: string
        orderDate: string
        total: number
        status: string
    }>
    inventoryItems: Array<{
        id: string
        name: string
        sku: string
        category: string
        currentStock: number
        unit: string
    }>
}

interface VendorStats {
    totalPurchaseOrders: number
    totalPurchaseValue: number
    pendingOrders: number
    lastOrderDate: string | null
}

export default function VendorDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const router = useRouter()
    const [vendor, setVendor] = useState<VendorDetails | null>(null)
    const [stats, setStats] = useState<VendorStats | null>(null)
    const [loading, setLoading] = useState(true)
    const [editDialogOpen, setEditDialogOpen] = useState(false)
    const [resolvedParams, setResolvedParams] = useState<{ id: string } | null>(null)

    useEffect(() => {
        params.then(setResolvedParams)
    }, [params])

    useEffect(() => {
        if (resolvedParams) {
            fetchVendorDetails()
            fetchVendorStats()
        }
    }, [resolvedParams])

    const fetchVendorDetails = async () => {
        if (!resolvedParams) return

        try {
            const response = await fetch(`/api/vendors/${resolvedParams.id}?include=relations`)
            if (!response.ok) throw new Error('Failed to fetch vendor details')

            const data = await response.json()
            setVendor(data)
        } catch (error) {
            toast.error('Failed to load vendor details')
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    const fetchVendorStats = async () => {
        if (!resolvedParams) return

        try {
            const response = await fetch(`/api/vendors/${resolvedParams.id}/stats`)
            if (response.ok) {
                const data = await response.json()
                setStats(data)
            }
        } catch (error) {
            console.error('Failed to fetch vendor stats:', error)
        }
    }

    const handleEdit = () => {
        setEditDialogOpen(true)
    }

    const handleCreatePO = () => {
        router.push(`/dashboard/purchase-orders/new?vendor=${vendor?.id}`)
    }

    const handleToggleActive = async () => {
        if (!vendor) return

        const action = vendor.isActive ? 'deactivate' : 'activate'
        const confirmMessage = vendor.isActive
            ? 'Are you sure you want to deactivate this vendor? They will no longer appear in vendor lists.'
            : 'Are you sure you want to activate this vendor?'

        if (!confirm(confirmMessage)) return

        try {
            if (vendor.isActive) {
                // Deactivate
                const response = await fetch(`/api/vendors/${vendor.id}`, {
                    method: 'DELETE'
                })
                if (!response.ok) throw new Error('Failed to deactivate vendor')
                toast.success('Vendor deactivated successfully')
            } else {
                // Activate (update isActive to true)
                const response = await fetch(`/api/vendors/${vendor.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ isActive: true })
                })
                if (!response.ok) throw new Error('Failed to activate vendor')
                toast.success('Vendor activated successfully')
            }

            // Refresh vendor data
            await fetchVendorDetails()
            await fetchVendorStats()
        } catch (error: any) {
            toast.error(error.message || `Failed to ${action} vendor`)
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
        return <div className="p-8">Loading vendor details...</div>
    }

    if (!vendor) {
        return <div className="p-8">Vendor not found</div>
    }

    return (
        <div className="space-y-6 p-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => router.back()}>
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-3xl font-bold text-foreground">{vendor.name}</h1>
                            <Badge variant={vendor.isActive ? "default" : "secondary"}>
                                {vendor.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground mt-1">
                            Vendor Code: {vendor.code}
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={handleEdit}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Vendor
                    </Button>
                    {vendor.isActive ? (
                        <Button variant="outline" onClick={handleToggleActive}>
                            <Ban className="h-4 w-4 mr-2" />
                            Deactivate
                        </Button>
                    ) : (
                        <Button variant="outline" onClick={handleToggleActive}>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Activate
                        </Button>
                    )}
                    <Button onClick={handleCreatePO}>
                        <Plus className="h-4 w-4 mr-2" />
                        Create Purchase Order
                    </Button>
                </div>
            </div>

            {/* Stats Cards */}
            {stats && (
                <div className="grid grid-cols-4 gap-4">
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-muted-foreground">Total Purchase Orders</p>
                                    <p className="text-2xl font-bold">{stats.totalPurchaseOrders}</p>
                                </div>
                                <ShoppingCart className="h-8 w-8 text-muted-foreground" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-muted-foreground">Total Purchase Value</p>
                                    <p className="text-2xl font-bold">₹{stats.totalPurchaseValue.toLocaleString('en-IN')}</p>
                                </div>
                                <TrendingUp className="h-8 w-8 text-muted-foreground" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-muted-foreground">Pending Orders</p>
                                    <p className="text-2xl font-bold">{stats.pendingOrders}</p>
                                </div>
                                <Package className="h-8 w-8 text-muted-foreground" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-muted-foreground">Last Order Date</p>
                                    <p className="text-2xl font-bold">
                                        {stats.lastOrderDate ? new Date(stats.lastOrderDate).toLocaleDateString('en-IN') : 'N/A'}
                                    </p>
                                </div>
                                <Calendar className="h-8 w-8 text-muted-foreground" />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* Vendor Information */}
            <Card>
                <CardHeader>
                    <CardTitle>Vendor Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Basic Info */}
                    <div>
                        <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                            <Building2 className="h-4 w-4" />
                            Basic Information
                        </h3>
                        <div className="grid grid-cols-3 gap-4">
                            {vendor.contactPerson && (
                                <div>
                                    <p className="text-sm text-muted-foreground">Contact Person</p>
                                    <p className="font-medium">{vendor.contactPerson}</p>
                                </div>
                            )}
                            {vendor.email && (
                                <div>
                                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                                        <Mail className="h-3 w-3" /> Email
                                    </p>
                                    <p className="font-medium">{vendor.email}</p>
                                </div>
                            )}
                            {vendor.phone && (
                                <div>
                                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                                        <Phone className="h-3 w-3" /> Phone
                                    </p>
                                    <p className="font-medium">{vendor.phone}</p>
                                </div>
                            )}
                        </div>
                    </div>

                    <Separator />

                    {/* Address */}
                    {(vendor.address || vendor.city || vendor.state || vendor.pincode) && (
                        <>
                            <div>
                                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                                    <MapPin className="h-4 w-4" />
                                    Address
                                </h3>
                                <div className="space-y-2">
                                    {vendor.address && <p>{vendor.address}</p>}
                                    <p>
                                        {[vendor.city, vendor.state, vendor.pincode].filter(Boolean).join(', ')}
                                    </p>
                                </div>
                            </div>
                            <Separator />
                        </>
                    )}

                    {/* Tax Information */}
                    {(vendor.gstNumber || vendor.panNumber) && (
                        <>
                            <div>
                                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                                    <FileText className="h-4 w-4" />
                                    Tax Information
                                </h3>
                                <div className="grid grid-cols-2 gap-4">
                                    {vendor.gstNumber && (
                                        <div>
                                            <p className="text-sm text-muted-foreground">GST Number</p>
                                            <p className="font-medium font-mono">{vendor.gstNumber}</p>
                                        </div>
                                    )}
                                    {vendor.panNumber && (
                                        <div>
                                            <p className="text-sm text-muted-foreground">PAN Number</p>
                                            <p className="font-medium font-mono">{vendor.panNumber}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <Separator />
                        </>
                    )}

                    {/* Payment Terms */}
                    <div>
                        <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                            <CreditCard className="h-4 w-4" />
                            Payment Terms
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-muted-foreground">Credit Days</p>
                                <p className="font-medium">{vendor.creditDays} days</p>
                            </div>
                            {vendor.paymentTerms && (
                                <div>
                                    <p className="text-sm text-muted-foreground">Payment Terms</p>
                                    <p className="font-medium">{vendor.paymentTerms}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Purchase Orders */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Purchase Orders (Latest 10)</CardTitle>
                        <Button variant="outline" size="sm" onClick={handleCreatePO}>
                            <Plus className="h-4 w-4 mr-2" />
                            Create PO
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {vendor.purchaseOrders.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>PO Number</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {vendor.purchaseOrders.map((po) => (
                                    <TableRow key={po.id}>
                                        <TableCell className="font-medium">{po.poNumber}</TableCell>
                                        <TableCell>{new Date(po.orderDate).toLocaleDateString('en-IN')}</TableCell>
                                        <TableCell className="text-right">₹{po.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</TableCell>
                                        <TableCell>{getStatusBadge(po.status)}</TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => router.push(`/dashboard/purchase-orders/${po.id}`)}
                                            >
                                                View
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <p className="text-center text-muted-foreground py-8">
                            No purchase orders yet. Create your first purchase order with this vendor.
                        </p>
                    )}
                </CardContent>
            </Card>

            {/* Inventory Items */}
            <Card>
                <CardHeader>
                    <CardTitle>Inventory Items Supplied</CardTitle>
                </CardHeader>
                <CardContent>
                    {vendor.inventoryItems.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Item Name</TableHead>
                                    <TableHead>SKU</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead className="text-right">Current Stock</TableHead>
                                    <TableHead>Unit</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {vendor.inventoryItems.map((item) => (
                                    <TableRow key={item.id}>
                                        <TableCell className="font-medium">{item.name}</TableCell>
                                        <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                                        <TableCell>{item.category}</TableCell>
                                        <TableCell className="text-right">{item.currentStock}</TableCell>
                                        <TableCell>{item.unit}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <p className="text-center text-muted-foreground py-8">
                            No inventory items linked to this vendor yet.
                        </p>
                    )}
                </CardContent>
            </Card>

            {/* Edit Vendor Dialog */}
            <VendorFormDialog
                open={editDialogOpen}
                onOpenChange={setEditDialogOpen}
                vendor={vendor ? {
                    id: vendor.id,
                    name: vendor.name,
                    code: vendor.code,
                    contactPerson: vendor.contactPerson,
                    email: vendor.email,
                    phone: vendor.phone,
                    address: vendor.address,
                    city: vendor.city,
                    state: vendor.state,
                    pincode: vendor.pincode,
                    gstNumber: vendor.gstNumber,
                    panNumber: vendor.panNumber,
                    creditDays: vendor.creditDays,
                    paymentTerms: vendor.paymentTerms
                } : undefined}
                onSave={() => {
                    fetchVendorDetails()
                    fetchVendorStats()
                }}
            />
        </div>
    )
}
