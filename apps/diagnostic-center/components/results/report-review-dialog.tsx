"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@healthai/ui"
import { Button, Badge } from "@healthai/ui"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@healthai/ui"
import { CheckCircle, X, AlertTriangle, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"

interface ReportReviewDialogProps {
    reportId: string
    open: boolean
    onOpenChange: (open: boolean) => void
}

export function ReportReviewDialog({ reportId, open, onOpenChange }: ReportReviewDialogProps) {
    const [loading, setLoading] = useState(true)
    const [verifying, setVerifying] = useState(false)
    const [data, setData] = useState<any>(null)

    useEffect(() => {
        if (open && reportId) {
            fetchReportData()
        }
    }, [open, reportId])

    const fetchReportData = async () => {
        setLoading(true)
        try {
            const res = await fetch(`/api/results/${reportId}`)
            if (res.ok) {
                const responseData = await res.json()
                setData(responseData)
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

    if (!data) {
        return null
    }

    const { report, tenant } = data
    const patient = report.patient
    const age = patient.dateOfBirth
        ? Math.floor((new Date().getTime() - new Date(patient.dateOfBirth).getTime()) / (1000 * 60 * 60 * 24 * 365))
        : 'N/A'

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Review Report: {report.reportNumber}</DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Tenant Header */}
                    <div className="text-center border-b pb-4">
                        <h2 className="text-2xl font-bold text-primary">{tenant.name}</h2>
                        {tenant.address && <p className="text-sm text-muted-foreground">{tenant.address}</p>}
                        {(tenant.phone || tenant.email) && (
                            <p className="text-sm text-muted-foreground">
                                {tenant.phone && `Phone: ${tenant.phone}`}
                                {tenant.phone && tenant.email && ' | '}
                                {tenant.email && `Email: ${tenant.email}`}
                            </p>
                        )}
                    </div>

                    {/* Patient & Report Info */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <h3 className="font-semibold text-lg">{patient.firstName} {patient.lastName}</h3>
                            <p className="text-muted-foreground">
                                {patient.gender && `${patient.gender}, `}{age} Years
                            </p>
                            {report.order?.referringProvider && (
                                <p className="text-muted-foreground">
                                    Ref By: {report.order.referringProvider.name}
                                </p>
                            )}
                        </div>
                        <div className="text-right">
                            <p><span className="font-medium">Report No:</span> {report.reportNumber}</p>
                            <p><span className="font-medium">MRN:</span> {patient.mrn}</p>
                            <p><span className="font-medium">Date:</span> {format(new Date(report.reportDate), 'dd MMM yyyy')}</p>
                        </div>
                    </div>

                    {/* Test Results Table */}
                    <div>
                        <h3 className="font-semibold mb-3">Test Results</h3>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Test Name</TableHead>
                                    <TableHead>Result</TableHead>
                                    <TableHead>Units</TableHead>
                                    <TableHead>Reference Range</TableHead>
                                    <TableHead>Flag</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {report.items.map((item: any) => (
                                    <TableRow key={item.id} className={item.isCritical ? 'bg-red-50' : ''}>
                                        <TableCell className="font-medium">{item.testName}</TableCell>
                                        <TableCell className={item.isCritical ? 'font-bold text-red-600' : ''}>
                                            {item.value}
                                            {item.isCritical && <AlertTriangle className="inline h-4 w-4 ml-1" />}
                                        </TableCell>
                                        <TableCell>{item.unit || '-'}</TableCell>
                                        <TableCell>{item.normalRange || '-'}</TableCell>
                                        <TableCell>
                                            {item.flag && item.flag !== 'normal' && (
                                                <Badge variant="destructive" className="text-xs">
                                                    {item.flag}
                                                </Badge>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Critical Values Warning */}
                    {report.hasCriticalValues && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                            <div>
                                <p className="font-semibold text-red-900">Critical Values Detected</p>
                                <p className="text-sm text-red-700">
                                    This report contains critical values that require immediate attention.
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="text-sm text-muted-foreground border-t pt-4">
                        <p>End of Report</p>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        <X className="h-4 w-4 mr-2" />
                        Cancel
                    </Button>
                    <Button
                        onClick={handleVerifySign}
                        disabled={verifying || report.status !== 'draft'}
                        className="gap-2"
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
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
