"use client"

import React, { useState } from 'react'
import { Button } from './button'
import { Input } from './input'
import { Label } from './label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'
import { Checkbox } from './checkbox'
import { Badge } from './badge'
import { WhatsAppButtonEditor } from './whatsapp-button-editor'
import { WhatsAppButton } from './whatsapp-button-editor'
import { RichTextEditor } from './rich-text-editor'
import { Textarea } from './textarea'
import { Plus, X, Eye } from 'lucide-react'

export interface WhatsAppTemplateFormData {
    name: string
    category: string
    language: string
    defaultHeader?: string
    defaultBody: string
    defaultFooter?: string
    variables: string[]
    description?: string
    isRecommended?: boolean
    buttonType?: string
    buttons?: WhatsAppButton[]
    useRichFormatting?: boolean
}

export interface WhatsAppTemplateFormProps {
    template?: WhatsAppTemplateFormData
    onSubmit: (data: WhatsAppTemplateFormData) => Promise<void>
    onCancel: () => void
    isLoading?: boolean
    showRecommended?: boolean // Only for Super Admin
}

const TEMPLATE_CATEGORIES = [
    { value: 'appointment_reminder', label: 'Appointment Reminder' },
    { value: 'result_ready', label: 'Result Ready' },
    { value: 'welcome', label: 'Welcome Message' },
    { value: 'birthday', label: 'Birthday Wishes' },
    { value: 'payment_reminder', label: 'Payment Reminder' },
    { value: 'preparation_instructions', label: 'Test Preparation' },
    { value: 'report_ready', label: 'Report Ready' }
]

const LANGUAGES = [
    { value: 'en', label: 'English' },
    { value: 'hi', label: 'Hindi' },
    { value: 'es', label: 'Spanish' }
]

