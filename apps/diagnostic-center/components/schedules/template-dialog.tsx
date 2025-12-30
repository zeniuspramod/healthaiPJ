"use client"

import { useState, useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter
} from "@healthai/ui"
import { Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Textarea } from "@healthai/ui"
import { Checkbox } from "@healthai/ui"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

interface TemplateDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    template: any
    onSuccess: () => void
}

export function TemplateDialog({
    open,
    onOpenChange,
    template,
    onSuccess
}: TemplateDialogProps) {
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        serviceType: 'lab_test',
        duration: 30,
        bufferTime: 0,
        maxBookings: 1,
        timeRanges: [{ startTime: '09:00', endTime: '17:00' }],
        daysOfWeek: [] as number[],
        autoGenerate: false,
        generateDaysAhead: 30,
        isDefault: false
    })
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (template) {
            setFormData({
                name: template.name,
                description: template.description || '',
                serviceType: template.serviceType,
                duration: template.duration,
                bufferTime: template.bufferTime,
                maxBookings: template.maxBookings,
                timeRanges: template.timeRanges || [{ startTime: '09:00', endTime: '17:00' }],
                daysOfWeek: template.daysOfWeek || [],
                autoGenerate: template.autoGenerate,
                generateDaysAhead: template.generateDaysAhead,
                isDefault: template.isDefault
            })
        } else {
            setFormData({
                name: '',
                description: '',
                serviceType: 'lab_test',
                duration: 30,
                bufferTime: 0,
                maxBookings: 1,
                timeRanges: [{ startTime: '09:00', endTime: '17:00' }],
                daysOfWeek: [],
                autoGenerate: false,
                generateDaysAhead: 30,
                isDefault: false
            })
        }
    }, [template, open])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const url = template
                ? `/api/schedules/templates/${template.id}`
                : '/api/schedules/templates'

            const method = template ? 'PUT' : 'POST'

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (res.ok) {
                toast.success(template ? 'Template updated' : 'Template created')
                onSuccess()
            } else {
                toast.error('Failed to save template')
            }
        } catch (error) {
            console.error('Error saving template:', error)
            toast.error('Failed to save template')
        } finally {
            setLoading(false)
        }
    }

    const toggleDay = (day: number) => {
        setFormData(prev => ({
            ...prev,
            daysOfWeek: prev.daysOfWeek.includes(day)
                ? prev.daysOfWeek.filter(d => d !== day)
                : [...prev.daysOfWeek, day].sort()
        }))
    }

    const addTimeRange = () => {
        setFormData(prev => ({
            ...prev,
            timeRanges: [...prev.timeRanges, { startTime: '09:00', endTime: '17:00' }]
        }))
    }

    const removeTimeRange = (index: number) => {
        setFormData(prev => ({
            ...prev,
            timeRanges: prev.timeRanges.filter((_, i) => i !== index)
        }))
    }

    const updateTimeRange = (index: number, field: 'startTime' | 'endTime', value: string) => {
        setFormData(prev => ({
            ...prev,
            timeRanges: prev.timeRanges.map((range, i) =>
                i === index ? { ...range, [field]: value } : range
            )
        }))
    }

    const days = [
        { value: 0, label: 'Sun' },
        { value: 1, label: 'Mon' },
        { value: 2, label: 'Tue' },
        { value: 3, label: 'Wed' },
        { value: 4, label: 'Thu' },
        { value: 5, label: 'Fri' },
        { value: 6, label: 'Sat' }
    ]

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {template ? 'Edit Template' : 'Create Template'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Template Name</Label>
                            <Input
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g., Standard Lab Test Slots"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Service Type</Label>
                            <Select
                                value={formData.serviceType}
                                onValueChange={(value) => setFormData({ ...formData, serviceType: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="lab_test">Lab Test</SelectItem>
                                    <SelectItem value="sonography">Sonography</SelectItem>
                                    <SelectItem value="xray">X-Ray</SelectItem>
                                    <SelectItem value="consultation">Consultation</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Description (Optional)</Label>
                        <Textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Template description..."
                            rows={2}
                        />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label>Duration (minutes)</Label>
                            <Input
                                type="number"
                                value={formData.duration}
                                onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
                                min={5}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Buffer Time (minutes)</Label>
                            <Input
                                type="number"
                                value={formData.bufferTime}
                                onChange={(e) => setFormData({ ...formData, bufferTime: parseInt(e.target.value) })}
                                min={0}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Max Bookings</Label>
                            <Input
                                type="number"
                                value={formData.maxBookings}
                                onChange={(e) => setFormData({ ...formData, maxBookings: parseInt(e.target.value) })}
                                min={1}
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Days of Week</Label>
                        <div className="flex gap-2">
                            {days.map((day) => (
                                <Button
                                    key={day.value}
                                    type="button"
                                    variant={formData.daysOfWeek.includes(day.value) ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => toggleDay(day.value)}
                                    className="flex-1"
                                >
                                    {day.label}
                                </Button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label>Time Ranges</Label>
                            <Button type="button" variant="outline" size="sm" onClick={addTimeRange}>
                                <Plus className="h-3 w-3 mr-1" />
                                Add Range
                            </Button>
                        </div>
                        <div className="space-y-2">
                            {formData.timeRanges.map((range, index) => (
                                <div key={index} className="flex items-center gap-2">
                                    <Input
                                        type="time"
                                        value={range.startTime}
                                        onChange={(e) => updateTimeRange(index, 'startTime', e.target.value)}
                                        required
                                    />
                                    <span className="text-muted-foreground">to</span>
                                    <Input
                                        type="time"
                                        value={range.endTime}
                                        onChange={(e) => updateTimeRange(index, 'endTime', e.target.value)}
                                        required
                                    />
                                    {formData.timeRanges.length > 1 && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeTimeRange(index)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-3 border-t pt-4">
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="autoGenerate"
                                checked={formData.autoGenerate}
                                onCheckedChange={(checked) =>
                                    setFormData({ ...formData, autoGenerate: checked as boolean })
                                }
                            />
                            <label
                                htmlFor="autoGenerate"
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                                Enable auto-generation
                            </label>
                        </div>

                        {formData.autoGenerate && (
                            <div className="ml-6 space-y-2">
                                <Label>Generate slots ahead (days)</Label>
                                <Input
                                    type="number"
                                    value={formData.generateDaysAhead}
                                    onChange={(e) => setFormData({ ...formData, generateDaysAhead: parseInt(e.target.value) })}
                                    min={1}
                                    max={90}
                                />
                            </div>
                        )}

                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="isDefault"
                                checked={formData.isDefault}
                                onCheckedChange={(checked) =>
                                    setFormData({ ...formData, isDefault: checked as boolean })
                                }
                            />
                            <label
                                htmlFor="isDefault"
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                                Set as default template for this service type
                            </label>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading || formData.daysOfWeek.length === 0}>
                            {loading ? 'Saving...' : template ? 'Update' : 'Create'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
