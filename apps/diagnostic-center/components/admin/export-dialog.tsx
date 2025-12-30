"use client"

import { useState } from "react"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@healthai/ui"
import { Button, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Loader2, FileText, FileSpreadsheet } from "lucide-react"
import { useToast } from "@healthai/ui"
import { format } from "date-fns"

interface ExportDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    dateRange: {
        from: Date
        to: Date
    }
}

export function ExportDialog({ open, onOpenChange, dateRange }: ExportDialogProps) {
    const [loading, setLoading] = useState(false)
    const [reportType, setReportType] = useState("revenue")
    const [exportFormat, setExportFormat] = useState("pdf")
    const { toast } = useToast()

    const handleExport = async () => {
        setLoading(true)
        try {
            const params = new URLSearchParams({
                type: reportType,
                format: exportFormat,
                startDate: dateRange.from.toISOString(),
                endDate: dateRange.to.toISOString(),
            })

            const res = await fetch(`/api/analytics/export?${params}`)
            if (res.ok) {
                const blob = await res.blob()
                const url = window.URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = `${reportType}_report_${format(new Date(), 'yyyy-MM-dd')}.${exportFormat}`
                document.body.appendChild(a)
                a.click()
                window.URL.revokeObjectURL(url)
                document.body.removeChild(a)

                toast({
                    title: "Success",
                    description: "Report exported successfully",
                })
                onOpenChange(false)
            } else {
                throw new Error("Export failed")
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to export report",
                variant: "destructive",
            })
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Export Report</DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label>Report Type</Label>
                        <Select value={reportType} onValueChange={setReportType}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="revenue">Revenue Report</SelectItem>
                                <SelectItem value="tests">Tests Report</SelectItem>
                                <SelectItem value="patients">Patients Report</SelectItem>
                                <SelectItem value="comprehensive">Comprehensive Report</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Export Format</Label>
                        <div className="grid grid-cols-2 gap-2">
                            <Button
                                variant={exportFormat === "pdf" ? "default" : "outline"}
                                onClick={() => setExportFormat("pdf")}
                                className="justify-start gap-2"
                            >
                                <FileText className="h-4 w-4" />
                                PDF
                            </Button>
                            <Button
                                variant={exportFormat === "xlsx" ? "default" : "outline"}
                                onClick={() => setExportFormat("xlsx")}
                                className="justify-start gap-2"
                            >
                                <FileSpreadsheet className="h-4 w-4" />
                                Excel
                            </Button>
                        </div>
                    </div>

                    <div className="bg-muted p-3 rounded-lg text-sm">
                        <p className="font-medium mb-1">Date Range</p>
                        <p className="text-muted-foreground">
                            {format(dateRange.from, "MMM dd, yyyy")} - {format(dateRange.to, "MMM dd, yyyy")}
                        </p>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleExport} disabled={loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Export
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
