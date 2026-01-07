"use client"

import { useState } from "react"
import {
    Table,
    TableHeader,
    TableRow,
    TableHead,
    TableBody,
    TableCell,
    Button,
    Badge,
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@healthai/ui"
import { Edit2, Eye, Trash2, Globe, Lock } from "lucide-react"
import { TemplatePreviewDialog } from "./template-preview-dialog"

interface CommunicationTemplate {
    id: string
    name: string
    type: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'VOICE'
    category: string
    language: string
    isSystem: boolean
    isShared: boolean
    content: string
    subject?: string
    header?: string
    footer?: string
    metadata?: any
    variables: string[]
    createdAt: string
}

interface TemplateListProps {
    templates: CommunicationTemplate[]
    onEdit: (template: CommunicationTemplate) => void
    onDelete: (id: string) => void
}

export function TemplateList({ templates, onEdit, onDelete }: TemplateListProps) {
    const [previewTemplate, setPreviewTemplate] = useState<CommunicationTemplate | null>(null)

    if (templates.length === 0) {
        return (
            <div className="text-center py-10 text-muted-foreground border border-dashed rounded-lg">
                No templates found. Create one to get started.
            </div>
        )
    }

    return (
        <>
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Language</TableHead>
                            <TableHead>Visiblity</TableHead>
                            <TableHead>Variables</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {templates.map((template) => (
                            <TableRow key={template.id}>
                                <TableCell className="font-medium">
                                    <div className="flex items-center gap-2">
                                        {template.name}
                                        {template.isSystem && <Badge variant="secondary" className="text-[10px]">System</Badge>}
                                    </div>
                                    <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                                        {template.subject || (template.content.substring(0, 30) + '...')}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Badge variant="outline" className="capitalize">
                                        {template.category.replace('_', ' ')}
                                    </Badge>
                                </TableCell>
                                <TableCell className="uppercase text-xs">{template.language}</TableCell>
                                <TableCell>
                                    <div className="flex gap-1">
                                        {template.isShared ? (
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger><Globe className="h-4 w-4 text-blue-500" /></TooltipTrigger>
                                                    <TooltipContent>Shared with Tenants</TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        ) : (
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger><Lock className="h-4 w-4 text-muted-foreground" /></TooltipTrigger>
                                                    <TooltipContent>Private (Super Admin Only)</TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-wrap gap-1 max-w-[200px]">
                                        {template.variables.slice(0, 3).map(v => (
                                            <code key={v} className="bg-muted px-1 py-0.5 rounded text-[10px]">{v}</code>
                                        ))}
                                        {template.variables.length > 3 && (
                                            <span className="text-[10px] text-muted-foreground">+{template.variables.length - 3} more</span>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-2">
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 w-8 p-0 hover:bg-blue-50"
                                                        onClick={() => setPreviewTemplate(template)}
                                                    >
                                                        <Eye className="h-4 w-4 text-blue-600" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>Preview</TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>

                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 w-8 p-0 hover:bg-orange-50"
                                                        onClick={() => onEdit(template)}
                                                    >
                                                        <Edit2 className="h-4 w-4 text-orange-600" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>Edit</TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>

                                        {!template.isSystem && (
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 w-8 p-0 hover:bg-red-50"
                                                            onClick={() => onDelete(template.id)}
                                                        >
                                                            <Trash2 className="h-4 w-4 text-red-600" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>Delete</TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        )}
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            <TemplatePreviewDialog
                open={!!previewTemplate}
                onOpenChange={(open) => !open && setPreviewTemplate(null)}
                template={previewTemplate}
            />
        </>
    )
}