export function WhatsAppTemplateForm({
    template,
    onSubmit,
    onCancel,
    isLoading = false,
    showRecommended = false
}: WhatsAppTemplateFormProps) {
    const [formData, setFormData] = useState<WhatsAppTemplateFormData>(template ? {
        ...template,
        variables: template.variables || [],
        buttonType: template.buttonType || 'none',
        buttons: template.buttons || [],
        useRichFormatting: template.useRichFormatting !== false
    } : {
        name: '',
        category: 'appointment_reminder',
        language: 'en',
        defaultBody: '',
        variables: [],
        isRecommended: false,
        buttonType: 'none',
        buttons: [],
        useRichFormatting: true
    })

    const [newVariable, setNewVariable] = useState('')
    const [showPreview, setShowPreview] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        // Extract variables from body
        const bodyVariables = extractVariables(formData.defaultBody)
        const updatedData = {
            ...formData,
            variables: Array.from(new Set([...formData.variables, ...bodyVariables]))
        }

        await onSubmit(updatedData)
    }

    const extractVariables = (text: string): string[] => {
        const regex = /\{\{(\w+)\}\}/g
        const matches = text.matchAll(regex)
        return Array.from(matches, m => m[1])
    }

    const addVariable = () => {
        if (newVariable && !formData.variables.includes(newVariable)) {
            setFormData(prev => ({
                ...prev,
                variables: [...prev.variables, newVariable]
            }))
            setNewVariable('')
        }
    }

    const removeVariable = (variable: string) => {
        setFormData(prev => ({
            ...prev,
            variables: prev.variables.filter(v => v !== variable)
        }))
    }

    const insertVariable = (variable: string) => {
        const textarea = document.getElementById('defaultBody') as HTMLTextAreaElement
        if (textarea) {
            const start = textarea.selectionStart
            const end = textarea.selectionEnd
            const text = formData.defaultBody
            const before = text.substring(0, start)
            const after = text.substring(end)
            const newText = `${before}{{${variable}}}${after}`

            setFormData(prev => ({ ...prev, defaultBody: newText }))

            // Set cursor position after inserted variable
            setTimeout(() => {
                textarea.focus()
                textarea.setSelectionRange(start + variable.length + 4, start + variable.length + 4)
            }, 0)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
                <div>
                    <Label htmlFor="name">Template Name *</Label>
                    <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="e.g., Appointment Reminder"
                        required
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <Label htmlFor="category">Category *</Label>
                        <Select
                            value={formData.category}
                            onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {TEMPLATE_CATEGORIES.map(cat => (
                                    <SelectItem key={cat.value} value={cat.value}>
                                        {cat.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div>
                        <Label htmlFor="language">Language *</Label>
                        <Select
                            value={formData.language}
                            onValueChange={(value) => setFormData(prev => ({ ...prev, language: value }))}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {LANGUAGES.map(lang => (
                                    <SelectItem key={lang.value} value={lang.value}>
                                        {lang.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* Template Content */}
            <div className="space-y-4">
                <div>
                    <Label htmlFor="defaultHeader">Header (Optional)</Label>
                    <Input
                        id="defaultHeader"
                        value={formData.defaultHeader || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, defaultHeader: e.target.value }))}
                        placeholder="e.g., Appointment Confirmation"
                    />
                </div>

                <div>
                    <Label htmlFor="defaultBody">Message Body *</Label>
                    <RichTextEditor
                        id="defaultBody"
                        value={formData.defaultBody}
                        onChange={(value) => setFormData(prev => ({ ...prev, defaultBody: value }))}
                        placeholder="Use {{variable}} for dynamic content"
                        rows={6}
                        required
                    />
                </div>

                <div>
                    <Label htmlFor="defaultFooter">Footer (Optional)</Label>
                    <Input
                        id="defaultFooter"
                        value={formData.defaultFooter || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, defaultFooter: e.target.value }))}
                        placeholder="e.g., Reply STOP to unsubscribe"
                    />
                </div>
            </div>

            {/* Button Configuration (Phase 1) */}
            <div className="space-y-3">
                <Label>Interactive Buttons (Optional)</Label>
                <Select
                    value={formData.buttonType || 'none'}
                    onValueChange={(value) => {
                        setFormData(prev => ({
                            ...prev,
                            buttonType: value,
                            buttons: value === 'none' ? [] : prev.buttons || []
                        }))
                    }}
                >
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="none">No Buttons</SelectItem>
                        <SelectItem value="quick_reply">Quick Reply (up to 3)</SelectItem>
                        <SelectItem value="call_to_action">Call to Action (up to 2)</SelectItem>
                    </SelectContent>
                </Select>

                {formData.buttonType && formData.buttonType !== 'none' && (
                    <WhatsAppButtonEditor
                        buttons={formData.buttons || []}
                        buttonType={formData.buttonType as 'quick_reply' | 'call_to_action'}
                        onChange={(buttons) => setFormData(prev => ({ ...prev, buttons }))}
                    />
                )}
            </div>

            {/* Variables */}
            <div className="space-y-3">
                <Label>Variables</Label>
                <div className="flex gap-2">
                    <Input
                        value={newVariable}
                        onChange={(e) => setNewVariable(e.target.value)}
                        placeholder="Add variable name"
                        onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault()
                                addVariable()
                            }
                        }}
                    />
                    <Button type="button" onClick={addVariable} variant="outline">
                        <Plus className="h-4 w-4" />
                    </Button>
                </div>

                {formData.variables.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {formData.variables.map(variable => (
                            <Badge key={variable} variant="secondary" className="flex items-center gap-1">
                                <span
                                    className="cursor-pointer hover:text-primary"
                                    onClick={() => insertVariable(variable)}
                                    title="Click to insert in body"
                                >
                                    {`{{${variable}}}`}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => removeVariable(variable)}
                                    className="ml-1 hover:text-destructive"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                )}
            </div>

            {/* Description */}
            <div>
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                    id="description"
                    value={formData.description || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe when to use this template"
                    rows={3}
                />
            </div>

            {/* Recommended (Super Admin only) */}
            {showRecommended && (
                <div className="flex items-center space-x-2">
                    <Checkbox
                        id="isRecommended"
                        checked={formData.isRecommended}
                        onCheckedChange={(checked) =>
                            setFormData(prev => ({ ...prev, isRecommended: !!checked }))
                        }
                    />
                    <Label htmlFor="isRecommended" className="cursor-pointer">
                        Mark as recommended template
                    </Label>
                </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t">
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowPreview(!showPreview)}
                >
                    <Eye className="h-4 w-4 mr-2" />
                    {showPreview ? 'Hide' : 'Show'} Preview
                </Button>

                <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? 'Saving...' : template ? 'Update' : 'Create'} Template
                    </Button>
                </div>
            </div>

            {/* Preview Section */}
            {showPreview && (
                <div className="p-4 bg-gray-50 rounded-lg border">
                    <h4 className="font-medium mb-3">Preview</h4>
                    <div className="bg-white rounded-lg p-4 shadow-sm max-w-sm">
                        {formData.defaultHeader && (
                            <div className="font-semibold text-sm mb-2">{formData.defaultHeader}</div>
                        )}
                        <div className="text-sm whitespace-pre-wrap">{formData.defaultBody}</div>
                        {formData.defaultFooter && (
                            <div className="text-xs text-gray-500 mt-2">{formData.defaultFooter}</div>
                        )}
                    </div>
                </div>
            )}
        </form>
    )
}
