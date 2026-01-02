"use client"

import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './dialog'
import { Button } from './button'
import { Upload, Download, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'

interface LeadImportDialogProps {
    trigger?: React.ReactNode
    apiEndpoint: string
    templateEndpoint: string
    onImportComplete?: (result: any) => void
}

export function LeadImportDialog({
    trigger,
    apiEndpoint,
    templateEndpoint,
    onImportComplete
}: LeadImportDialogProps) {
    const [open, setOpen] = useState(false)
    const [file, setFile] = useState<File | null>(null)
    const [uploading, setUploading] = useState(false)
    const [result, setResult] = useState<any>(null)

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0]
        if (selectedFile) {
            if (!selectedFile.name.endsWith('.csv')) {
                toast.error('Please select a CSV file')
                return
            }
            setFile(selectedFile)
            setResult(null)
        }
    }

    const handleUpload = async () => {
        if (!file) {
            toast.error('Please select a file')
            return
        }

        setUploading(true)
        try {
            const formData = new FormData()
            formData.append('file', file)

            const response = await fetch(apiEndpoint, {
                method: 'POST',
                body: formData
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Upload failed')
            }

            const data = await response.json()
            setResult(data)

            toast.success(`Import complete! ${data.successCount} leads imported`)

            onImportComplete?.(data)
        } catch (error: any) {
            toast.error(error.message || 'Failed to import leads')
        } finally {
            setUploading(false)
        }
    }

    const handleDownloadTemplate = async () => {
        try {
            const response = await fetch(templateEndpoint)
            if (!response.ok) throw new Error('Failed to download template')

            const blob = await response.blob()
            const url = window.URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = 'leads_template.csv'
            document.body.appendChild(a)
            a.click()
            window.URL.revokeObjectURL(url)
            document.body.removeChild(a)

            toast.success('Template downloaded')
        } catch (error) {
            toast.error('Failed to download template')
        }
    }

    const handleClose = () => {
        setOpen(false)
        setFile(null)
        setResult(null)
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button>
                        <Upload className="h-4 w-4 mr-2" />
                        Import Leads
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Import Leads from CSV</DialogTitle>
                    <DialogDescription>
                        Upload a CSV file to bulk import leads. Download the template to see the required format.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Download Template */}
                    <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
                        <div>
                            <p className="font-medium">CSV Template</p>
                            <p className="text-sm text-muted-foreground">Download the template to see required columns</p>
                        </div>
                        <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
                            <Download className="h-4 w-4 mr-2" />
                            Download
                        </Button>
                    </div>

                    {/* File Upload */}
                    <div className="space-y-2">
                        <label className="block">
                            <span className="sr-only">Choose CSV file</span>
                            <div className="flex items-center gap-2">
                                <input
                                    type="file"
                                    accept=".csv"
                                    onChange={handleFileChange}
                                    className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                                />
                            </div>
                        </label>
                        {file && (
                            <p className="text-sm text-muted-foreground">
                                Selected: {file.name} ({(file.size / 1024).toFixed(2)} KB)
                            </p>
                        )}
                    </div>

                    {/* Upload Button */}
                    <Button
                        onClick={handleUpload}
                        disabled={!file || uploading}
                        className="w-full"
                    >
                        <Upload className="h-4 w-4 mr-2" />
                        {uploading ? 'Uploading...' : 'Upload & Import'}
                    </Button>

                    {/* Results */}
                    {result && (
                        <div className="space-y-3 p-4 border rounded-lg bg-muted/50">
                            <h4 className="font-semibold">Import Results</h4>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                                    <div>
                                        <p className="text-sm font-medium">{result.successCount} Imported</p>
                                        <p className="text-xs text-muted-foreground">Successfully added</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <AlertCircle className="h-4 w-4 text-yellow-600" />
                                    <div>
                                        <p className="text-sm font-medium">{result.duplicateCount} Duplicates</p>
                                        <p className="text-xs text-muted-foreground">Already exist</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <XCircle className="h-4 w-4 text-red-600" />
                                    <div>
                                        <p className="text-sm font-medium">{result.errorCount} Errors</p>
                                        <p className="text-xs text-muted-foreground">Invalid data</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Upload className="h-4 w-4 text-blue-600" />
                                    <div>
                                        <p className="text-sm font-medium">{result.totalRows} Total</p>
                                        <p className="text-xs text-muted-foreground">Rows processed</p>
                                    </div>
                                </div>
                            </div>

                            {result.errors && result.errors.length > 0 && (
                                <div className="mt-3">
                                    <p className="text-sm font-medium mb-2">Errors:</p>
                                    <div className="max-h-32 overflow-y-auto space-y-1">
                                        {result.errors.slice(0, 5).map((error: any, idx: number) => (
                                            <p key={idx} className="text-xs text-red-600">
                                                Row {error.row}: {error.message}
                                            </p>
                                        ))}
                                        {result.errors.length > 5 && (
                                            <p className="text-xs text-muted-foreground">
                                                ... and {result.errors.length - 5} more errors
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}

                            <Button onClick={handleClose} className="w-full mt-2">
                                Done
                            </Button>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
