"use client"

import { useState, useCallback } from "react"
import { Upload, X, FileText, Image as ImageIcon, Loader2 } from "lucide-react"
import { Button } from "@healthai/ui"
import { toast } from "sonner"

interface FileUploadProps {
    onFilesSelected: (files: UploadedFile[]) => void
    maxFiles?: number
    maxSize?: number // in MB
    acceptedTypes?: string[]
}

export interface UploadedFile {
    id: string
    fileName: string
    fileType: string
    fileSize: number
    fileData: string // base64
    preview?: string
}

export function FileUploadZone({
    onFilesSelected,
    maxFiles = 5,
    maxSize = 10,
    acceptedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']
}: FileUploadProps) {
    const [isDragging, setIsDragging] = useState(false)
    const [files, setFiles] = useState<UploadedFile[]>([])
    const [isProcessing, setIsProcessing] = useState(false)

    const validateFile = (file: File): string | null => {
        // Check file type
        if (!acceptedTypes.includes(file.type.toLowerCase())) {
            return `Invalid file type. Only ${acceptedTypes.map(t => t.split('/')[1].toUpperCase()).join(', ')} files are allowed`
        }

        // Check file size
        const fileSizeMB = file.size / 1024 / 1024
        if (fileSizeMB > maxSize) {
            return `File size exceeds ${maxSize}MB limit (current: ${fileSizeMB.toFixed(2)}MB)`
        }

        // Check max files
        if (files.length >= maxFiles) {
            return `Maximum ${maxFiles} files allowed`
        }

        return null
    }

    const convertToBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.readAsDataURL(file)
            reader.onload = () => resolve(reader.result as string)
            reader.onerror = error => reject(error)
        })
    }

    const processFiles = async (fileList: FileList) => {
        setIsProcessing(true)
        const newFiles: UploadedFile[] = []

        for (let i = 0; i < fileList.length; i++) {
            const file = fileList[i]

            // Validate file
            const error = validateFile(file)
            if (error) {
                toast.error(error)
                continue
            }

            try {
                // Convert to base64
                const base64 = await convertToBase64(file)

                const uploadedFile: UploadedFile = {
                    id: `${Date.now()}-${i}`,
                    fileName: file.name,
                    fileType: file.type,
                    fileSize: file.size,
                    fileData: base64,
                    preview: file.type.startsWith('image/') ? base64 : undefined
                }

                newFiles.push(uploadedFile)
            } catch (error) {
                console.error('Error processing file:', error)
                toast.error(`Failed to process ${file.name}`)
            }
        }

        if (newFiles.length > 0) {
            const updatedFiles = [...files, ...newFiles]
            setFiles(updatedFiles)
            onFilesSelected(updatedFiles)
            toast.success(`${newFiles.length} file(s) added successfully`)
        }

        setIsProcessing(false)
    }

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(true)
    }, [])

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
    }, [])

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)

        const droppedFiles = e.dataTransfer.files
        if (droppedFiles.length > 0) {
            processFiles(droppedFiles)
        }
    }, [files])

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = e.target.files
        if (selectedFiles && selectedFiles.length > 0) {
            processFiles(selectedFiles)
        }
        // Reset input
        e.target.value = ''
    }

    const removeFile = (fileId: string) => {
        const updatedFiles = files.filter(f => f.id !== fileId)
        setFiles(updatedFiles)
        onFilesSelected(updatedFiles)
        toast.success("File removed")
    }

    const formatFileSize = (bytes: number): string => {
        if (bytes < 1024) return bytes + ' B'
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB'
        return (bytes / 1024 / 1024).toFixed(2) + ' MB'
    }

    return (
        <div className="space-y-4">
            {/* Drop Zone */}
            <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`
                    border-2 border-dashed rounded-lg p-8 text-center transition-colors
                    ${isDragging ? 'border-[#FF6B35] bg-orange-50 dark:bg-orange-950/20' : 'border-gray-300 dark:border-gray-700'}
                    ${isProcessing ? 'opacity-50 pointer-events-none' : 'cursor-pointer hover:border-[#FF6B35]'}
                `}
            >
                <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    multiple
                    accept={acceptedTypes.join(',')}
                    onChange={handleFileInput}
                    disabled={isProcessing || files.length >= maxFiles}
                />

                <label htmlFor="file-upload" className="cursor-pointer">
                    <div className="flex flex-col items-center gap-2">
                        {isProcessing ? (
                            <Loader2 className="h-12 w-12 text-[#FF6B35] animate-spin" />
                        ) : (
                            <Upload className="h-12 w-12 text-gray-400" />
                        )}
                        <div className="text-sm">
                            <span className="font-semibold text-[#FF6B35]">Click to upload</span>
                            <span className="text-muted-foreground"> or drag and drop</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            JPEG, JPG, PNG, PDF (max {maxSize}MB each, up to {maxFiles} files)
                        </p>
                    </div>
                </label>
            </div>

            {/* File List */}
            {files.length > 0 && (
                <div className="space-y-2">
                    <div className="text-sm font-medium">
                        Uploaded Files ({files.length}/{maxFiles})
                    </div>
                    <div className="space-y-2">
                        {files.map((file) => (
                            <div
                                key={file.id}
                                className="flex items-center gap-3 p-3 border rounded-lg bg-muted/50"
                            >
                                {/* Preview/Icon */}
                                <div className="flex-shrink-0">
                                    {file.preview ? (
                                        <img
                                            src={file.preview}
                                            alt={file.fileName}
                                            className="h-12 w-12 object-cover rounded"
                                        />
                                    ) : (
                                        <div className="h-12 w-12 flex items-center justify-center bg-red-100 dark:bg-red-900/20 rounded">
                                            <FileText className="h-6 w-6 text-red-600" />
                                        </div>
                                    )}
                                </div>

                                {/* File Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="text-sm font-medium truncate">
                                        {file.fileName}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        {formatFileSize(file.fileSize)} • {file.fileType.split('/')[1].toUpperCase()}
                                    </div>
                                </div>

                                {/* Remove Button */}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeFile(file.id)}
                                    className="flex-shrink-0"
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
