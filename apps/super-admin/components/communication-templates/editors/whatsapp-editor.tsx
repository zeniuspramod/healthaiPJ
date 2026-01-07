"use client"

import { useState } from "react"
import {
    Label,
    Input,
    Textarea,
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
    Button,
    RadioGroup,
    RadioGroupItem
} from "@healthai/ui"
import { Upload, X, Image as ImageIcon, FileText, Video } from "lucide-react"

interface WhatsAppEditorProps {
    content: string
    metadata: any
    onChange: (field: string, value: any) => void
}

export function WhatsAppEditor({ content, metadata, onChange }: WhatsAppEditorProps) {
    const [isUploading, setIsUploading] = useState(false)

    // Helper to update metadata fields
    const updateMetadata = (key: string, value: any) => {
        const newMetadata = { ...metadata, [key]: value }
        onChange('metadata', newMetadata)
    }

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        setIsUploading(true)
        try {
            const formData = new FormData()
            formData.append('file', file)

            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            })

            if (!res.ok) throw new Error('Upload failed')

            const data = await res.json()
            updateMetadata('headerUrl', data.url)
            updateMetadata('headerFileName', file.name)
        } catch (error) {
            console.error('Upload error:', error)
            // Ideally show toast here, but we don't have access to toast hook easily without prop or parent
        } finally {
            setIsUploading(false)
        }
    }

    const headerType = metadata?.headerType || 'NONE'

    return (
        <div className="space-y-6 border rounded-lg p-6 bg-white">
            {/* Header Section */}
            <div className="space-y-4">
                <Label className="text-base font-semibold">Header (Optional)</Label>
                <RadioGroup
                    value={headerType}
                    onValueChange={(val) => updateMetadata('headerType', val)}
                    className="flex gap-4"
                >
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="NONE" id="h-none" />
                        <Label htmlFor="h-none">None</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="TEXT" id="h-text" />
                        <Label htmlFor="h-text">Text</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="IMAGE" id="h-image" />
                        <Label htmlFor="h-image">Image</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="DOCUMENT" id="h-doc" />
                        <Label htmlFor="h-doc">Document</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="VIDEO" id="h-video" />
                        <Label htmlFor="h-video">Video</Label>
                    </div>
                </RadioGroup>

                {headerType === 'TEXT' && (
                    <div className="space-y-2">
                        <Label>Header Text</Label>
                        <Input
                            placeholder="e.g. Weekly Update"
                            value={metadata?.headerText || ''}
                            onChange={(e) => updateMetadata('headerText', e.target.value)}
                            maxLength={60}
                        />
                        <p className="text-xs text-muted-foreground text-right">{metadata?.headerText?.length || 0}/60</p>
                    </div>
                )}

                {(headerType === 'IMAGE' || headerType === 'DOCUMENT' || headerType === 'VIDEO') && (
                    <div className="space-y-2">
                        <Label>Upload Media</Label>
                        <div className="flex items-center gap-4">
                            {metadata?.headerUrl ? (
                                <div className="relative group border rounded-md p-2 flex items-center gap-2 bg-muted/20">
                                    {headerType === 'IMAGE' && <ImageIcon className="h-4 w-4 text-blue-500" />}
                                    {headerType === 'DOCUMENT' && <FileText className="h-4 w-4 text-orange-500" />}
                                    {headerType === 'VIDEO' && <Video className="h-4 w-4 text-purple-500" />}

                                    <span className="text-sm truncate max-w-[200px]">
                                        {metadata.headerFileName || 'Uploaded File'}
                                    </span>

                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6 ml-2 text-muted-foreground hover:text-red-500"
                                        onClick={() => {
                                            updateMetadata('headerUrl', null)
                                            updateMetadata('headerFileName', null)
                                        }}
                                    >
                                        <X className="h-3 w-3" />
                                    </Button>
                                </div>
                            ) : (
                                <div className="relative">
                                    <Input
                                        type="file"
                                        className="hidden"
                                        id="media-upload"
                                        accept={headerType === 'IMAGE' ? "image/*" : headerType === 'VIDEO' ? "video/*" : ".pdf"}
                                        onChange={handleFileUpload}
                                        disabled={isUploading}
                                    />
                                    <Button asChild variant="outline" disabled={isUploading}>
                                        <label htmlFor="media-upload" className="cursor-pointer">
                                            <Upload className="mr-2 h-4 w-4" />
                                            {isUploading ? 'Uploading...' : 'Click to Upload'}
                                        </label>
                                    </Button>
                                </div>
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Supported formats: {headerType === 'IMAGE' ? 'JPG, PNG' : headerType === 'VIDEO' ? 'MP4' : 'PDF'}. Max 5MB.
                        </p>
                    </div>
                )}
            </div>

            <div className="border-t my-4" />

            {/* Body Section */}
            <div className="space-y-2">
                <Label className="text-base font-semibold">Body Message</Label>
                <Textarea
                    className="min-h-[150px] font-mono text-sm leading-relaxed"
                    placeholder="Enter message body..."
                    value={content}
                    onChange={(e) => onChange('content', e.target.value)}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Variables: <code className="bg-gray-100 px-1">{`{{1}}`}</code>, <code className="bg-gray-100 px-1">{`{{2}}`}</code></span>
                    <span>{(content || '').length} chars</span>
                </div>
            </div>

            <div className="border-t my-4" />

            {/* Footer Section */}
            <div className="space-y-2">
                <Label className="text-base font-semibold">Footer (Optional)</Label>
                <Input
                    placeholder="e.g. Reply STOP to unsubscribe"
                    value={metadata?.footerText || ''}
                    onChange={(e) => updateMetadata('footerText', e.target.value)}
                    maxLength={60}
                />
                <p className="text-xs text-muted-foreground text-right">{metadata?.footerText?.length || 0}/60</p>
            </div>
        </div>
    )
}
