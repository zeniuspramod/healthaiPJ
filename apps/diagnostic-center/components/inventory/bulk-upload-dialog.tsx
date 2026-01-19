'use client'

import { useState, useCallback } from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@healthai/ui'
import { Button } from '@healthai/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@healthai/ui'
import { Alert, AlertDescription } from '@healthai/ui'
import { Badge } from '@healthai/ui'
import { Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'

interface BulkUploadDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onUploadComplete: () => void
}

interface ParsedItem {
    row: number
    data: any
    errors: string[]
}

export function BulkUploadDialog({ open, onOpenChange, onUploadComplete }: BulkUploadDialogProps) {
    const [file, setFile] = useState<File | null>(null)
    const [loading, setLoading] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [parsedData, setParsedData] = useState<ParsedItem[]>([])
    const [dragActive, setDragActive] = useState(false)

    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true)
        } else if (e.type === "dragleave") {
            setDragActive(false)
        }
    }, [])

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setDragActive(false)

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelect(e.dataTransfer.files[0])
        }
    }, [])

    const handleFileSelect = (selectedFile: File) => {
        const validTypes = ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']

        if (!validTypes.includes(selectedFile.type) && !selectedFile.name.endsWith('.csv')) {
            toast.error('Please upload a CSV or Excel file')
            return
        }

        setFile(selectedFile)
        parseFile(selectedFile)
    }

    const parseFile = async (file: File) => {
        setLoading(true)
        try {
            const text = await file.text()
            const lines = text.split('\n').filter(line => line.trim())

            if (lines.length < 2) {
                toast.error('File must contain header and at least one data row')
                return
            }

            const headers = lines[0].split(',').map(h => h.trim())
            const requiredHeaders = ['SKU', 'Name', 'Category', 'Unit', 'MinStock', 'UnitPrice', 'GSTRate']
            const missingHeaders = requiredHeaders.filter(h => !headers.includes(h))

            if (missingHeaders.length > 0) {
                toast.error(`Missing required columns: ${missingHeaders.join(', ')}`)
                return
            }

            const parsed: ParsedItem[] = []

            for (let i = 1; i < Math.min(lines.length, 11); i++) { // Preview first 10 rows
                const values = lines[i].split(',').map(v => v.trim())
                const errors: string[] = []
                const item: any = {}

                headers.forEach((header, index) => {
                    item[header] = values[index] || ''
                })

                // Validation
                if (!item.SKU) errors.push('SKU is required')
                if (!item.Name) errors.push('Name is required')
                if (!['reagent', 'consumable', 'equipment_part', 'general_supply'].includes(item.Category)) {
                    errors.push('Invalid category')
                }
                if (![0, 5, 12, 18, 28].includes(parseInt(item.GSTRate))) {
                    errors.push('Invalid GST rate')
                }
                if (parseFloat(item.MinStock) < 0) {
                    errors.push('Min stock cannot be negative')
                }

                parsed.push({ row: i, data: item, errors })
            }

            setParsedData(parsed)
        } catch (error) {
            toast.error('Failed to parse file')
        } finally {
            setLoading(false)
        }
    }

    const handleUpload = async () => {
        if (!file) return

        setUploading(true)
        try {
            const formData = new FormData()
            formData.append('file', file)

            const response = await fetch('/api/inventory/bulk-upload', {
                method: 'POST',
                body: formData
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Upload failed')
            }

            const result = await response.json()
            toast.success(`Successfully imported ${result.imported} items`)
            onUploadComplete()
            onOpenChange(false)
            resetState()
        } catch (error: any) {
            toast.error(error.message || 'Failed to upload file')
        } finally {
            setUploading(false)
        }
    }

    const downloadTemplate = () => {
        const template = `SKU,Name,Category,Subcategory,Unit,CurrentStock,MinStock,MaxStock,UnitPrice,GSTRate,HSNCode,VendorCode,BatchTracking,ExpiryTracking
REG-001,Glucose Reagent,reagent,Chemistry,ml,500,100,1000,250,18,38220000,VEN-001,TRUE,TRUE
CONS-001,Latex Gloves,consumable,PPE,boxes,50,20,100,150,12,,VEN-002,FALSE,FALSE
PART-001,Analyzer Filter,equipment_part,Maintenance,pieces,10,5,20,500,18,,,FALSE,FALSE`

        const blob = new Blob([template], { type: 'text/csv' })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'inventory_template.csv'
        a.click()
        window.URL.revokeObjectURL(url)
    }

    const resetState = () => {
        setFile(null)
        setParsedData([])
    }

    const validItems = parsedData.filter(item => item.errors.length === 0).length
    const invalidItems = parsedData.filter(item => item.errors.length > 0).length

    return (
        <Dialog open={open} onOpenChange={(open) => {
            onOpenChange(open)
            if (!open) resetState()
        }}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Bulk Upload Inventory</DialogTitle>
                    <DialogDescription>
                        Upload a CSV or Excel file to import multiple inventory items
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Template Download */}
                    <Alert>
                        <Download className="h-4 w-4" />
                        <AlertDescription className="flex items-center justify-between">
                            <span>Download the template to see the required format</span>
                            <Button variant="outline" size="sm" onClick={downloadTemplate}>
                                <Download className="h-4 w-4 mr-2" />
                                Download Template
                            </Button>
                        </AlertDescription>
                    </Alert>

                    {/* File Upload */}
                    {!file ? (
                        <div
                            className={`border-2 border-dashed rounded-lg p-8 text-center ${dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
                                }`}
                            onDragEnter={handleDrag}
                            onDragLeave={handleDrag}
                            onDragOver={handleDrag}
                            onDrop={handleDrop}
                        >
                            <FileSpreadsheet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                            <p className="text-sm font-medium mb-2">
                                Drag and drop your file here, or click to browse
                            </p>
                            <p className="text-xs text-muted-foreground mb-4">
                                Supports CSV and Excel files
                            </p>
                            <Button
                                variant="outline"
                                onClick={() => document.getElementById('file-upload')?.click()}
                            >
                                <Upload className="h-4 w-4 mr-2" />
                                Choose File
                            </Button>
                            <input
                                id="file-upload"
                                type="file"
                                accept=".csv,.xlsx,.xls"
                                className="hidden"
                                onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                            />
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* File Info */}
                            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                                <div className="flex items-center gap-2">
                                    <FileSpreadsheet className="h-5 w-5 text-primary" />
                                    <div>
                                        <p className="text-sm font-medium">{file.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {(file.size / 1024).toFixed(2)} KB
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={resetState}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>

                            {/* Summary */}
                            {parsedData.length > 0 && (
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="p-3 bg-muted rounded-lg">
                                        <p className="text-xs text-muted-foreground">Total Rows</p>
                                        <p className="text-2xl font-bold">{parsedData.length}</p>
                                    </div>
                                    <div className="p-3 bg-green-50 rounded-lg">
                                        <p className="text-xs text-green-700">Valid</p>
                                        <p className="text-2xl font-bold text-green-700">{validItems}</p>
                                    </div>
                                    <div className="p-3 bg-red-50 rounded-lg">
                                        <p className="text-xs text-red-700">Errors</p>
                                        <p className="text-2xl font-bold text-red-700">{invalidItems}</p>
                                    </div>
                                </div>
                            )}

                            {/* Preview */}
                            {loading ? (
                                <div className="flex items-center justify-center p-8">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                </div>
                            ) : parsedData.length > 0 ? (
                                <div className="border rounded-lg overflow-hidden">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="w-12">Row</TableHead>
                                                <TableHead>SKU</TableHead>
                                                <TableHead>Name</TableHead>
                                                <TableHead>Category</TableHead>
                                                <TableHead>Status</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {parsedData.map((item) => (
                                                <TableRow key={item.row} className={item.errors.length > 0 ? 'bg-red-50' : ''}>
                                                    <TableCell>{item.row}</TableCell>
                                                    <TableCell className="font-mono text-sm">{item.data.SKU}</TableCell>
                                                    <TableCell>{item.data.Name}</TableCell>
                                                    <TableCell>{item.data.Category}</TableCell>
                                                    <TableCell>
                                                        {item.errors.length === 0 ? (
                                                            <Badge className="bg-green-600">
                                                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                                                Valid
                                                            </Badge>
                                                        ) : (
                                                            <div className="space-y-1">
                                                                <Badge variant="destructive">
                                                                    <AlertCircle className="h-3 w-3 mr-1" />
                                                                    {item.errors.length} Error(s)
                                                                </Badge>
                                                                {item.errors.map((error, idx) => (
                                                                    <p key={idx} className="text-xs text-red-600">{error}</p>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            ) : null}
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    {file && parsedData.length > 0 && (
                        <Button
                            onClick={handleUpload}
                            disabled={uploading || invalidItems > 0}
                        >
                            {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Import {validItems} Items
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
