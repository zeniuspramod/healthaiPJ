"use client"

import { useState, useEffect, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, Button } from "@healthai/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@healthai/ui"
import { CheckCircle, X, AlertTriangle, Loader2, Undo2, History, AlertCircle, Printer, ChevronLeft, ChevronRight } from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"
import { Textarea, Badge } from "@healthai/ui"
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@healthai/ui"

interface ReportReviewDialogProps {
    reportId: string
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function ReportReviewDialog({ reportId, open, onOpenChange }: ReportReviewDialogProps) {
    const [loading, setLoading] = useState(true)
    const [verifying, setVerifying] = useState(false)
    const [rejecting, setRejecting] = useState(false)
    const [data, setData] = useState<any>(null)

    const [testNamesMap, setTestNamesMap] = useState<Record<string, string>>({})

    // Pagination State (Index of Test Name keys)
    const [currentTestIndex, setCurrentTestIndex] = useState(0)

    // Rejection State
    const [showRejectDialog, setShowRejectDialog] = useState(false)
    const [rejectionReason, setRejectionReason] = useState("")

    // History State
    const [showHistory, setShowHistory] = useState(false)
    const [historyData, setHistoryData] = useState<any[]>([])
    const [loadingHistory, setLoadingHistory] = useState(false)

    useEffect(() => {
        if (open && reportId) {
            fetchReportData()
            // Reset pagination
            setCurrentTestIndex(0)
        }
    }, [open, reportId])

    const fetchReportData = async () => {
        setLoading(true)
        try {
            const res = await fetch(`/api/results/${reportId}`)
            if (res.ok) {
                const responseData = await res.json()
                setData(responseData)
                if (responseData.testNamesMap) {
                    setTestNamesMap(responseData.testNamesMap)
                }
            } else {
                toast.error('Failed to load report')
            }
        } catch (error) {
            console.error('Error fetching report:', error)
            toast.error('Failed to load report')
        } finally {
            setLoading(false)
        }
    }

    const fetchHistory = async () => {
        setLoadingHistory(true)
        try {
            const res = await fetch(`/api/results/${reportId}/history`)
            if (res.ok) {
                const history = await res.json()
                setHistoryData(history)
            }
        } catch (error) {
            console.error('Error fetching history:', error)
        } finally {
            setLoadingHistory(false)
        }
    }

    // Group items by testId (to ensure all parameters of a test stay together)
    const groupedItems = useMemo(() => {
        if (!data?.report?.items) return {}
        const groups: Record<string, any[]> = {}
        data.report.items.forEach((item: any) => {
            // Group by testId if available, fallback to testName ONLY if necessary
            const key = item.testId || item.testName || 'Unknown'
            if (!groups[key]) groups[key] = []
            groups[key].push(item)
        })
        return groups
    }, [data])

    const testIds = Object.keys(groupedItems)
    const currentTestId = testIds[currentTestIndex]
    const currentItems = groupedItems[currentTestId] || []
    // Use authoritative name from map, or fallback to first item's testName
    const currentTestName = testNamesMap[currentTestId] || currentItems[0]?.testName || 'Unknown Test'

    const isFirstPage = currentTestIndex === 0
    const isLastPage = currentTestIndex === testIds.length - 1

    const handleNext = () => {
        if (!isLastPage) setCurrentTestIndex(prev => prev + 1)
    }

    const handlePrevious = () => {
        if (!isFirstPage) setCurrentTestIndex(prev => prev - 1)
    }

    const handleVerifySign = async () => {
        setVerifying(true)
        try {
            const res = await fetch(`/api/results/${reportId}/verify`, {
                method: 'POST'
            })

            if (res.ok) {
                toast.success('Report verified and signed successfully')
                onOpenChange(false)
            } else {
                toast.error('Failed to verify report')
            }
        } catch (error) {
            console.error('Error verifying report:', error)
            toast.error('Failed to verify report')
        } finally {
            setVerifying(false)
        }
    }

    const handleReject = async () => {
        if (!rejectionReason.trim()) {
            toast.error("Please provide a reason for rejection")
            return
        }

        setRejecting(true)
        try {
            const res = await fetch(`/api/results/${reportId}/reject`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reason: rejectionReason })
            })

