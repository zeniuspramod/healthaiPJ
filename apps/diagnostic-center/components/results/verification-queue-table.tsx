"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@healthai/ui"
import { Badge, Button } from "@healthai/ui"
import { FileText, CheckCircle, Send, AlertTriangle, Clock } from "lucide-react"
import { ReportReviewDialog } from "./report-review-dialog"
import { toast } from "sonner"

interface VerificationQueueItem {
    id: string
    reportNumber: string
    patientName: string
    mrn: string
    tests: string[]
    status: string
    priority: string
    submittedBy: string
    submittedAt: string
    hasCriticalValues: boolean
}

export function VerificationQueueTable() {
    const [queue, setQueue] = useState<VerificationQueueItem[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedReport, setSelectedReport] = useState<string | null>(null)

    const fetchQueue = async () => {
        try {
            const res = await fetch('/api/results/verification-queue')
            if (res.ok) {
                const data = await res.json()
                setQueue(data)
            }
        } catch (error) {
            console.error('Error fetching queue:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchQueue()

        // Auto-refresh every 30 seconds
        const interval = setInterval(fetchQueue, 30000)
        return () => clearInterval(interval)
    }, [])

    const handleRelease = async (reportId: string) => {
        try {
            const res = await fetch(`/api/results/${reportId}/release`, {
                method: 'POST'
            })

            if (res.ok) {
                toast.success('Report released successfully')
                fetchQueue() // Refresh queue
            } else {
                toast.error('Failed to release report')
            }
        } catch (error) {
            console.error('Error releasing report:', error)
            toast.error('Failed to release report')
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'draft':
                return <Badge variant="secondary" className="gap-1"><Clock className="h-3 w-3" /> Pending</Badge>
            case 'verified':
                return <Badge variant="default" className="gap-1 bg-green-600"><CheckCircle className="h-3 w-3" /> Verified</Badge>
            case 'released':
                return <Badge variant="outline" className="gap-1"><Send className="h-3 w-3" /> Released</Badge>
            default:
                return <Badge>{status}</Badge>
        }
    }

    const getPriorityBadge = (priority: string, hasCritical: boolean) => {
        if (hasCritical || priority === 'urgent') {
            return <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" /> Urgent</Badge>
        }
        return <Badge variant="outline">Normal</Badge>
    }

    if (loading) {
        return <div className="flex items-center justify-center p-8">Loading...</div>
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                        <span>Verification Queue</span>
                        <Button variant="outline" size="sm" onClick={fetchQueue}>
                            Refresh
                        </Button>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Patient</TableHead>
                                <TableHead>MRN</TableHead>
                                <TableHead>Report #</TableHead>
                                <TableHead>Tests</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Priority</TableHead>
                                <TableHead>Submitted By</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {queue.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                                        No reports in verification queue
                                    </TableCell>
                                </TableRow>
                            ) : (
                                queue.map((item) => (
                                    <TableRow key={item.id}>
                                        <TableCell className="font-medium">{item.patientName}</TableCell>
                                        <TableCell>{item.mrn}</TableCell>
                                        <TableCell className="font-mono text-sm">{item.reportNumber}</TableCell>
                                        <TableCell className="max-w-xs truncate">{item.tests.join(', ')}</TableCell>
                                        <TableCell>{getStatusBadge(item.status)}</TableCell>
                                        <TableCell>{getPriorityBadge(item.priority, item.hasCriticalValues)}</TableCell>
                                        <TableCell className="text-sm text-muted-foreground">{item.submittedBy}</TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {item.status === 'draft' && (
                                                    <Button
                                                        size="sm"
                                                        onClick={() => setSelectedReport(item.id)}
                                                        className="gap-2"
                                                    >
                                                        <FileText className="h-4 w-4" />
                                                        Review & Sign
                                                    </Button>
                                                )}
                                                {item.status === 'verified' && (
                                                    <>
                                                        <Badge variant="default" className="gap-1 bg-green-600">
                                                            <CheckCircle className="h-3 w-3" /> Completed
                                                        </Badge>
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => handleRelease(item.id)}
                                                            className="gap-2"
                                                        >
                                                            <Send className="h-4 w-4" />
                                                            Release
                                                        </Button>
                                                    </>
                                                )}
                                                {item.status === 'released' && (
                                                    <Badge variant="outline" className="gap-1">
                                                        <CheckCircle className="h-3 w-3" /> Released
                                                    </Badge>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {selectedReport && (
                <ReportReviewDialog
                    reportId={selectedReport}
                    open={!!selectedReport}
                    onOpenChange={(open) => {
                        if (!open) {
                            setSelectedReport(null)
                            fetchQueue() // Refresh after closing
                        }
                    }}
                />
            )}
        </>
    )
}
