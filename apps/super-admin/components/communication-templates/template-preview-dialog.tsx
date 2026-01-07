"use client"

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    ScrollArea,
    Badge
} from "@healthai/ui"
import { Phone, Mail, MessageSquare, Mic } from "lucide-react"

interface TemplatePreviewDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    template: {
        name: string
        type: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'VOICE'
        subject?: string
        content: string
        header?: string
        footer?: string
        metadata?: any
        variables?: string[]
    } | null
}

export function TemplatePreviewDialog({ open, onOpenChange, template }: TemplatePreviewDialogProps) {
    if (!template) return null

    const renderPreview = () => {
        const { type, content, subject, header, footer, metadata } = template

        // Mock variable replacement for preview
        const previewContent = variablesToMock(content, template.variables)
        const previewSubject = subject ? variablesToMock(subject, template.variables) : ''

        switch (type) {
            case 'EMAIL':
                return (
                    <div className="border rounded-md overflow-hidden">
                        <div className="bg-muted p-2 text-sm border-b flex flex-col gap-1">
                            <div><span className="font-semibold text-muted-foreground">Subject:</span> {previewSubject || template.name}</div>
                            <div><span className="font-semibold text-muted-foreground">To:</span> John Doe &lt;john@example.com&gt;</div>
                        </div>
                        <div className="p-4 bg-white dark:bg-black min-h-[300px] prose dark:prose-invert max-w-none">
                            {/* In a real app we would use a sanitize library or simply render text */}
                            {/* We are assuming plain text for now if not rich html, but if rich, dangerouslySetInnerHTML */}
                            <div dangerouslySetInnerHTML={{ __html: previewContent }} />
                        </div>
                    </div>
                )

            case 'WHATSAPP':
                return (
                    <div className="max-w-sm mx-auto border-x border-t rounded-t-3xl bg-[#ECE5DD] dark:bg-zinc-900 min-h-[400px] relative">
                        <div className="bg-[#075E54] text-white p-3 rounded-t-3xl flex items-center gap-2">
                            <div className="w-8 h-8 bg-gray-300 rounded-full"></div>
                            <div className="font-semibold">HealthAI Clinic</div>
                        </div>
                        <div className="p-4 space-y-2">
                            <div className="bg-white dark:bg-zinc-800 rounded-lg p-2 shadow-sm rounded-tr-none text-sm max-w-[85%] ml-auto">
                                {header && <div className="font-bold mb-1">{header}</div>}
                                <div className="whitespace-pre-wrap">{previewContent}</div>
                                {footer && <div className="text-xs text-muted-foreground mt-1">{footer}</div>}
                                <div className="text-[10px] text-right text-muted-foreground mt-1">12:30 PM</div>
                            </div>

                            {metadata?.buttons && Array.isArray(metadata.buttons) && metadata.buttons.length > 0 && (
                                <div className="space-y-1">
                                    {metadata.buttons.map((btn: any, idx: number) => (
                                        <div key={idx} className="bg-white dark:bg-zinc-800 rounded-lg p-2 text-center text-[#00A5F4] text-sm font-medium shadow-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-zinc-700">
                                            {btn.type === 'url' && '↗️ '}
                                            {btn.type === 'phone_number' && '📞 '}
                                            {btn.text}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )

            case 'SMS':
                return (
                    <div className="max-w-sm mx-auto border-x border-t rounded-t-3xl bg-zinc-100 dark:bg-zinc-900 min-h-[400px] relative">
                        <div className="bg-zinc-200 dark:bg-zinc-800 p-3 rounded-t-3xl text-center font-semibold text-sm">
                            +1 555-0123
                        </div>
                        <div className="p-4 space-y-2">
                            <div className="bg-blue-500 text-white rounded-2xl py-2 px-3 text-sm max-w-[85%] ml-auto rounded-br-sm">
                                <div className="whitespace-pre-wrap">{previewContent}</div>
                            </div>
                            <div className="text-[10px] text-center text-muted-foreground">Sent • 12:30 PM</div>
                        </div>
                    </div>
                )

            case 'VOICE':
                return (
                    <div className="max-w-sm mx-auto border rounded-xl bg-white dark:bg-zinc-950 p-6 flex flex-col items-center justify-center min-h-[300px] gap-4">
                        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary animate-pulse">
                            <Mic className="h-8 w-8" />
                        </div>
                        <div className="text-center space-y-1">
                            <div className="font-semibold">Voice Agent Script</div>
                            <div className="text-sm text-muted-foreground">Playing preview...</div>
                        </div>
                        <div className="w-full bg-muted p-3 rounded-md text-sm italic text-center">
                            "{previewContent}"
                        </div>
                        <div className="flex gap-2 mt-2">
                            <Badge variant="outline">Voice: {metadata?.voiceId || 'Default'}</Badge>
                            <Badge variant="outline">Speed: {metadata?.speed || '1.0x'}</Badge>
                        </div>
                    </div>
                )

            default:
                return <div>No preview available</div>
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        {template.type === 'EMAIL' && <Mail className="h-5 w-5" />}
                        {template.type === 'WHATSAPP' && <MessageSquare className="h-5 w-5 text-green-600" />}
                        {template.type === 'SMS' && <MessageSquare className="h-5 w-5" />}
                        {template.type === 'VOICE' && <Phone className="h-5 w-5" />}
                        Preview: {template.name}
                    </DialogTitle>
                    <DialogDescription>
                        This is how the template will appear to the recipient. Variables are populated with placeholder data.
                    </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[600px] w-full p-4">
                    {renderPreview()}
                </ScrollArea>

                {template.variables && template.variables.length > 0 && (
                    <div className="border-t pt-4">
                        <div className="text-xs font-semibold mb-2">Variables used:</div>
                        <div className="flex flex-wrap gap-2">
                            {template.variables.map(v => (
                                <Badge key={v} variant="secondary" className="font-mono text-xs">{`{{${v}}}`}</Badge>
                            ))}
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}

function variablesToMock(content: string, variables?: string[]) {
    if (!variables) return content
    let text = content
    variables.forEach(v => {
        // Simple mock data strategy
        let mock = `[${v}]`
        if (v.includes('name')) mock = 'John Doe'
        if (v.includes('date')) mock = 'Jan 25, 2026'
        if (v.includes('time')) mock = '10:00 AM'
        if (v.includes('link') || v.includes('url')) mock = 'https://healthai.com/link'

        text = text.replace(new RegExp(`\\{\\{${v}\\}\\}`, 'g'), mock)
    })
    return text
}