            if (res.ok) {
                toast.success('Report returned to technician')
                setShowRejectDialog(false)
                onOpenChange(false)
            } else {
                toast.error('Failed to reject report')
            }
        } catch (error) {
            console.error('Error rejecting report:', error)
            toast.error('Failed to reject report')
        } finally {
            setRejecting(false)
        }
    }

    const handlePrint = () => {
        window.print()
    }

    if (loading) {
        return (
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Loading Report...</DialogTitle>
                    </DialogHeader>
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                </DialogContent>
            </Dialog>
        )
    }

    if (!data) return null

    const { report, tenant } = data
    const patient = report.patient
    const age = patient.dateOfBirth
        ? Math.floor((new Date().getTime() - new Date(patient.dateOfBirth).getTime()) / (1000 * 60 * 60 * 24 * 365))
        : 'N/A'

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="max-w-6xl w-[95vw] h-[90vh] flex flex-col p-0 gap-0">
                    {/* Custom Header */}
                    <div className="px-6 py-4 border-b flex justify-between items-start bg-muted/20">
                        <div>
                            <DialogTitle className="text-xl">Review Report: {report.reportNumber}</DialogTitle>
                            <div className="mt-2 text-sm text-muted-foreground">
                                <p className="font-bold text-foreground text-lg">{tenant.name}</p>
                                <p>{tenant.address}</p>
                                {tenant.gstin && <p>GSTIN: {tenant.gstin}</p>}
                            </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            <div className="flex items-center gap-2 mb-1">
                                <Button variant="ghost" size="sm" onClick={() => {
                                    setShowHistory(true)
                                    fetchHistory()
                                }}>
                                    <History className="h-4 w-4 mr-2" />
                                    History
                                </Button>
                                <Button variant="ghost" size="sm" onClick={handlePrint}>
                                    <Printer className="h-4 w-4 mr-2" />
                                    Print
                                </Button>
                            </div>
                            {report.status !== 'verified' && (
                                <Badge variant="outline" className="capitalize px-3 py-1">{report.status}</Badge>
                            )}
                            <p className="text-sm text-muted-foreground w-64 text-right">
                                <span className="font-medium">Date:</span> {format(new Date(report.reportDate), 'dd MMM yyyy')}
                            </p>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {/* Patient & Ref Info */}
                        <div className="grid grid-cols-2 gap-4 text-sm border rounded-lg p-4 bg-card shadow-sm">
                            <div className="space-y-1">
                                <h3 className="font-semibold text-base text-primary">{patient.firstName} {patient.lastName}</h3>
                                <p className="text-muted-foreground">{patient.gender}, {age} Years</p>
                                <p className="text-muted-foreground font-mono text-xs">MRN: {patient.mrn}</p>
                            </div>
                            <div className="text-right space-y-1">
                                {report.order?.referringProvider && (
                                    <p><span className="font-medium text-muted-foreground">Referred By:</span> <span className="font-semibold">{report.order.referringProvider.name}</span></p>
                                )}
                            </div>
                        </div>

                        {/* Critical Values Warning */}
                        {report.hasCriticalValues && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-3 animate-pulse">
                                <AlertTriangle className="h-5 w-5 text-red-600" />
                                <div>
                                    <p className="font-semibold text-red-900 text-sm">Critical Values Detected</p>
                                </div>
                            </div>
                        )}

                        {/* Pagination Indicator */}
                        {testIds.length > 1 && (
                            <div className="flex items-center justify-between text-sm text-muted-foreground bg-muted/40 px-4 py-2 rounded-md border">
                                <span>Test {currentTestIndex + 1} of {testIds.length}</span>
                                <span className="font-semibold text-foreground bg-background px-2 py-0.5 rounded border">{currentTestName}</span>
                            </div>
                        )}

                        {/* Single Group Result Table */}
                        <div className="border rounded-lg overflow-hidden shadow-sm">
                            <div className="bg-primary/5 px-4 py-3 border-b flex justify-between items-center">
                                <h4 className="font-bold text-primary text-lg">{currentTestName}</h4>
                            </div>
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                                        <TableHead className="w-[35%] font-semibold">Parameter</TableHead>
                                        <TableHead className="font-semibold">Result</TableHead>
                                        <TableHead className="font-semibold">Unit</TableHead>
                                        <TableHead className="font-semibold">Normal Range</TableHead>
                                        <TableHead className="font-semibold">Flag</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {currentItems.map((item: any) => (
                                        <TableRow key={item.id} className={item.isCritical ? 'bg-red-50/70 hover:bg-red-100/70 transition-colors' : 'hover:bg-muted/5 transition-colors'}>
                                            <TableCell className="font-medium">{item.parameter || item.testName}</TableCell>
                                            <TableCell className={item.isCritical ? 'font-bold text-red-600 text-base' : 'font-medium'}>
                                                {item.value}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground text-sm">{item.unit || '-'}</TableCell>
                                            <TableCell className="text-muted-foreground text-sm font-mono">{item.normalRange || '-'}</TableCell>
                                            <TableCell>
                                                {item.flag && item.flag !== 'normal' && (
                                                    <Badge variant={item.isCritical ? "destructive" : "secondary"} className="text-[10px] h-5 px-2">
                                                        {item.flag}
                                                    </Badge>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <DialogFooter className="border-t p-4 flex items-center justify-between bg-muted/20 gap-4">
                        <div className="flex-1">
                            {/* Pagination Controls moved to left for balance */}
                            {testIds.length > 1 && (
                                <div className="flex items-center gap-2">
                                    <Button variant="outline" size="icon" onClick={handlePrevious} disabled={isFirstPage}>
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    <Button variant="outline" size="icon" onClick={handleNext} disabled={isLastPage}>
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            <Button variant="outline" onClick={() => onOpenChange(false)}>
                                Cancel
                            </Button>

                            {report.status === 'draft' && (
                                <Button
                                    variant="destructive"
                                    onClick={() => setShowRejectDialog(true)}
                                    className="gap-2"
                                >
                                    <Undo2 className="h-4 w-4" />
                                    Reject
                                </Button>
                            )}

                            <Button
                                onClick={handleVerifySign}
                                disabled={verifying || report.status !== 'draft'}
                                className="gap-2 min-w-[140px]"
                            >
                                {verifying ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Verifying...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle className="h-4 w-4" />
                                        Verify & Sign
                                    </>
                                )}
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Rejection Dialog */}
            <AlertDialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Reject Report & Return to Technician</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will send the order back to the "Processing" queue for the technician to correct or re-test.
                            Please provide a reason.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="py-2">
                        <Textarea
                            placeholder="Reason for rejection (e.g., Gross hemolysis, value mismatch...)"
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            rows={3}
                        />
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <Button
                            variant="destructive"
                            onClick={handleReject}
                            disabled={rejecting || !rejectionReason.trim()}
                        >
                            {rejecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Reject Report
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* History Dialog */}
            <Dialog open={showHistory} onOpenChange={setShowHistory}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Report History</DialogTitle>
                    </DialogHeader>
                    <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-1">
                        {loadingHistory ? (
                            <div className="flex justify-center p-4"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
                        ) : historyData.length === 0 ? (
                            <p className="text-center text-muted-foreground p-4">No history available.</p>
                        ) : (
                            <div className="relative border-l ml-3 pl-6 space-y-6 py-2">
                                {historyData.map((item, i) => (
                                    <div key={item.id} className="relative">
                                        <div className={`absolute -left-[29px] top-1 h-3 w-3 rounded-full border-2 border-background ${item.status === 'rejected' ? 'bg-red-500' :
                                            item.status === 'verified' ? 'bg-green-500' : 'bg-gray-400'
                                            }`} />
                                        <div className="text-sm">
                                            <div className="flex justify-between mb-1">
                                                <span className={`font-semibold capitalize ${item.status === 'rejected' ? 'text-red-600' : ''
                                                    }`}>{item.status}</span>
                                                <span className="text-xs text-muted-foreground">
                                                    {format(new Date(item.createdAt), 'dd MMM HH:mm')}
                                                </span>
                                            </div>
                                            {item.reason && (
                                                <div className="bg-muted p-2 rounded text-xs mt-1 text-foreground">
                                                    {item.reason}
                                                </div>
                                            )}
                                            {item.changedBy && (
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    By: User
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    )
}
