"use client"

import { useState } from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import {
    ChevronLeft,
    ChevronRight,
    Download,
    ZoomIn,
    ZoomOut,
    Maximize2,
    FileText,
    Image as ImageIcon,
    X
} from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"

interface ReportViewerDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    result: any
}

export function ReportViewerDialog({ open, onOpenChange, result }: ReportViewerDialogProps) {
    const [currentIndex, setCurrentIndex] = useState(0)
    const [zoom, setZoom] = useState(100)

    const attachments = result?.attachments || []
    const currentAttachment = attachments[currentIndex]

    const handlePrevious = () => {
        setCurrentIndex((prev) => (prev > 0 ? prev - 1 : attachments.length - 1))
        setZoom(100)
    }

    const handleNext = () => {
        setCurrentIndex((prev) => (prev < attachments.length - 1 ? prev + 1 : 0))
        setZoom(100)
    }

    const handleZoomIn = () => {
        setZoom((prev) => Math.min(prev + 25, 200))
    }

    const handleZoomOut = () => {
        setZoom((prev) => Math.max(prev - 25, 50))
    }

    const handleDownload = () => {
        if (currentAttachment) {
            const link = document.createElement('a')
            link.href = currentAttachment.fileData
            link.download = currentAttachment.fileName
            link.click()
        }
    }

    const handleFullscreen = () => {
        const newWindow = window.open()
        if (newWindow && currentAttachment) {
            newWindow.document.write(`
                <html>
                    <head>
                        <title>${currentAttachment.fileName}</title>
                        <style>
                            body { margin: 0; background: #000; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
                            img { max-width: 100%; max-height: 100vh; }
                            embed { width: 100vw; height: 100vh; }
                        </style>
                    </head>
                    <body>
                        ${currentAttachment.fileType.startsWith('image/')
                    ? `<img src="${currentAttachment.fileData}" />`
                    : `<embed src="${currentAttachment.fileData}" type="${currentAttachment.fileType}" />`
                }
                    </body>
                </html>
            `)
        }
    }

    if (!attachments || attachments.length === 0) {
        return (
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Lab Reports</DialogTitle>
                        <DialogDescription>
                            Results for {result?.testName}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <FileText className="h-16 w-16 text-muted-foreground mb-4" />
                        <p className="text-lg font-medium">No Reports Uploaded</p>
                        <p className="text-sm text-muted-foreground mt-2">
                            No scanned reports or images have been uploaded for this test result.
                        </p>
                    </div>
                </DialogContent>
            </Dialog>
        )
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl max-h-[90vh] p-0">
                {/* Header */}
                <div className="border-b bg-muted/30 px-6 py-4">
                    <div className="flex items-start justify-between">
                        <div>
                            <DialogTitle className="text-xl">Lab Report Viewer</DialogTitle>
                            <DialogDescription className="mt-1">
                                {result?.testName} - Patient: {result?.labOrder?.patient?.firstName} {result?.labOrder?.patient?.lastName}
                            </DialogDescription>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onOpenChange(false)}
                            className="h-8 w-8 p-0"
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>

                    {/* File Info Bar */}
                    <div className="flex items-center gap-4 mt-4 text-sm">
                        <Badge variant="outline" className="gap-1">
                            {currentAttachment?.fileType.startsWith('image/') ? (
                                <ImageIcon className="h-3 w-3" />
                            ) : (
                                <FileText className="h-3 w-3" />
                            )}
                            {currentAttachment?.fileType.split('/')[1].toUpperCase()}
                        </Badge>
                        <span className="text-muted-foreground">
                            {currentAttachment?.fileName}
                        </span>
                        <span className="text-muted-foreground">
                            {(currentAttachment?.fileSize / 1024 / 1024).toFixed(2)} MB
                        </span>
                        <span className="text-muted-foreground">
                            Uploaded: {formatDate(currentAttachment?.uploadedAt)}
                        </span>
                    </div>
                </div>

                {/* Viewer Area */}
                <div className="relative bg-gray-100 dark:bg-gray-900 flex items-center justify-center" style={{ height: '500px' }}>
                    {currentAttachment?.fileType.startsWith('image/') ? (
                        <div className="overflow-auto w-full h-full flex items-center justify-center p-4">
                            <img
                                src={currentAttachment.fileData}
                                alt={currentAttachment.fileName}
                                style={{
                                    transform: `scale(${zoom / 100})`,
                                    transition: 'transform 0.2s',
                                    maxWidth: '100%',
                                    maxHeight: '100%',
                                    objectFit: 'contain'
                                }}
                            />
                        </div>
                    ) : (
                        <div className="w-full h-full p-4">
                            <embed
                                src={currentAttachment?.fileData}
                                type={currentAttachment?.fileType}
                                className="w-full h-full rounded"
                            />
                        </div>
                    )}

                    {/* Navigation Arrows */}
                    {attachments.length > 1 && (
                        <>
                            <Button
                                variant="secondary"
                                size="icon"
                                className="absolute left-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full shadow-lg"
                                onClick={handlePrevious}
                            >
                                <ChevronLeft className="h-6 w-6" />
                            </Button>
                            <Button
                                variant="secondary"
                                size="icon"
                                className="absolute right-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full shadow-lg"
                                onClick={handleNext}
                            >
                                <ChevronRight className="h-6 w-6" />
                            </Button>
                        </>
                    )}

                    {/* Page Indicator */}
                    {attachments.length > 1 && (
                        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/70 text-white px-4 py-2 rounded-full text-sm font-medium">
                            {currentIndex + 1} / {attachments.length}
                        </div>
                    )}
                </div>

                {/* Thumbnail Strip */}
                {attachments.length > 1 && (
                    <div className="border-t bg-muted/30 px-6 py-3">
                        <div className="flex gap-2 overflow-x-auto">
                            {attachments.map((attachment: any, index: number) => (
                                <button
                                    key={attachment.id}
                                    onClick={() => {
                                        setCurrentIndex(index)
                                        setZoom(100)
                                    }}
                                    className={`
                                        flex-shrink-0 w-20 h-20 rounded border-2 overflow-hidden transition-all
                                        ${index === currentIndex
                                            ? 'border-[#FF6B35] ring-2 ring-[#FF6B35]/50'
                                            : 'border-gray-300 hover:border-[#FF6B35]/50'
                                        }
                                    `}
                                >
                                    {attachment.fileType.startsWith('image/') ? (
                                        <img
                                            src={attachment.fileData}
                                            alt={attachment.fileName}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
                                            <FileText className="h-8 w-8 text-red-600" />
                                        </div>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Control Bar */}
                <div className="border-t bg-background px-6 py-4">
                    <div className="flex items-center justify-between">
                        {/* Zoom Controls (only for images) */}
                        <div className="flex items-center gap-2">
                            {currentAttachment?.fileType.startsWith('image/') && (
                                <>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleZoomOut}
                                        disabled={zoom <= 50}
                                    >
                                        <ZoomOut className="h-4 w-4" />
                                    </Button>
                                    <span className="text-sm font-medium min-w-[60px] text-center">
                                        {zoom}%
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleZoomIn}
                                        disabled={zoom >= 200}
                                    >
                                        <ZoomIn className="h-4 w-4" />
                                    </Button>
                                </>
                            )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleFullscreen}
                            >
                                <Maximize2 className="h-4 w-4 mr-2" />
                                Fullscreen
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleDownload}
                            >
                                <Download className="h-4 w-4 mr-2" />
                                Download
                            </Button>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
