"use client"

import { useState, useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter
} from "@healthai/ui"
import { Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Checkbox } from "@healthai/ui"
import { toast } from "sonner"

interface StaffScheduleDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    schedule: any
    users: any[]
    onSuccess: () => void
}

export function StaffScheduleDialog({
    open,
    onOpenChange,
    schedule,
    users,
    onSuccess
}: StaffScheduleDialogProps) {
    const [formData, setFormData] = useState({
        userId: '',
        scheduleType: 'regular',
        dayOfWeek: 1,
        daysOfWeek: [] as number[],
        startTime: '09:00',
        endTime: '17:00',
        serviceTypes: [] as string[],
        effectiveFrom: new Date().toISOString().split('T')[0],
        effectiveTo: ''
    })
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (schedule) {
            setFormData({
                userId: schedule.userId,
                scheduleType: schedule.scheduleType,
                dayOfWeek: schedule.dayOfWeek,
                daysOfWeek: [],
                startTime: schedule.startTime,
                endTime: schedule.endTime,
                serviceTypes: schedule.serviceTypes,
                effectiveFrom: new Date(schedule.effectiveFrom).toISOString().split('T')[0],
                effectiveTo: schedule.effectiveTo ? new Date(schedule.effectiveTo).toISOString().split('T')[0] : ''
            })
        } else {
            setFormData({
                userId: '',
                scheduleType: 'regular',
                dayOfWeek: 1,
                daysOfWeek: [],
                startTime: '09:00',
                endTime: '17:00',
                serviceTypes: [],
                effectiveFrom: new Date().toISOString().split('T')[0],
                effectiveTo: ''
            })
        }
    }, [schedule, open])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const url = schedule
                ? `/api/schedules/users/${schedule.id}`
                : '/api/schedules/users'

            const method = schedule ? 'PUT' : 'POST'

            // For create mode with multiple days, send daysOfWeek array
            const payload = schedule
                ? formData
                : {
                    ...formData,
                    daysOfWeek: formData.daysOfWeek.length > 0 ? formData.daysOfWeek : [formData.dayOfWeek]
                }

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })

            if (res.ok) {
                const count = !schedule && formData.daysOfWeek.length > 0 ? formData.daysOfWeek.length : 1
                toast.success(schedule ? 'Schedule updated' : `Created ${count} schedule(s)`)
                onSuccess()
            } else {
                toast.error('Failed to save schedule')
            }
        } catch (error) {
            console.error('Error saving schedule:', error)
            toast.error('Failed to save schedule')
        } finally {
            setLoading(false)
        }
    }

    const serviceTypeOptions = [
        { value: 'lab_test', label: 'Lab Test' },
        { value: 'sonography', label: 'Sonography' },
        { value: 'xray', label: 'X-Ray' },
        { value: 'consultation', label: 'Consultation' }
    ]

    const toggleServiceType = (serviceType: string) => {
        setFormData(prev => ({
            ...prev,
            serviceTypes: prev.serviceTypes.includes(serviceType)
                ? prev.serviceTypes.filter(st => st !== serviceType)
                : [...prev.serviceTypes, serviceType]
        }))
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {schedule ? 'Edit Schedule' : 'Add Schedule'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label>Staff Member</Label>
                        <Select
                            value={formData.userId}
                            onValueChange={(value) => setFormData({ ...formData, userId: value })}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select staff member" />
                            </SelectTrigger>
                            <SelectContent>
                                {users.map((user) => (
                                    <SelectItem key={user.id} value={user.id}>
                                        {user.firstName} {user.lastName} ({user.role})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Schedule Type</Label>
                        <Select
                            value={formData.scheduleType}
                            onValueChange={(value) => setFormData({ ...formData, scheduleType: value })}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="regular">Regular</SelectItem>
                                <SelectItem value="temporary">Temporary</SelectItem>
                                <SelectItem value="override">Override</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Days of Week</Label>
                        <div className="grid grid-cols-2 gap-2">
                            {[
                                { value: 1, label: 'Monday' },
                                { value: 2, label: 'Tuesday' },
                                { value: 3, label: 'Wednesday' },
                                { value: 4, label: 'Thursday' },
                                { value: 5, label: 'Friday' },
                                { value: 6, label: 'Saturday' },
                                { value: 0, label: 'Sunday' }
                            ].map((day) => (
                                <div key={day.value} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={`day-${day.value}`}
                                        checked={schedule ? formData.dayOfWeek === day.value : formData.daysOfWeek?.includes(day.value)}
                                        onCheckedChange={(checked) => {
                                            if (schedule) {
                                                setFormData({ ...formData, dayOfWeek: day.value })
                                            } else {
                                                setFormData(prev => ({
                                                    ...prev,
                                                    daysOfWeek: checked
                                                        ? [...(prev.daysOfWeek || []), day.value]
                                                        : (prev.daysOfWeek || []).filter(d => d !== day.value)
                                                }))
                                            }
                                        }}
                                        disabled={schedule && formData.dayOfWeek !== day.value}
                                    />
                                    <label
                                        htmlFor={`day-${day.value}`}
                                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                    >
                                        {day.label}
                                    </label>
                                </div>
                            ))}
                        </div>
                        {!schedule && (
                            <p className="text-xs text-muted-foreground mt-2">
                                Select multiple days to create schedules for all at once
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Start Time</Label>
                            <Input
                                type="time"
                                value={formData.startTime}
                                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>End Time</Label>
                            <Input
                                type="time"
                                value={formData.endTime}
                                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Service Types</Label>
                        <div className="space-y-2">
                            {serviceTypeOptions.map((option) => (
                                <div key={option.value} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={option.value}
                                        checked={formData.serviceTypes.includes(option.value)}
                                        onCheckedChange={() => toggleServiceType(option.value)}
                                    />
                                    <label
                                        htmlFor={option.value}
                                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                    >
                                        {option.label}
                                    </label>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Effective From</Label>
                            <Input
                                type="date"
                                value={formData.effectiveFrom}
                                onChange={(e) => setFormData({ ...formData, effectiveFrom: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Effective To (Optional)</Label>
                            <Input
                                type="date"
                                value={formData.effectiveTo}
                                onChange={(e) => setFormData({ ...formData, effectiveTo: e.target.value })}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? 'Saving...' : schedule ? 'Update' : 'Create'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
