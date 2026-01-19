"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from "@healthai/ui"
import { Calendar, Loader2 } from "lucide-react"
import { toast } from "sonner"

interface BulkCreateCapacityDialogProps {
    children: React.ReactNode
    onSuccess?: () => void
}

export function BulkCreateCapacityDialog({ children, onSuccess }: BulkCreateCapacityDialogProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        startDate: '',
        endDate: '',
        totalCapacity: '15',
        serviceType: 'both',
        startHour: '9',
        endHour: '17',
        // Smart generation flags
        skipHolidays: false,
        adjustForStaff: false
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const res = await fetch('/api/capacity/blocks/bulk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    startDate: new Date(formData.startDate),
                    endDate: new Date(formData.endDate),
                    totalCapacity: parseInt(formData.totalCapacity),
                    serviceType: formData.serviceType,
                    startHour: parseInt(formData.startHour),
                    endHour: parseInt(formData.endHour),
                    skipHolidays: formData.skipHolidays,
                    adjustForStaff: formData.adjustForStaff
                })
            })

            if (!res.ok) {
                throw new Error('Failed to create capacity blocks')
            }

            const data = await res.json()

            // Build success message with details
            let message = `Created ${data.blocksCreated} capacity blocks`
            if (data.daysSkipped > 0) {
                message += `\n\nSkipped ${data.daysSkipped} days:`
                data.skippedDays.forEach((skip: any) => {
                    message += `\n• ${skip.date}: ${skip.reason === 'holiday' ? 'Holiday' : 'No staff available'}`
                })
            }

            toast.success(message)
            setOpen(false)
            setFormData({
                startDate: '',
                endDate: '',
                totalCapacity: '15',
                serviceType: 'both',
                startHour: '9',
                endHour: '17',
                skipHolidays: false,
                adjustForStaff: false
            })
            onSuccess?.()
        } catch (error) {
            console.error('Error creating capacity blocks:', error)
            toast.error('Failed to create capacity blocks')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Calendar className="h-5 w-5" />
                        Bulk Create Capacity Blocks
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="startDate">Start Date</Label>
                            <Input
                                id="startDate"
                                type="date"
                                value={formData.startDate}
                                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="endDate">End Date</Label>
                            <Input
                                id="endDate"
                                type="date"
                                value={formData.endDate}
                                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="totalCapacity">Total Capacity per Hour</Label>
                        <Input
                            id="totalCapacity"
                            type="number"
                            min="1"
                            max="100"
                            value={formData.totalCapacity}
                            onChange={(e) => setFormData({ ...formData, totalCapacity: e.target.value })}
                            required
                        />
                        <p className="text-xs text-muted-foreground">
                            Number of appointments that can be booked per hour block
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="serviceType">Service Type</Label>
                        <Select
                            value={formData.serviceType}
                            onValueChange={(value) => setFormData({ ...formData, serviceType: value })}
                        >
                            <SelectTrigger id="serviceType">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="both">Both (Lab & Imaging)</SelectItem>
                                <SelectItem value="lab">Lab Only</SelectItem>
                                <SelectItem value="imaging">Imaging Only</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="startHour">Start Hour</Label>
                            <Select
                                value={formData.startHour}
                                onValueChange={(value) => setFormData({ ...formData, startHour: value })}
                            >
                                <SelectTrigger id="startHour">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {Array.from({ length: 24 }, (_, i) => (
                                        <SelectItem key={i} value={i.toString()}>
                                            {i.toString().padStart(2, '0')}:00
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                Lab: typically 6 AM, Imaging: typically 8 AM
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="endHour">End Hour</Label>
                            <Select
                                value={formData.endHour}
                                onValueChange={(value) => setFormData({ ...formData, endHour: value })}
                            >
                                <SelectTrigger id="endHour">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {Array.from({ length: 24 }, (_, i) => (
                                        <SelectItem key={i} value={i.toString()}>
                                            {i.toString().padStart(2, '0')}:00
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                Lab: typically 9 PM, Imaging: typically 6 PM
                            </p>
                        </div>
                    </div>

                    {/* Smart Generation Options */}
                    <div className="space-y-3 border-t pt-4">
                        <h3 className="text-sm font-medium">Smart Generation (Optional)</h3>

                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label htmlFor="skipHolidays">Skip holidays automatically</Label>
                                <p className="text-xs text-muted-foreground">
                                    Don't create blocks on holidays
                                </p>
                            </div>
                            <Switch
                                id="skipHolidays"
                                checked={formData.skipHolidays}
                                onCheckedChange={(checked) =>
                                    setFormData({ ...formData, skipHolidays: checked })
                                }
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label htmlFor="adjustForStaff">Adjust capacity based on staff schedules</Label>
                                <p className="text-xs text-muted-foreground">
                                    Limits capacity to 5 patients per staff member per hour (e.g., 2 staff = max 10 capacity)
                                </p>
                            </div>
                            <Switch
                                id="adjustForStaff"
                                checked={formData.adjustForStaff}
                                onCheckedChange={(checked) =>
                                    setFormData({ ...formData, adjustForStaff: checked })
                                }
                            />
                        </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <p className="text-xs text-blue-900">
                            <strong>Note:</strong> This will create capacity blocks for the selected hours
                            for each day in the date range.
                        </p>
                    </div>

                    <div className="flex gap-2 pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setOpen(false)}
                            className="flex-1"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={loading}
                            className="flex-1"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                'Create Blocks'
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
