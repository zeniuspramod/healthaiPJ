"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Badge } from "@healthai/ui"
import { Plus, Edit, Trash2, Star, Clock, Users } from "lucide-react"
import { toast } from "sonner"
import { TemplateDialog } from "./template-dialog"

export function TemplateManagement() {
    const [templates, setTemplates] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedTemplate, setSelectedTemplate] = useState<any>(null)

    useEffect(() => {
        fetchTemplates()
    }, [])

    const fetchTemplates = async () => {
        setLoading(true)
        try {
            const res = await fetch('/api/schedules/templates')
            if (res.ok) {
                const data = await res.json()
                setTemplates(data)
            }
        } catch (error) {
            console.error('Error fetching templates:', error)
            toast.error('Failed to load templates')
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async (templateId: string) => {
        if (!confirm('Are you sure you want to delete this template?')) return

        try {
            const res = await fetch(`/api/schedules/templates/${templateId}`, {
                method: 'DELETE'
            })

            if (res.ok) {
                toast.success('Template deleted successfully')
                fetchTemplates()
            } else {
                const error = await res.text()
                toast.error(error || 'Failed to delete template')
            }
        } catch (error) {
            console.error('Error deleting template:', error)
            toast.error('Failed to delete template')
        }
    }

    const getDayNames = (daysOfWeek: number[]) => {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        return daysOfWeek.map(d => days[d]).join(', ')
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Slot Templates</CardTitle>
                        <Button onClick={() => {
                            setSelectedTemplate(null)
                            setDialogOpen(true)
                        }}>
                            <Plus className="mr-2 h-4 w-4" />
                            Create Template
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="text-center py-8 text-muted-foreground">Loading...</div>
                    ) : templates.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            No templates found. Create one to get started.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {templates.map((template) => (
                                <div
                                    key={template.id}
                                    className="border rounded-lg p-4"
                                >
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h3 className="font-semibold">{template.name}</h3>
                                                {template.isDefault && (
                                                    <Badge variant="default" className="flex items-center gap-1">
                                                        <Star className="h-3 w-3" />
                                                        Default
                                                    </Badge>
                                                )}
                                                {template.autoGenerate && (
                                                    <Badge variant="secondary">Auto-generate</Badge>
                                                )}
                                            </div>
                                            {template.description && (
                                                <p className="text-sm text-muted-foreground mb-2">
                                                    {template.description}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                    setSelectedTemplate(template)
                                                    setDialogOpen(true)
                                                }}
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleDelete(template.id)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                        <div>
                                            <div className="text-muted-foreground mb-1">Service Type</div>
                                            <Badge variant="outline">{template.serviceType.replace('_', ' ')}</Badge>
                                        </div>
                                        <div>
                                            <div className="text-muted-foreground mb-1 flex items-center gap-1">
                                                <Clock className="h-3 w-3" />
                                                Duration
                                            </div>
                                            <div className="font-medium">{template.duration} min</div>
                                        </div>
                                        <div>
                                            <div className="text-muted-foreground mb-1 flex items-center gap-1">
                                                <Users className="h-3 w-3" />
                                                Capacity
                                            </div>
                                            <div className="font-medium">{template.maxBookings}</div>
                                        </div>
                                        <div>
                                            <div className="text-muted-foreground mb-1">Days</div>
                                            <div className="font-medium text-xs">{getDayNames(template.daysOfWeek)}</div>
                                        </div>
                                    </div>

                                    {template.timeRanges && template.timeRanges.length > 0 && (
                                        <div className="mt-3 pt-3 border-t">
                                            <div className="text-xs text-muted-foreground mb-1">Time Ranges:</div>
                                            <div className="flex flex-wrap gap-2">
                                                {template.timeRanges.map((range: any, idx: number) => (
                                                    <Badge key={idx} variant="outline" className="text-xs">
                                                        {range.startTime} - {range.endTime}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <TemplateDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                template={selectedTemplate}
                onSuccess={() => {
                    fetchTemplates()
                    setDialogOpen(false)
                }}
            />
        </>
    )
}
