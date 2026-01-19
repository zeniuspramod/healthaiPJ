'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@healthai/ui'
import { Button } from '@healthai/ui'
import { Badge } from '@healthai/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@healthai/ui'
import { Input } from '@healthai/ui'
import {
    Search,
    Plus,
    Building2,
    Phone,
    Mail,
    MapPin,
    ChevronLeft,
    ChevronRight,
    Eye,
    Pencil
} from 'lucide-react'
import { toast } from 'sonner'
import { VendorFormDialog } from './vendor-form-dialog'
import { useRouter } from 'next/navigation'

interface Vendor {
    id: string
    name: string
    code: string
    contactPerson?: string
    email?: string
    phone?: string
    city?: string
    state?: string
    gstNumber?: string
    creditDays: number
    isActive: boolean
}

const ITEMS_PER_PAGE = 10

export function VendorManagement() {
    const router = useRouter()
    const [vendors, setVendors] = useState<Vendor[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all')
    const [currentPage, setCurrentPage] = useState(1)
    const [formOpen, setFormOpen] = useState(false)
    const [selectedVendor, setSelectedVendor] = useState<Vendor | undefined>()

    useEffect(() => {
        fetchVendors()
    }, [activeFilter])

    const fetchVendors = async () => {
        try {
            const params = new URLSearchParams()
            if (activeFilter !== 'all') {
                params.append('activeOnly', activeFilter === 'active' ? 'true' : 'false')
            }

            const response = await fetch(`/api/vendors?${params}`)
            if (!response.ok) throw new Error('Failed to fetch vendors')

            const data = await response.json()
            setVendors(data)
        } catch (error) {
            toast.error('Failed to load vendors')
        } finally {
            setLoading(false)
        }
    }

    const handleEdit = (vendor: Vendor) => {
        setSelectedVendor(vendor)
        setFormOpen(true)
    }

    const handleAdd = () => {
        setSelectedVendor(undefined)
        setFormOpen(true)
    }

    const handleViewDetails = (vendorId: string) => {
        router.push(`/dashboard/vendors/${vendorId}`)
    }

    // Filter and search
    const filteredVendors = vendors.filter(vendor => {
        const matchesSearch = vendor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            vendor.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
            vendor.gstNumber?.toLowerCase().includes(searchTerm.toLowerCase())

        const matchesActive = activeFilter === 'all' ||
            (activeFilter === 'active' && vendor.isActive) ||
            (activeFilter === 'inactive' && !vendor.isActive)

        return matchesSearch && matchesActive
    })

    // Pagination
    const totalPages = Math.ceil(filteredVendors.length / ITEMS_PER_PAGE)
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
    const endIndex = startIndex + ITEMS_PER_PAGE
    const paginatedVendors = filteredVendors.slice(startIndex, endIndex)

    // Stats
    const totalVendors = vendors.length
    const activeVendors = vendors.filter(v => v.isActive).length
    const inactiveVendors = vendors.filter(v => !v.isActive).length

    if (loading) {
        return <div>Loading vendors...</div>
    }

    return (
        <div className="space-y-4">
            {/* Stats Cards */}
            <div className="grid grid-cols-3 gap-4">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Vendors</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalVendors}</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Active</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                            {activeVendors}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Inactive</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-gray-600">
                            {inactiveVendors}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters & Search */}
            <div className="flex justify-between items-center">
                <div className="flex gap-2">
                    {(['all', 'active', 'inactive'] as const).map((filter) => (
                        <Button
                            key={filter}
                            variant={activeFilter === filter ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => {
                                setActiveFilter(filter)
                                setCurrentPage(1)
                            }}
                            className="capitalize"
                        >
                            {filter}
                        </Button>
                    ))}
                </div>

                <div className="flex gap-2">
                    <div className="relative w-64">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search vendors..."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value)
                                setCurrentPage(1)
                            }}
                            className="pl-8"
                        />
                    </div>
                    <Button onClick={handleAdd}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Vendor
                    </Button>
                </div>
            </div>

            {/* Vendors Table */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Vendors</CardTitle>
                            <CardDescription>
                                Showing {startIndex + 1}-{Math.min(endIndex, filteredVendors.length)} of {filteredVendors.length} vendors
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Code</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Contact</TableHead>
                                <TableHead>Location</TableHead>
                                <TableHead>GST Number</TableHead>
                                <TableHead>Credit Days</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedVendors.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center text-muted-foreground">
                                        No vendors found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                paginatedVendors.map((vendor) => (
                                    <TableRow key={vendor.id}>
                                        <TableCell className="font-mono text-sm">
                                            {vendor.code}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            <div className="flex items-center gap-2">
                                                <Building2 className="h-4 w-4 text-muted-foreground" />
                                                <span>{vendor.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="space-y-1 text-sm">
                                                {vendor.contactPerson && (
                                                    <div>{vendor.contactPerson}</div>
                                                )}
                                                {vendor.phone && (
                                                    <div className="flex items-center gap-1 text-muted-foreground">
                                                        <Phone className="h-3 w-3" />
                                                        {vendor.phone}
                                                    </div>
                                                )}
                                                {vendor.email && (
                                                    <div className="flex items-center gap-1 text-muted-foreground">
                                                        <Mail className="h-3 w-3" />
                                                        {vendor.email}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {vendor.city || vendor.state ? (
                                                <div className="flex items-center gap-1 text-sm">
                                                    <MapPin className="h-3 w-3 text-muted-foreground" />
                                                    <span>
                                                        {vendor.city}
                                                        {vendor.city && vendor.state && ', '}
                                                        {vendor.state}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-muted-foreground">-</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">
                                            {vendor.gstNumber || '-'}
                                        </TableCell>
                                        <TableCell>
                                            {vendor.creditDays > 0 ? (
                                                <Badge variant="outline">{vendor.creditDays} days</Badge>
                                            ) : (
                                                <span className="text-muted-foreground">Cash</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Badge className={vendor.isActive ? 'bg-green-600' : 'bg-gray-500'}>
                                                {vendor.isActive ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex gap-1">
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => handleViewDetails(vendor.id)}
                                                    title="View details"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => handleEdit(vendor)}
                                                    title="Edit vendor"
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between mt-4">
                            <div className="text-sm text-muted-foreground">
                                Page {currentPage} of {totalPages}
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                    disabled={currentPage === 1}
                                >
                                    <ChevronLeft className="h-4 w-4 mr-1" />
                                    Previous
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                    disabled={currentPage === totalPages}
                                >
                                    Next
                                    <ChevronRight className="h-4 w-4 ml-1" />
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Vendor Form Dialog */}
            <VendorFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                vendor={selectedVendor}
                onSave={fetchVendors}
            />
        </div>
    )
}
