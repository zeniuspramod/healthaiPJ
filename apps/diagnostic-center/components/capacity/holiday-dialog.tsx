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
import { toast } from "sonner"

interface HolidayDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    holiday: any
    onSuccess: () => void
}

export function HolidayDialog({
    open,
    onOpenChange,
    holiday,
    onSuccess
}: HolidayDialogProps) {
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        holidayType: 'public_holiday',
        isRecurring: false,
        affectedServices: [] as string[]
    })
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (holiday) {
            setFormData({
                name: holiday.name,
                description: holiday.description || '',
                startDate: new Date(holiday.startDate).toISOString().split('T')[0],
                endDate: new Date(holiday.endDate).toISOString().split('T')[0],
                holidayType: holiday.holidayType,
                isRecurring: holiday.isRecurring,
                affectedServices: holiday.affectedServices || []
            })
        } else {
            setFormData({
                name: '',
                description: '',
                startDate: new Date().toISOString().split('T')[0],
                endDate: new Date().toISOString().split('T')[0],
                holidayType: 'public_holiday',
                isRecurring: false,
                affectedServices: []
            })
        }
    }, [holiday, open])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const url = holiday
                ? `/api/schedules/holidays/${holiday.id}`
                : '/api/schedules/holidays'

            const method = holiday ? 'PUT' : 'POST'

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (res.ok) {
                toast.success(holiday ? 'Holiday updated' : 'Holiday created')
                onSuccess()
            } else {
                toast.error('Failed to save holiday')
            }
        } catch (error) {
            console.error('Error saving holiday:', error)
            toast.error('Failed to save holiday')
        } finally {
            setLoading(false)
        }
    }

    const serviceOptions = [
        { value: 'lab_test', label: 'Lab Test' },
        { value: 'sonography', label: 'Sonography' },
        { value: 'xray', label: 'X-Ray' },
        { value: 'consultation', label: 'Consultation' }
    ]

    const toggleService = (service: string) => {
        setFormData(prev => ({
            ...prev,
            affectedServices: prev.affectedServices.includes(service)
                ? prev.affectedServices.filter(s => s !== service)
                : [...prev.affectedServices, service]
        }))
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {holiday ? 'Edit Holiday' : 'Add Holiday'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label>Holiday Name</Label>
                        <Input
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g., New Year's Day"
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Description (Optional)</Label>
                        <Textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Additional details..."
                            rows={2}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Holiday Type</Label>
                        <Select
                            value={formData.holidayType}
                            onValueChange={(value) => setFormData({ ...formData, holidayType: value })}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="public_holiday">Public Holiday</SelectItem>
                                <SelectItem value="facility_closure">Facility Closure</SelectItem>
                                <SelectItem value="maintenance">Maintenance</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Start Date</Label>
                            <Input
                                type="date"
                                value={formData.startDate}
                                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>End Date</Label>
                            <Input
                                type="date"
                                value={formData.endDate}
                                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="isRecurring"
                                checked={formData.isRecurring}
                                onCheckedChange={(checked) =>
                                    setFormData({ ...formData, isRecurring: checked as boolean })
                                }
                            />
                            <label
                                htmlFor="isRecurring"
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                                Recurring (Annual)
                            </label>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Affected Services (Leave empty for all)</Label>
                        <div className="space-y-2">
                            {serviceOptions.map((option) => (
                                <div key={option.value} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={`service-${option.value}`}
                                        checked={formData.affectedServices.includes(option.value)}
                                        onCheckedChange={() => toggleService(option.value)}
                                    />
                                    <label
                                        htmlFor={`service-${option.value}`}
                                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                    >
                                        {option.label}
                                    </label>
                                </div>
                            ))}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? 'Saving...' : holiday ? 'Update' : 'Create'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
