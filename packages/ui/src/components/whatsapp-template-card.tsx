"use client"

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, Badge, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@healthai/ui'
import { MoreVertical, Edit, Trash2, Eye, Star, MessageSquare } from 'lucide-react'

export interface WhatsAppTemplateCardProps {
    template: {
        id: string
        name: string
        category: string
        language: string
        defaultBody: string
        variables: string[]
        isRecommended?: boolean
        description?: string
    }
    onEdit?: (template: any) => void
    onDelete?: (template: any) => void
    onPreview?: (template: any) => void
    showActions?: boolean
}

const CATEGORY_LABELS: Record<string, string> = {
    appointment_reminder: 'Appointment',
    result_ready: 'Results',
    welcome: 'Welcome',
    birthday: 'Birthday',
    payment_reminder: 'Payment',
    preparation_instructions: 'Preparation',
    report_ready: 'Report'
}

const CATEGORY_COLORS: Record<string, string> = {
    appointment_reminder: 'bg-blue-100 text-blue-800',
    result_ready: 'bg-green-100 text-green-800',
    welcome: 'bg-purple-100 text-purple-800',
    birthday: 'bg-pink-100 text-pink-800',
    payment_reminder: 'bg-orange-100 text-orange-800',
    preparation_instructions: 'bg-cyan-100 text-cyan-800',
    report_ready: 'bg-emerald-100 text-emerald-800'
}

export function WhatsAppTemplateCard({
    template,
    onEdit,
    onDelete,
    onPreview,
    showActions = true
}: WhatsAppTemplateCardProps) {
    const categoryLabel = CATEGORY_LABELS[template.category] || template.category
    const categoryColor = CATEGORY_COLORS[template.category] || 'bg-gray-100 text-gray-800'

    // Truncate body for preview
    const bodyPreview = template.defaultBody.length > 100
        ? template.defaultBody.substring(0, 100) + '...'
        : template.defaultBody

    return (
        <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                            <CardTitle className="text-base">{template.name}</CardTitle>
                            {template.isRecommended && (
                                <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge className={categoryColor}>{categoryLabel}</Badge>
                            <Badge variant="outline" className="text-xs">
                                {template.language.toUpperCase()}
                            </Badge>
                            {(template as any).buttons && (template as any).buttons.length > 0 && (
                                <Badge variant="outline" className="text-xs flex items-center gap-1">
                                    <MessageSquare className="h-3 w-3" />
                                    {(template as any).buttons.length} Button{(template as any).buttons.length > 1 ? 's' : ''}
                                </Badge>
                            )}
                        </div>
                    </div>

                    {showActions && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                    <MoreVertical className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                {onPreview && (
                                    <DropdownMenuItem onClick={() => onPreview(template)}>
                                        <Eye className="h-4 w-4 mr-2" />
                                        Preview
                                    </DropdownMenuItem>
                                )}
                                {onEdit && (
                                    <DropdownMenuItem onClick={() => onEdit(template)}>
                                        <Edit className="h-4 w-4 mr-2" />
                                        Edit
                                    </DropdownMenuItem>
                                )}
                                {onDelete && (
                                    <DropdownMenuItem
                                        onClick={() => onDelete(template)}
                                        className="text-red-600"
                                    >
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Delete
                                    </DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>
            </CardHeader>

            <CardContent className="pt-0">
                {/* Body Preview */}
                <p className="text-sm text-gray-600 mb-3 line-clamp-2">{bodyPreview}</p>

                {/* Variables */}
                {template.variables.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-2">
                        {template.variables.slice(0, 3).map(variable => (
                            <Badge key={variable} variant="secondary" className="text-xs">
                                {`{{${variable}}}`}
                            </Badge>
                        ))}
                        {template.variables.length > 3 && (
                            <Badge variant="secondary" className="text-xs">
                                +{template.variables.length - 3} more
                            </Badge>
                        )}
                    </div>
                )}

                {/* Description */}
                {template.description && (
                    <p className="text-xs text-gray-500 mt-2 line-clamp-1">
                        {template.description}
                    </p>
                )}
            </CardContent>
        </Card>
    )
}
