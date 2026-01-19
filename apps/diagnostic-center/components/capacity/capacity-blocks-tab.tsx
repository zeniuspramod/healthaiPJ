"use client"

import { useState, useEffect } from "react"
import { Calendar, Plus, TrendingUp, Pencil, Trash2, Power, ChevronLeft, ChevronRight } from "lucide-react"
import { Button, Card, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Badge } from "@healthai/ui"
import { BulkCreateCapacityDialog } from "@/components/capacity/bulk-create-dialog"
import { EditCapacityDialog } from "@/components/capacity/edit-dialog"
import { DeleteConfirmDialog } from "@/components/capacity/delete-confirm-dialog"
import { StatusBadge } from "@/components/capacity/status-badge"
import { cn } from "@/lib/utils"

interface CapacityBlock {
    id: string
    date: Date
    hourBlock: string
    serviceType: string
    totalCapacity: number
    scheduledCount: number
    walkinCount: number
    availableCapacity: number
    status: string
    blockReason?: string
    isActive: boolean
}

export function CapacityBlocksTab() {
    const [stats, setStats] = useState({
        todayUsed: 0,
        todayTotal: 0,
        weekUsed: 0,
        weekTotal: 0,
        monthUsed: 0,
        monthTotal: 0
    })
    const [blocks, setBlocks] = useState<CapacityBlock[]>([])
    const [loading, setLoading] = useState(true)
    const [blocksLoading, setBlocksLoading] = useState(false)
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
    const [serviceTypeFilter, setServiceTypeFilter] = useState<string>('both')

    // Pagination
    const [page, setPage] = useState(1)
    const [pagination, setPagination] = useState({
        page: 1,
        pageSize: 20,
        total: 0,
        totalPages: 0
    })

    // Dialogs
    const [editDialog, setEditDialog] = useState<{ open: boolean, block: any }>({ open: false, block: null })
    const [deleteDialog, setDeleteDialog] = useState<{ open: boolean, block: any }>({ open: false, block: null })

    useEffect(() => {
        fetchStats()
        fetchBlocks()
    }, [])

    useEffect(() => {
        setPage(1) // Reset to page 1 when filters change
        fetchBlocks()
    }, [selectedDate, serviceTypeFilter])

    useEffect(() => {
        fetchBlocks()
    }, [page])

    const fetchStats = async () => {
        try {
            const res = await fetch('/api/capacity/utilization')
            if (res.ok) {
                const data = await res.json()
                setStats(data)
            }
        } catch (error) {
            console.error("Error fetching stats:", error)
        } finally {
            setLoading(false)
        }
    }

    const fetchBlocks = async () => {
        setBlocksLoading(true)
        try {
            const params = new URLSearchParams({
                page: page.toString(),
                pageSize: '20',
                date: selectedDate,
                ...(serviceTypeFilter !== 'both' && { serviceType: serviceTypeFilter })
            })

            const res = await fetch(`/api/capacity?${params}`)
            if (res.ok) {
                const data = await res.json()
                setBlocks(data.blocks)
                setPagination(data.pagination)
            }
        } catch (error) {
            console.error("Error fetching blocks:", error)
        } finally {
            setBlocksLoading(false)
        }
    }

    const handleSuccess = () => {
        fetchStats()
        fetchBlocks()
    }

    const handleEdit = (block: CapacityBlock) => {
        setEditDialog({ open: true, block })
    }

    const handleDelete = (block: CapacityBlock) => {
        setDeleteDialog({ open: true, block })
    }

    const confirmDelete = async () => {
        if (!deleteDialog.block) return

        try {
            const res = await fetch(`/api/capacity/${deleteDialog.block.id}`, {
                method: 'DELETE'
            })

            if (res.ok) {
                setDeleteDialog({ open: false, block: null })
                handleSuccess()
            } else {
                const error = await res.json()
                alert(error.error || "Failed to delete capacity block")
            }
        } catch (error) {
            console.error("Error deleting block:", error)
            alert("Failed to delete capacity block")
        }
    }

    const handleToggle = async (block: CapacityBlock) => {
        try {
            const res = await fetch(`/api/capacity/${block.id}/toggle`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isActive: !block.isActive })
            })

            if (res.ok) {
                handleSuccess()
            }
        } catch (error) {
            console.error("Error toggling block:", error)
        }
    }

    const todayPercent = stats.todayTotal > 0 ? Math.round((stats.todayUsed / stats.todayTotal) * 100) : 0
    const weekPercent = stats.weekTotal > 0 ? Math.round((stats.weekUsed / stats.weekTotal) * 100) : 0
    const monthPercent = stats.monthTotal > 0 ? Math.round((stats.monthUsed / stats.monthTotal) * 100) : 0

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    {/* Removed title as it will be in tabs */}
                </div>
                <BulkCreateCapacityDialog onSuccess={handleSuccess}>
                    <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        Create Capacity
                    </Button>
                </BulkCreateCapacityDialog>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card className="p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Today</p>
                            <p className="text-2xl font-bold">{todayPercent}%</p>
                            <p className="text-xs text-muted-foreground mt-1">
                                {stats.todayUsed} / {stats.todayTotal} slots used
                            </p>
                        </div>
                        <div className={`p-3 rounded-full ${todayPercent >= 80 ? 'bg-red-100' : todayPercent >= 50 ? 'bg-yellow-100' : 'bg-green-100'
                            }`}>
                            <TrendingUp className={`h-6 w-6 ${todayPercent >= 80 ? 'text-red-600' : todayPercent >= 50 ? 'text-yellow-600' : 'text-green-600'
                                }`} />
                        </div>
                    </div>
                </Card>

                <Card className="p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">This Week</p>
                            <p className="text-2xl font-bold">{weekPercent}%</p>
                            <p className="text-xs text-muted-foreground mt-1">
                                {stats.weekUsed} / {stats.weekTotal} slots used
                            </p>
                        </div>
                        <div className={`p-3 rounded-full ${weekPercent >= 80 ? 'bg-red-100' : weekPercent >= 50 ? 'bg-yellow-100' : 'bg-green-100'
                            }`}>
                            <Calendar className={`h-6 w-6 ${weekPercent >= 80 ? 'text-red-600' : weekPercent >= 50 ? 'text-yellow-600' : 'text-green-600'
                                }`} />
                        </div>
                    </div>
                </Card>

                <Card className="p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Next Month</p>
                            <p className="text-2xl font-bold">{monthPercent}%</p>
                            <p className="text-xs text-muted-foreground mt-1">
                                {stats.monthUsed} / {stats.monthTotal} slots used
                            </p>
                        </div>
                        <div className={`p-3 rounded-full ${monthPercent >= 80 ? 'bg-red-100' : monthPercent >= 50 ? 'bg-yellow-100' : 'bg-green-100'
                            }`}>
                            <Calendar className={`h-6 w-6 ${monthPercent >= 80 ? 'text-red-600' : monthPercent >= 50 ? 'text-yellow-600' : 'text-green-600'
                                }`} />
                        </div>
                    </div>
                </Card>
            </div>

            {/* Capacity Blocks Table */}
            <Card className="p-6">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold">Capacity Blocks</h2>
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                            <Label className="whitespace-nowrap">Date:</Label>
                            <Input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="w-auto"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <Label className="whitespace-nowrap">Service Type:</Label>
                            <Select value={serviceTypeFilter} onValueChange={setServiceTypeFilter}>
                                <SelectTrigger className="w-[180px]">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="both">All Services</SelectItem>
                                    <SelectItem value="lab">Lab Only</SelectItem>
                                    <SelectItem value="imaging">Imaging Only</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {blocksLoading ? (
                    <p className="text-muted-foreground text-center py-8">Loading blocks...</p>
                ) : blocks.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">
                        No capacity blocks found for selected date
                    </p>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b">
                                        <th className="text-left py-3 px-4">Time</th>
                                        <th className="text-left py-3 px-4">Service</th>
                                        <th className="text-right py-3 px-4">Capacity</th>
                                        <th className="text-center py-3 px-4">Status</th>
                                        <th className="text-right py-3 px-4">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {blocks.map((block) => {
                                        return (
                                            <tr key={block.id} className="border-b hover:bg-muted/50">
                                                <td className="py-3 px-4 font-medium">{block.hourBlock}</td>
                                                <td className="py-3 px-4">
                                                    <Badge variant="outline" className="capitalize">
                                                        {block.serviceType}
                                                    </Badge>
                                                </td>
                                                <td className="py-3 px-4 text-right">
                                                    <div className="flex flex-col items-end">
                                                        <span className="font-semibold">{block.availableCapacity}/{block.totalCapacity}</span>
                                                        <span className="text-xs text-muted-foreground">
                                                            {block.scheduledCount} scheduled, {block.walkinCount} walk-in
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                    <StatusBadge block={block} />
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center justify-end gap-1">
                                                        {/* Edit */}
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleEdit(block)}
                                                            title="Edit capacity block"
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </Button>

                                                        {/* Toggle Active */}
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleToggle(block)}
                                                            title={block.isActive ? "Deactivate" : "Activate"}
                                                        >
                                                            <Power className={cn(
                                                                "h-4 w-4",
                                                                block.isActive ? "text-green-600" : "text-gray-400"
                                                            )} />
                                                        </Button>

                                                        {/* Delete */}
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleDelete(block)}
                                                            disabled={block.scheduledCount > 0}
                                                            title={
                                                                block.scheduledCount > 0
                                                                    ? "Cannot delete - has appointments"
                                                                    : "Delete capacity block"
                                                            }
                                                        >
                                                            <Trash2 className={cn(
                                                                "h-4 w-4",
                                                                block.scheduledCount > 0 ? "text-gray-300" : "text-destructive"
                                                            )} />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {pagination.totalPages > 1 && (
                            <div className="flex items-center justify-between px-2 py-4 border-t mt-4">
                                <div className="text-sm text-muted-foreground">
                                    Showing {(pagination.page - 1) * pagination.pageSize + 1} to{" "}
                                    {Math.min(pagination.page * pagination.pageSize, pagination.total)} of{" "}
                                    {pagination.total} blocks
                                </div>

                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setPage(page - 1)}
                                        disabled={page === 1}
                                    >
                                        <ChevronLeft className="h-4 w-4 mr-1" />
                                        Previous
                                    </Button>

                                    <div className="text-sm font-medium">
                                        Page {pagination.page} of {pagination.totalPages}
                                    </div>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setPage(page + 1)}
                                        disabled={page === pagination.totalPages}
                                    >
                                        Next
                                        <ChevronRight className="h-4 w-4 ml-1" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </Card>

            {/* Dialogs */}
            <EditCapacityDialog
                block={editDialog.block}
                open={editDialog.open}
                onClose={() => setEditDialog({ open: false, block: null })}
                onSuccess={handleSuccess}
            />

            <DeleteConfirmDialog
                block={deleteDialog.block}
                open={deleteDialog.open}
                onClose={() => setDeleteDialog({ open: false, block: null })}
                onConfirm={confirmDelete}
            />
        </div>
    )
}
