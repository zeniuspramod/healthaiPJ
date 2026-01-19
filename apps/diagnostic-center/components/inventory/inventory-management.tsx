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
    Package,
    AlertTriangle,
    TrendingDown,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    Upload,
    Pencil
} from 'lucide-react'
import { toast } from 'sonner'
import { InventoryFormDialog } from './inventory-form-dialog'
import { StockMovementDialog } from './stock-movement-dialog'
import { BulkUploadDialog } from './bulk-upload-dialog'

interface InventoryItem {
    id: string
    name: string
    sku: string
    category: string
    currentStock: number
    minStock: number
    maxStock?: number
    unit: string
    unitPrice: number
    gstRate: number
    vendor?: {
        name: string
    }
    isActive: boolean
}

const ITEMS_PER_PAGE = 10

export function InventoryManagement() {
    const [items, setItems] = useState<InventoryItem[]>([])
    const [loading, setLoading] = useState(true)
    const [categoryFilter, setCategoryFilter] = useState<string>('all')
    const [searchTerm, setSearchTerm] = useState('')
    const [currentPage, setCurrentPage] = useState(1)

    // Dialog states
    const [formOpen, setFormOpen] = useState(false)
    const [stockMovementOpen, setStockMovementOpen] = useState(false)
    const [bulkUploadOpen, setBulkUploadOpen] = useState(false)
    const [selectedItem, setSelectedItem] = useState<InventoryItem | undefined>()
    const [stockMovementItem, setStockMovementItem] = useState<InventoryItem | null>(null)

    useEffect(() => {
        fetchInventory()
    }, [categoryFilter])

    const fetchInventory = async () => {
        try {
            const params = new URLSearchParams()
            if (categoryFilter !== 'all') params.append('category', categoryFilter)

            const response = await fetch(`/api/inventory?${params}`)
            if (!response.ok) throw new Error('Failed to fetch inventory')

            const data = await response.json()
            setItems(data)
        } catch (error) {
            toast.error('Failed to load inventory')
        } finally {
            setLoading(false)
        }
    }

    const getStockBadge = (item: InventoryItem) => {
        const stockLevel = item.currentStock
        const minStock = item.minStock

        if (stockLevel === 0) {
            return <Badge className="bg-red-600">Out of Stock</Badge>
        } else if (stockLevel <= minStock) {
            return <Badge className="bg-orange-600">Low Stock</Badge>
        } else if (item.maxStock && stockLevel >= item.maxStock) {
            return <Badge className="bg-blue-600">Max Stock</Badge>
        } else {
            return <Badge className="bg-green-600">In Stock</Badge>
        }
    }

    const getCategoryIcon = (category: string) => {
        const icons: Record<string, string> = {
            reagent: '🧪',
            consumable: '🧤',
            equipment_part: '🔧',
            general_supply: '📦'
        }
        return icons[category] || '📦'
    }

    // Handler functions
    const handleAdd = () => {
        setSelectedItem(undefined)
        setFormOpen(true)
    }

    const handleEdit = (item: InventoryItem) => {
        setSelectedItem(item)
        setFormOpen(true)
    }

    const handleStockMovement = (item: InventoryItem) => {
        setStockMovementItem(item)
        setStockMovementOpen(true)
    }

    const handleBulkUpload = () => {
        setBulkUploadOpen(true)
    }

    // Filter and search
    const filteredItems = items.filter(item =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.vendor?.name.toLowerCase().includes(searchTerm.toLowerCase())
    )

    // Pagination
    const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE)
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
    const endIndex = startIndex + ITEMS_PER_PAGE
    const paginatedItems = filteredItems.slice(startIndex, endIndex)

    // Stats
    const totalItems = items.length
    const lowStockItems = items.filter(i => i.currentStock <= i.minStock).length
    const outOfStockItems = items.filter(i => i.currentStock === 0).length
    const totalValue = items.reduce((sum, i) => sum + (i.currentStock * i.unitPrice), 0)

    if (loading) {
        return <div>Loading inventory...</div>
    }

    return (
        <div className="space-y-4">
            {/* Stats Cards */}
            <div className="grid grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Items</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalItems}</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-orange-600">
                            {lowStockItems}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">
                            {outOfStockItems}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Value</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            ₹{totalValue.toLocaleString('en-IN')}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters & Search */}
            <div className="flex justify-between items-center">
                <div className="flex gap-2">
                    {['all', 'reagent', 'consumable', 'equipment_part', 'general_supply'].map((category) => (
                        <Button
                            key={category}
                            variant={categoryFilter === category ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => {
                                setCategoryFilter(category)
                                setCurrentPage(1) // Reset to first page
                            }}
                            className="capitalize"
                        >
                            {category === 'all' ? 'All' : category.replace('_', ' ')}
                        </Button>
                    ))}
                </div>

                <div className="flex gap-2">
                    <div className="relative w-64">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search inventory..."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value)
                                setCurrentPage(1) // Reset to first page
                            }}
                            className="pl-8"
                        />
                    </div>
                    <Button variant="outline" onClick={handleBulkUpload}>
                        <Upload className="h-4 w-4 mr-2" />
                        Bulk Upload
                    </Button>
                    <Button onClick={handleAdd}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Item
                    </Button>
                </div>
            </div>

            {/* Inventory Table */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Inventory Items</CardTitle>
                            <CardDescription>
                                Showing {startIndex + 1}-{Math.min(endIndex, filteredItems.length)} of {filteredItems.length} items
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>SKU</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead>Current Stock</TableHead>
                                <TableHead>Min Stock</TableHead>
                                <TableHead>Unit</TableHead>
                                <TableHead>Unit Price</TableHead>
                                <TableHead>GST</TableHead>
                                <TableHead>Vendor</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedItems.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={11} className="text-center text-muted-foreground">
                                        No inventory items found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                paginatedItems.map((item) => (
                                    <TableRow key={item.id}>
                                        <TableCell className="font-mono text-sm">
                                            {item.sku}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            <div className="flex items-center gap-2">
                                                <span>{getCategoryIcon(item.category)}</span>
                                                <span>{item.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="capitalize">
                                                {item.category.replace('_', ' ')}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <span className={item.currentStock <= item.minStock ? 'text-red-600 font-semibold' : ''}>
                                                {item.currentStock}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {item.minStock}
                                        </TableCell>
                                        <TableCell>{item.unit}</TableCell>
                                        <TableCell>₹{item.unitPrice.toFixed(2)}</TableCell>
                                        <TableCell>{item.gstRate}%</TableCell>
                                        <TableCell className="text-sm">
                                            {item.vendor?.name || '-'}
                                        </TableCell>
                                        <TableCell>{getStockBadge(item)}</TableCell>
                                        <TableCell>
                                            <div className="flex gap-1">
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => handleEdit(item)}
                                                    title="Edit item"
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => handleStockMovement(item)}
                                                    title="Stock movement"
                                                >
                                                    <ArrowUpDown className="h-4 w-4" />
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

            {/* Dialogs */}
            <InventoryFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                item={selectedItem}
                onSave={fetchInventory}
            />

            <StockMovementDialog
                open={stockMovementOpen}
                onOpenChange={setStockMovementOpen}
                item={stockMovementItem}
                onSave={fetchInventory}
            />

            <BulkUploadDialog
                open={bulkUploadOpen}
                onOpenChange={setBulkUploadOpen}
                onUploadComplete={fetchInventory}
            />
        </div>
    )
}
