"use client"

import { useState, useEffect } from "react"
import {
    Card, CardContent, CardHeader, CardTitle, Badge, Button,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@healthai/ui"
import { Camera, Play, FileText, CheckCircle, Clock, Scan, ChevronLeft, ChevronRight } from "lucide-react"
import { UploadReportModal } from "./upload-report-modal"

interface ImagingQueueItem {
    id: string
    orderNumber: string
    patientName: string
    mrn: string
    services: string[]
    status: 'scheduled' | 'in_progress' | 'completed' | 'reported'
    priority: 'routine' | 'urgent' | 'stat'
    waitTime: string
    category: string
}

export function ImagingWorkQueue() {
    const [activeTab, setActiveTab] = useState<'imaging' | 'reporting'>('imaging')
    const [items, setItems] = useState<ImagingQueueItem[]>([])
    const [loading, setLoading] = useState(true)
    const [statusFilter, setStatusFilter] = useState<string>('all')
    const [currentPage, setCurrentPage] = useState(1)
    const itemsPerPage = 10

    // Upload modal state
    const [uploadModalOpen, setUploadModalOpen] = useState(false)
    const [selectedOrder, setSelectedOrder] = useState<ImagingQueueItem | null>(null)


    // Fetch imaging orders
    const fetchQueue = async () => {
        try {
            // Imaging tab shows scheduled AND in_progress (active scans)
            // Reporting tab shows completed (scans done, waiting for report)
            const status = activeTab === 'imaging' ? 'scheduled,in_progress' : 'completed'
            const res = await fetch(`/api/imaging-orders?status=${status}`)

            if (res.ok) {
                const data = await res.json()
                const queueItems = (data || []).map((order: any) => ({
                    id: order.id,
                    orderNumber: order.orderNumber || order.queueToken || 'N/A',
                    mrn: order.patient?.mrn || 'N/A',
                    patientName: order.patient
                        ? `${order.patient.firstName} ${order.patient.lastName}`
                        : 'Unknown',
                    services: [
                        order.serviceName,
                        ...(order.items?.map((item: any) => item.serviceName || item.service?.name) || [])
                    ].filter(Boolean),
                    status: order.status,
                    priority: order.priority || 'routine',
                    waitTime: calculateWaitTime(order.createdAt),
                    category: order.category || order.service?.category || 'General',
                    startedAt: order.imagingStartedAt // Ensure API returns this
                }))
                setItems(queueItems)
            }
        } catch (error) {
            console.error('Error fetching imaging orders:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchQueue()
        setCurrentPage(1) // Reset to first page on tab change
    }, [activeTab])

    // Real-time updates via Socket.IO
    useEffect(() => {
        const handleImagingUpdate = () => {
            fetchQueue()
        }

        if (typeof window !== 'undefined') {
            const socket = (window as any).socket
            if (socket) {
                socket.on('imaging-order:created', handleImagingUpdate)
                socket.on('imaging-order:started', handleImagingUpdate)
                socket.on('imaging-order:completed', handleImagingUpdate)
                socket.on('queue:item:added', handleImagingUpdate)
                socket.on('queue:updated', handleImagingUpdate) // Listen for general updates

                return () => {
                    socket.off('imaging-order:created', handleImagingUpdate)
                    socket.off('imaging-order:started', handleImagingUpdate)
                    socket.off('imaging-order:completed', handleImagingUpdate)
                    socket.off('queue:item:added', handleImagingUpdate)
                    socket.off('queue:updated', handleImagingUpdate)
                }
            }
        }

        // Fallback polling
        const interval = setInterval(fetchQueue, 30000)
        return () => clearInterval(interval)
    }, [activeTab])

    const calculateWaitTime = (createdAt: string) => {
        if (!createdAt) return '0m'
        const diff = Date.now() - new Date(createdAt).getTime()
        const minutes = Math.floor(diff / 60000)
        return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h`
    }

    // Filter and paginate
    const filteredItems = items.filter(item => {
        const tabMatch = activeTab === 'imaging'
            ? (item.status === 'scheduled' || item.status === 'in_progress')
            : item.status === 'completed'

        const statusMatch = statusFilter === 'all' || item.priority === statusFilter
        return tabMatch && statusMatch
    })

    const totalPages = Math.ceil(filteredItems.length / itemsPerPage)
    const paginatedItems = filteredItems.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    )

    const getPriorityBadge = (priority: string) => {
        switch (priority) {
            case 'stat':
                return <Badge variant="destructive" className="text-xs font-semibold">STAT</Badge>
            case 'urgent':
                return <Badge variant="destructive" className="text-xs">URGENT</Badge>
            default:
                return <Badge variant="outline" className="text-xs">Routine</Badge>
        }
    }

    const handleUpdateStatus = async (orderId: string, newStatus: string) => {
        try {
            const res = await fetch(`/api/imaging-orders/${orderId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            })

            if (res.ok) {
                fetchQueue() // Refresh the queue
            } else {
                console.error(`Failed to update status to ${newStatus}`)
            }
        } catch (error) {
            console.error('Error updating status:', error)
        }
    }

    const handleUploadReport = (orderId: string) => {
        const order = items.find(item => item.id === orderId)
        if (order) {
            setSelectedOrder(order)
            setUploadModalOpen(true)
        }
    }



    return (
        <Card className="h-full">
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                    <Scan className="h-5 w-5 text-purple-600" />
                    Imaging Work Queue
                </CardTitle>
                <div className="flex items-center gap-3">
                    {/* Priority Filter */}
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-[140px]">
                            <SelectValue placeholder="Filter" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Priority</SelectItem>
                            <SelectItem value="stat">STAT Only</SelectItem>
                            <SelectItem value="urgent">Urgent Only</SelectItem>
                            <SelectItem value="routine">Routine Only</SelectItem>
                        </SelectContent>
                    </Select>

                    {/* Tab Switcher */}
                    <div className="flex p-1 bg-muted rounded-lg">
                        <button
                            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'imaging' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                            onClick={() => setActiveTab('imaging')}
                        >
                            Imaging
                        </button>
                        <button
                            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'reporting' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                            onClick={() => setActiveTab('reporting')}
                        >
                            Reporting
                        </button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                    </div>
                ) : paginatedItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                        <CheckCircle className="h-12 w-12 mb-2 opacity-20" />
                        <p>No pending items in {activeTab}</p>
                    </div>
                ) : (
                    <>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[120px]">Order #</TableHead>
                                    <TableHead>Patient</TableHead>
                                    <TableHead>MRN</TableHead>
                                    <TableHead>Service</TableHead>
                                    <TableHead className="w-[100px]">Category</TableHead>
                                    <TableHead className="w-[100px]">Wait Time</TableHead>
                                    <TableHead className="w-[100px]">Priority</TableHead>
                                    <TableHead className="w-[180px] text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedItems.map(item => (
                                    <TableRow key={item.id}>
                                        <TableCell className="font-medium">{item.orderNumber}</TableCell>
                                        <TableCell>{item.patientName}</TableCell>
                                        <TableCell className="text-muted-foreground">{item.mrn}</TableCell>
                                        <TableCell className="max-w-[250px]">
                                            <div className="truncate" title={item.services.join(', ')}>
                                                {item.services.join(', ')}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="secondary" className="text-xs capitalize">
                                                {item.category}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1 text-muted-foreground">
                                                <Clock className="h-3 w-3" />
                                                {item.waitTime}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {getPriorityBadge(item.priority)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex gap-2 justify-end">
                                                {activeTab === 'imaging' ? (
                                                    item.status === 'in_progress' ? (
                                                        <Button
                                                            size="sm"
                                                            className="gap-2 bg-green-600 hover:bg-green-700"
                                                            onClick={() => handleUpdateStatus(item.id, 'completed')}
                                                        >
                                                            Complete <CheckCircle className="h-3 w-3" />
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            size="sm"
                                                            className="gap-2 bg-purple-600 hover:bg-purple-700"
                                                            onClick={() => handleUpdateStatus(item.id, 'in_progress')}
                                                        >
                                                            Start <Play className="h-3 w-3" />
                                                        </Button>
                                                    )
                                                ) : (
                                                    <Button
                                                        size="sm"
                                                        className="gap-2 bg-blue-600 hover:bg-blue-700"
                                                        onClick={() => handleUploadReport(item.id)}
                                                    >
                                                        Upload <FileText className="h-3 w-3" />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between mt-4 pt-4 border-t">
                                <div className="text-sm text-muted-foreground">
                                    Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredItems.length)} of {filteredItems.length} entries
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                        Previous
                                    </Button>
                                    <div className="text-sm font-medium">
                                        Page {currentPage} of {totalPages}
                                    </div>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                        disabled={currentPage === totalPages}
                                    >
                                        Next
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </CardContent>

            {/* Upload Report Modal */}
            {selectedOrder && (
                <UploadReportModal
                    open={uploadModalOpen}
                    onClose={() => {
                        setUploadModalOpen(false)
                        setSelectedOrder(null)
                    }}
                    orderId={selectedOrder.id}
                    orderNumber={selectedOrder.orderNumber}
                    patientName={selectedOrder.patientName}
                    onSuccess={fetchQueue}
                />
            )}
        </Card>
    )
}
``