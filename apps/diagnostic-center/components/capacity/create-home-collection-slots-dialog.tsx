"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from "@healthai/ui"
import { Calendar, Loader2 } from "lucide-react"
import { toast } from "sonner"

interface CreateHomeCollectionSlotsDialogProps {
    children: React.ReactNode
    onSuccess?: () => void
}

interface ServiceableArea {
    id: string
    pincode: string
    areaName: string
}

export function CreateHomeCollectionSlotsDialog({ children, onSuccess }: CreateHomeCollectionSlotsDialogProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    // Areas state
    const [areas, setAreas] = useState<ServiceableArea[]>([])
    const [loadingAreas, setLoadingAreas] = useState(false)

    const [formData, setFormData] = useState({
        startDate: '',
        endDate: '',
        areaCode: '', // Pincode
        areaName: '',
        maxCollections: '8',
        startHour: '7', // 7 AM default for home collection
        endHour: '19', // 7 PM
        skipHolidays: false
    })

    useEffect(() => {
        if (open) {
            fetchAreas()
        }
    }, [open])

    const fetchAreas = async () => {
        setLoadingAreas(true)
        try {
            const res = await fetch('/api/serviceable-areas')
            if (res.ok) {
                const data = await res.json()
                // Filter only active areas? Assuming API returns relevant ones.
                const active = data.filter((a: any) => a.isActive)
                setAreas(active)
            }
        } catch (error) {
            console.error("Error fetching areas", error)
            toast.error("Failed to load serviceable areas")
        } finally {
            setLoadingAreas(false)
        }
    }

    const handleAreaChange = (areaId: string) => {
        const area = areas.find(a => a.id === areaId)
        if (area) {
            setFormData({
                ...formData,
                areaCode: area.pincode,
                areaName: area.areaName
            })
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!formData.areaCode || !formData.areaName) {
            toast.error("Please select a serviceable area")
            return
        }

        setLoading(true)

        try {
            const res = await fetch('/api/home-collection/slots/bulk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    startDate: new Date(formData.startDate),
                    endDate: new Date(formData.endDate),
                    areaCode: formData.areaCode,
                    areaName: formData.areaName,
                    maxCollections: parseInt(formData.maxCollections),
                    startHour: parseInt(formData.startHour),
                    endHour: parseInt(formData.endHour),
                    skipHolidays: formData.skipHolidays
                })
            })

            const data = await res.json()

            if (!res.ok) {
                throw new Error(data.error || 'Failed to create slots')
            }

            // Build success message
            let message = `Created ${data.slotsCreated} home collection slots`
            if (data.daysSkipped > 0) {
                message += `\n(Skipped ${data.daysSkipped} days)`
            }

            toast.success(message)
            setOpen(false)
            // Reset form
            setFormData({
                ...formData,
                startDate: '',
                endDate: '',
                // Keep area selected perhaps? No, reset.
                areaCode: '',
                areaName: '',
                skipHolidays: false
            })
            onSuccess?.()
        } catch (error: any) {
            console.error('Error creating slots:', error)
            toast.error(error.message || 'Failed to create slots')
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
                        Create Home Collection Slots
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
                        <Label htmlFor="area">Serviceable Area</Label>
                        <Select
                            onValueChange={handleAreaChange}
                            required
                        >
                            <SelectTrigger id="area">
                                <SelectValue placeholder={loadingAreas ? "Loading areas..." : "Select Area"} />
                            </SelectTrigger>
                            <SelectContent>
                                {areas.length === 0 && !loadingAreas ? (
                                    <div className="p-2 text-sm text-muted-foreground text-center">
                                        No active areas found. Add areas in Serviceable Areas tab.
                                    </div>
                                ) : (
                                    areas.map(area => (
                                        <SelectItem key={area.id} value={area.id}>
                                            {area.areaName} ({area.pincode})
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="maxCollections">Max Collections per Slot</Label>
                        <Input
                            id="maxCollections"
                            type="number"
                            min="1"
                            max="20"
                            value={formData.maxCollections}
                            onChange={(e) => setFormData({ ...formData, maxCollections: e.target.value })}
                            required
                        />
                        <p className="text-xs text-muted-foreground">
                            Maximum number of visits per 2-hour window (typically 8)
                        </p>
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
                        </div>
                    </div>
                    <p className="text-xs text-muted-foreground -mt-3">
                        Slots are generated in 2-hour windows (e.g., 7-9, 9-11)
                    </p>

                    <div className="space-y-3 border-t pt-4">
                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label htmlFor="skipHolidays">Skip holidays automatically</Label>
                                <p className="text-xs text-muted-foreground">
                                    Don't create slots on public holidays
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
                                'Create Slots'
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
