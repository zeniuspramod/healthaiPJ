"use client"

import React from 'react'
import { Badge, WhatsAppButton } from '@healthai/ui'
import { MessageSquare, Phone, ExternalLink } from 'lucide-react'

export interface WhatsAppTemplatePreviewProps {
    header?: string
    body: string
    footer?: string
    variables?: Record<string, string>
    buttons?: WhatsAppButton[]
    className?: string
}

export function WhatsAppTemplatePreview({
    header,
    body,
    footer,
    variables = {},
    buttons = [],
    className = ''
}: WhatsAppTemplatePreviewProps) {
    // Substitute variables in text
    const substituteVariables = (text: string): string => {
        if (!text) return ''
        let result = text
        Object.entries(variables).forEach(([key, value]) => {
            const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g')
            result = result.replace(regex, value)
        })
        return result
    }

    // Render rich text formatting
    const renderRichText = (text: string): React.ReactNode => {
        if (!text) return <></>

        // Process text to handle formatting
        let processedText = text

        // Split by newlines to preserve them
        const lines = processedText.split('\n')

        return (
            <>
                {lines.map((line, lineIndex) => {
                    // Process formatting in each line
                    const parts: React.ReactNode[] = []
                    let currentIndex = 0

                    // Find all formatting patterns
                    const patterns = [
                        { regex: /\*([^*]+)\*/g, tag: 'strong' },
                        { regex: /_([^_]+)_/g, tag: 'em' },
                        { regex: /~([^~]+)~/g, tag: 'del' },
                        { regex: /```([^`]+)```/g, tag: 'code' }
                    ]

                    // Simple approach: replace formatting markers with HTML
                    let processedLine = line
                    processedLine = processedLine.replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
                    processedLine = processedLine.replace(/_([^_]+)_/g, '<em>$1</em>')
                    processedLine = processedLine.replace(/~([^~]+)~/g, '<del>$1</del>')
                    processedLine = processedLine.replace(/```([^`]+)```/g, '<code class="bg-gray-200 px-1 rounded">$1</code>')

                    return (
                        <React.Fragment key={lineIndex}>
                            <span dangerouslySetInnerHTML={{ __html: processedLine }} />
                            {lineIndex < lines.length - 1 && <br />}
                        </React.Fragment>
                    )
                })}
            </>
        )
    }

    const processedHeader = header ? substituteVariables(header) : undefined
    const processedBody = substituteVariables(body)
    const processedFooter = footer ? substituteVariables(footer) : undefined

    const getButtonIcon = (type: string) => {
        switch (type) {
            case 'phone_number':
                return <Phone className="h-3 w-3" />
            case 'url':
                return <ExternalLink className="h-3 w-3" />
            default:
                return null
        }
    }

    return (
        <div className={`max-w-sm ${className}`}>
            {/* WhatsApp-style message bubble */}
            <div className="bg-[#DCF8C6] rounded-lg p-3 shadow-sm relative">
                {/* Header */}
                {processedHeader && (
                    <div className="font-semibold text-sm text-gray-900 mb-2 pb-2 border-b border-gray-300">
                        {renderRichText(processedHeader)}
                    </div>
                )}

                {/* Body */}
                <div className="text-sm text-gray-900 leading-relaxed">
                    {renderRichText(processedBody)}
                </div>

                {/* Footer */}
                {processedFooter && (
                    <div className="text-xs text-gray-600 mt-2 pt-2 border-t border-gray-300">
                        {renderRichText(processedFooter)}
                    </div>
                )}

                {/* WhatsApp timestamp */}
                <div className="flex items-center justify-end gap-1 mt-1">
                    <span className="text-xs text-gray-500">
                        {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <MessageSquare className="h-3 w-3 text-gray-500" />
                </div>
            </div>

            {/* Buttons */}
            {buttons && buttons.length > 0 && (
                <div className="flex flex-col gap-1 mt-2">
                    {buttons.map((button) => (
                        <button
                            key={button.id}
                            className={`
                                px-4 py-2 rounded text-sm font-medium text-center transition-colors
                                ${button.type === 'quick_reply' && 'bg-white border border-gray-300 hover:bg-gray-50'}
                                ${button.type === 'phone_number' && 'bg-green-50 border border-green-300 text-green-700 hover:bg-green-100'}
                                ${button.type === 'url' && 'bg-blue-50 border border-blue-300 text-blue-700 hover:bg-blue-100'}
                            `}
                            disabled
                        >
                            <span className="flex items-center justify-center gap-1">
                                {getButtonIcon(button.type)}
                                {button.text}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            {/* Sample data indicator */}
            {Object.keys(variables).length > 0 && (
                <div className="mt-2 text-xs text-gray-500">
                    <span className="font-medium">Sample data:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                        {Object.entries(variables).map(([key, value]) => (
                            <Badge key={key} variant="outline" className="text-xs">
                                {key}: {value}
                            </Badge>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
