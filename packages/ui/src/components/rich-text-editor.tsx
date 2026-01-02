"use client"

import React, { useRef } from 'react'
import { Button, Textarea } from '@healthai/ui'
import { Bold, Italic, Strikethrough, Code } from 'lucide-react'

export interface RichTextEditorProps {
    value: string
    onChange: (value: string) => void
    placeholder?: string
    rows?: number
    id?: string
    required?: boolean
}

export function RichTextEditor({
    value,
    onChange,
    placeholder,
    rows = 6,
    id,
    required
}: RichTextEditorProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    const insertFormatting = (prefix: string, suffix: string) => {
        const textarea = textareaRef.current
        if (!textarea) return

        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const selectedText = value.substring(start, end)
        const beforeText = value.substring(0, start)
        const afterText = value.substring(end)

        const newText = `${beforeText}${prefix}${selectedText || 'text'}${suffix}${afterText}`
        onChange(newText)

        // Set cursor position after formatting
        setTimeout(() => {
            const newCursorPos = start + prefix.length + (selectedText ? selectedText.length : 4) + suffix.length
            textarea.focus()
            textarea.setSelectionRange(newCursorPos, newCursorPos)
        }, 0)
    }

    const formatBold = () => insertFormatting('*', '*')
    const formatItalic = () => insertFormatting('_', '_')
    const formatStrikethrough = () => insertFormatting('~', '~')
    const formatCode = () => insertFormatting('```', '```')

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        // Ctrl+B for bold
        if (e.ctrlKey && e.key === 'b') {
            e.preventDefault()
            formatBold()
        }
        // Ctrl+I for italic
        if (e.ctrlKey && e.key === 'i') {
            e.preventDefault()
            formatItalic()
        }
        // Ctrl+Shift+X for strikethrough
        if (e.ctrlKey && e.shiftKey && e.key === 'X') {
            e.preventDefault()
            formatStrikethrough()
        }
    }

    return (
        <div className="space-y-2">
            {/* Formatting Toolbar */}
            <div className="flex items-center gap-1 p-1 border rounded-lg bg-gray-50">
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={formatBold}
                    className="h-7 px-2"
                    title="Bold (Ctrl+B)"
                >
                    <Bold className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={formatItalic}
                    className="h-7 px-2"
                    title="Italic (Ctrl+I)"
                >
                    <Italic className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={formatStrikethrough}
                    className="h-7 px-2"
                    title="Strikethrough (Ctrl+Shift+X)"
                >
                    <Strikethrough className="h-4 w-4" />
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={formatCode}
                    className="h-7 px-2"
                    title="Monospace"
                >
                    <Code className="h-4 w-4" />
                </Button>
                <div className="ml-auto text-xs text-gray-500 px-2">
                    Use variables: {`{{variable_name}}`}
                </div>
            </div>

            {/* Textarea */}
            <Textarea
                ref={textareaRef}
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                rows={rows}
                required={required}
                className="font-mono text-sm"
            />

            {/* Formatting Guide */}
            <div className="text-xs text-gray-500 space-y-1">
                <p className="font-medium">Formatting Guide:</p>
                <div className="grid grid-cols-2 gap-x-4">
                    <div>• <code>*text*</code> → <strong>bold</strong></div>
                    <div>• <code>_text_</code> → <em>italic</em></div>
                    <div>• <code>~text~</code> → <del>strikethrough</del></div>
                    <div>• <code>```text```</code> → <code>monospace</code></div>
                </div>
            </div>
        </div>
    )
}
