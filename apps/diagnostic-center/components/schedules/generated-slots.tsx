"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Checkbox } from "@healthai/ui"
import { Calendar, RefreshCw, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { addDays } from "date-fns"

export function GeneratedSlots() {
    const [loading, setLoading] = useState(false)
    const [templates, setTemplates] = useState<any[]>([])
    const [formData, setFormData] = useState({
        source: 'user_schedules',
        startDate: new Date().toISOString().split('T')[0],
        endDate: addDays(new Date(), 30).toISOString().split('T')[0],
        templateId: '',
        respectHolidays: true
    })
    const [result, setResult] = useState<any>(null)

    useEffect(() => {
        fetchTemplates()
    }, [])

    const fetchTemplates = async () => {
        try {
            const res = await fetch('/api/schedules/templates?isActive=true')
            if (res.ok) {
                const data = await res.json()
                setTemplates(data)
            }
        } catch (error) {
            console.error('Error fetching templates:', error)
        }
    }

    const handleGenerate = async () => {
        setLoading(true)
        setResult(null)

        try {
            const res = await fetch('/api/schedules/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (res.ok) {
                const data = await res.json()
                setResult(data)
                toast.success(`Generated ${data.slotsGenerated} slots successfully`)
            } else {
                const error = await res.text()
                toast.error(error || 'Failed to generate slots')
            }
        } catch (error) {
            console.error('Error generating slots:', error)
            toast.error('Failed to generate slots')
        } finally {
            setLoading(false)
        }
    }

    const handleRegenerate = async () => {
        if (!confirm('This will delete existing empty slots and regenerate them. Continue?')) {
            return
        }

        setLoading(true)
        setResult(null)

        try {
            const res = await fetch('/api/schedules/regenerate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    startDate: formData.startDate,
                    endDate: formData.endDate,
                    preserveBooked: true
                })
            })

            if (res.ok) {
                const data = await res.json()
                setResult(data)
                toast.success(`Regenerated slots: ${data.deleted} deleted, ${data.generated} created`)
            } else {
                const error = await res.text()
                toast.error(error || 'Failed to regenerate slots')
            }
        } catch (error) {
            console.error('Error regenerating slots:', error)
            toast.error('Failed to regenerate slots')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Sparkles className="h-5 w-5" />
                        Generate Appointment Slots
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Generation Source</Label>
                            <Select
                                value={formData.source}
                                onValueChange={(value) => setFormData({ ...formData, source: value, templateId: '' })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="user_schedules">From User Schedules</SelectItem>
                                    <SelectItem value="template">From Template</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Template {formData.source === 'template' && <span className="text-destructive">*</span>}</Label>
                            <Select
                                value={formData.templateId}
                                onValueChange={(value) => setFormData({ ...formData, templateId: value })}
                                disabled={formData.source !== 'template'}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select template" />
                                </SelectTrigger>
                                <SelectContent>
                                    {templates.map((template) => (
                                        <SelectItem key={template.id} value={template.id}>
                                            {template.name} ({template.serviceType.replace('_', ' ')})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Start Date</Label>
                            <Input
                                type="date"
                                value={formData.startDate}
                                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>End Date</Label>
                            <Input
                                type="date"
                                value={formData.endDate}
                                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="respectHolidays"
                            checked={formData.respectHolidays}
                            onCheckedChange={(checked) =>
                                setFormData({ ...formData, respectHolidays: checked as boolean })
                            }
                        />
                        <label
                            htmlFor="respectHolidays"
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                            Respect holidays (skip slot generation on holidays)
                        </label>
                    </div>

                    <div className="flex gap-3 pt-4 border-t">
                        <Button
                            onClick={handleGenerate}
                            disabled={loading || (formData.source === 'template' && !formData.templateId)}
                            className="flex-1"
                        >
                            <Calendar className="mr-2 h-4 w-4" />
                            {loading ? 'Generating...' : 'Generate Slots'}
                        </Button>

                        <Button
                            onClick={handleRegenerate}
                            disabled={loading}
                            variant="outline"
                            className="flex-1"
                        >
                            <RefreshCw className="mr-2 h-4 w-4" />
                            {loading ? 'Regenerating...' : 'Regenerate Slots'}
                        </Button>
                    </div>

                    {result && (
                        <div className="mt-4 p-4 bg-muted rounded-lg">
                            <h4 className="font-semibold mb-2">Generation Result</h4>
                            <div className="space-y-1 text-sm">
                                {result.slotsGenerated !== undefined && (
                                    <p>✓ Generated {result.slotsGenerated} slots</p>
                                )}
                                {result.deleted !== undefined && (
                                    <p>✓ Deleted {result.deleted} empty slots</p>
                                )}
                                {result.generated !== undefined && (
                                    <p>✓ Created {result.generated} new slots</p>
                                )}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>How Slot Generation Works</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-muted-foreground">
                    <div>
                        <h4 className="font-semibold text-foreground mb-1">From Templates</h4>
                        <p>
                            Generates slots based on a specific template's configuration (duration, time ranges, days of week).
                            Ideal for standardized scheduling patterns.
                        </p>
                    </div>

                    <div>
                        <h4 className="font-semibold text-foreground mb-1">From User Schedules</h4>
                        <p>
                            Generates slots based on staff working hours and their assigned service types.
                            Automatically applies default templates for each service type and respects break times.
                        </p>
                    </div>

                    <div>
                        <h4 className="font-semibold text-foreground mb-1">Regeneration</h4>
                        <p>
                            Deletes all empty slots in the date range and regenerates them from user schedules.
                            Booked slots are preserved to avoid disrupting existing appointments.
                        </p>
                    </div>

                    <div className="pt-3 border-t">
                        <p className="text-xs">
                            <strong>Tip:</strong> Enable auto-generation on templates to automatically create slots
                            for the configured number of days ahead. This runs daily to keep your schedule populated.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
