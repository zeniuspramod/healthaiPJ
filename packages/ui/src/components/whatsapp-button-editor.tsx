"use client"

import React, { useState } from 'react'
import { Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Badge } from '@healthai/ui'
import { Plus, X, Phone, ExternalLink, MessageSquare } from 'lucide-react'

export interface WhatsAppButton {
    id: string
    type: 'quick_reply' | 'phone_number' | 'url'
    text: string
    phone_number?: string
    url?: string
}

export interface WhatsAppButtonEditorProps {
    buttons: WhatsAppButton[]
    buttonType: 'quick_reply' | 'call_to_action' | 'none'
    onChange: (buttons: WhatsAppButton[]) => void
}

export function WhatsAppButtonEditor({
    buttons,
    buttonType,
    onChange
}: WhatsAppButtonEditorProps) {
    const [editingButton, setEditingButton] = useState<WhatsAppButton | null>(null)

    const maxButtons = buttonType === 'quick_reply' ? 3 : 2
    const canAddMore = buttons.length < maxButtons

    const addButton = () => {
        if (!canAddMore) return

        const newButton: WhatsAppButton = {
            id: Date.now().toString(),
            type: buttonType === 'quick_reply' ? 'quick_reply' : 'url',
            text: ''
        }

        setEditingButton(newButton)
    }

    const saveButton = () => {
        if (!editingButton || !editingButton.text.trim()) return

        // Validate button text length (max 20 characters)
        if (editingButton.text.length > 20) {
            alert('Button text must be 20 characters or less')
            return
        }

        // Validate required fields
        if (editingButton.type === 'phone_number' && !editingButton.phone_number) {
            alert('Phone number is required')
            return
        }

        if (editingButton.type === 'url' && !editingButton.url) {
            alert('URL is required')
            return
        }

        const existingIndex = buttons.findIndex(b => b.id === editingButton.id)
        if (existingIndex >= 0) {
            // Update existing
            const updated = [...buttons]
            updated[existingIndex] = editingButton
            onChange(updated)
        } else {
            // Add new
            onChange([...buttons, editingButton])
        }

        setEditingButton(null)
    }

    const removeButton = (id: string) => {
        onChange(buttons.filter(b => b.id !== id))
    }

    const editButton = (button: WhatsAppButton) => {
        setEditingButton({ ...button })
    }

    const cancelEdit = () => {
        setEditingButton(null)
    }

    const getButtonIcon = (type: string) => {
        switch (type) {
            case 'phone_number':
                return <Phone className="h-3 w-3" />
            case 'url':
                return <ExternalLink className="h-3 w-3" />
            default:
                return <MessageSquare className="h-3 w-3" />
        }
    }

    return (
        <div className="space-y-3">
            {/* Existing Buttons */}
            {buttons.length > 0 && (
                <div className="space-y-2">
                    {buttons.map((button) => (
                        <div
                            key={button.id}
                            className="flex items-center gap-2 p-2 border rounded-lg bg-gray-50"
                        >
                            <Badge variant="outline" className="flex items-center gap-1">
                                {getButtonIcon(button.type)}
                                {button.type.replace('_', ' ')}
                            </Badge>
                            <span className="flex-1 text-sm font-medium">{button.text}</span>
                            {button.phone_number && (
                                <span className="text-xs text-gray-500">{button.phone_number}</span>
                            )}
                            {button.url && (
                                <span className="text-xs text-gray-500 truncate max-w-[150px]">
                                    {button.url}
                                </span>
                            )}
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => editButton(button)}
                                className="h-7 px-2"
                            >
                                Edit
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeButton(button.id)}
                                className="h-7 px-2 text-red-600 hover:text-red-700"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                </div>
            )}

            {/* Add/Edit Button Form */}
            {editingButton ? (
                <div className="p-3 border rounded-lg bg-blue-50 space-y-3">
                    <div className="flex items-center justify-between">
                        <Label className="text-sm font-medium">
                            {buttons.some(b => b.id === editingButton.id) ? 'Edit' : 'Add'} Button
                        </Label>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={cancelEdit}
                            className="h-6 px-2"
                        >
                            <X className="h-3 w-3" />
                        </Button>
                    </div>

                    {buttonType === 'call_to_action' && (
                        <div>
                            <Label htmlFor="button-type" className="text-xs">Button Type</Label>
                            <Select
                                value={editingButton.type}
                                onValueChange={(value: 'phone_number' | 'url') =>
                                    setEditingButton({ ...editingButton, type: value })
                                }
                            >
                                <SelectTrigger id="button-type" className="h-8">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="phone_number">Phone Number</SelectItem>
                                    <SelectItem value="url">URL</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    <div>
                        <Label htmlFor="button-text" className="text-xs">
                            Button Text (max 20 chars)
                        </Label>
                        <Input
                            id="button-text"
                            value={editingButton.text}
                            onChange={(e) =>
                                setEditingButton({ ...editingButton, text: e.target.value })
                            }
                            placeholder="e.g., Confirm, Call Us, View Results"
                            maxLength={20}
                            className="h-8"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            {editingButton.text.length}/20 characters
                        </p>
                    </div>

                    {editingButton.type === 'phone_number' && (
                        <div>
                            <Label htmlFor="phone-number" className="text-xs">
                                Phone Number
                            </Label>
                            <Input
                                id="phone-number"
                                value={editingButton.phone_number || ''}
                                onChange={(e) =>
                                    setEditingButton({ ...editingButton, phone_number: e.target.value })
                                }
                                placeholder="e.g., +15551234567 or {{clinic_phone}}"
                                className="h-8"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Use variables like {`{{clinic_phone}}`}
                            </p>
                        </div>
                    )}

                    {editingButton.type === 'url' && (
                        <div>
                            <Label htmlFor="url" className="text-xs">URL</Label>
                            <Input
                                id="url"
                                value={editingButton.url || ''}
                                onChange={(e) =>
                                    setEditingButton({ ...editingButton, url: e.target.value })
                                }
                                placeholder="e.g., https://example.com or {{portal_url}}"
                                className="h-8"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Use variables like {`{{portal_url}}`}
                            </p>
                        </div>
                    )}

                    <Button
                        type="button"
                        onClick={saveButton}
                        size="sm"
                        className="w-full h-8"
                    >
                        {buttons.some(b => b.id === editingButton.id) ? 'Update' : 'Add'} Button
                    </Button>
                </div>
            ) : (
                canAddMore && (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={addButton}
                        className="w-full"
                        size="sm"
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Button ({buttons.length}/{maxButtons})
                    </Button>
                )
            )}

            {!canAddMore && !editingButton && (
                <p className="text-xs text-gray-500 text-center">
                    Maximum {maxButtons} buttons reached for {buttonType.replace('_', ' ')} type
                </p>
            )}
        </div>
    )
}
