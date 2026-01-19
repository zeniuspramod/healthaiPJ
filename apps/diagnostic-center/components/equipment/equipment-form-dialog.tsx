"use client"

import { useState, useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@healthai/ui"
import { Button, Input, Label, Textarea, Switch, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Calendar } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { Loader2, CalendarIcon } from "lucide-react"
import { useToast } from "@healthai/ui"
import { format } from "date-fns"
import { cn } from "@/lib/utils"

interface EquipmentFormDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    equipment: any | null
    onSave: () => void
}

export function EquipmentFormDialog({ open, onOpenChange, equipment, onSave }: EquipmentFormDialogProps) {
    const [loading, setLoading] = useState(false)
    const { toast } = useToast()
    const [formData, setFormData] = useState({
        name: "",
        code: "",
        type: "analyzer",
        manufacturer: "",
        model: "",
        serialNumber: "",
        status: "ACTIVE",
        location: "",
        department: "",
        purchaseDate: undefined as Date | undefined,
        warrantyExpiry: undefined as Date | undefined,
        lastServiceDate: undefined as Date | undefined,
        nextServiceDate: undefined as Date | undefined,
        requiresCalibration: false,
        calibrationFrequency: "",
        lastCalibrationDate: undefined as Date | undefined,
        availableFrom: "",
        availableTo: "",
        maintenanceSlots: [] as string[],
        maxCapacity: "1",
        notes: "",
        isActive: true,
    })

    useEffect(() => {
        if (equipment) {
            setFormData({
                name: equipment.name || "",
                code: equipment.code || "",
                type: equipment.type || "analyzer",
                manufacturer: equipment.manufacturer || "",
                model: equipment.model || "",
                serialNumber: equipment.serialNumber || "",
                status: equipment.status || "ACTIVE",
                location: equipment.location || "",
                department: equipment.department || "",
                purchaseDate: equipment.purchaseDate,
                warrantyExpiry: equipment.warrantyExpiry,
                lastServiceDate: equipment.lastServiceDate,
                nextServiceDate: equipment.nextServiceDate,
                requiresCalibration: equipment.requiresCalibration || false,
                calibrationFrequency: equipment.calibrationFrequency?.toString() || "",
                lastCalibrationDate: equipment.lastCalibrationDate,
                availableFrom: equipment.availableFrom || "",
                availableTo: equipment.availableTo || "",
                maintenanceSlots: equipment.maintenanceSlots || [],
                maxCapacity: equipment.maxCapacity?.toString() || "1",
                notes: equipment.notes || "",
                isActive: equipment.isActive ?? true,
            })
        } else {
            setFormData({
                name: "",
                code: "",
                type: "analyzer",
                manufacturer: "",
                model: "",
                serialNumber: "",
                status: "ACTIVE",
                location: "",
                department: "",
                purchaseDate: undefined,
                warrantyExpiry: undefined,
                lastServiceDate: undefined,
                nextServiceDate: undefined,
                requiresCalibration: false,
                calibrationFrequency: "",
                lastCalibrationDate: undefined,
                availableFrom: "",
                availableTo: "",
                maintenanceSlots: [],
                maxCapacity: "1",
                notes: "",
                isActive: true,
            })
        }
    }, [equipment, open])

    const handleSubmit = async () => {
        if (!formData.name || !formData.type) {
            toast({
                title: "Validation Error",
                description: "Name and Type are required",
                variant: "destructive",
            })
            return
        }

        setLoading(true)
        try {
            const payload = {
                ...formData,
                calibrationFrequency: formData.calibrationFrequency ? parseInt(formData.calibrationFrequency) : null,
                maxCapacity: formData.maxCapacity ? parseInt(formData.maxCapacity) : 1,
                availableFrom: formData.availableFrom || null,
                availableTo: formData.availableTo || null,
                maintenanceSlots: formData.maintenanceSlots || []
            }

            const url = equipment ? `/api/equipment/${equipment.id}` : "/api/equipment"
            const method = equipment ? "PUT" : "POST"

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            if (res.ok) {
                toast({
                    title: "Success",
                    description: `Equipment ${equipment ? "updated" : "created"} successfully`,
                })
                onSave()
            } else {
                throw new Error()
            }
        } catch (error) {
            toast({
                title: "Error",
                description: `Failed to ${equipment ? "update" : "create"} equipment`,
                variant: "destructive",
            })
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{equipment ? "Edit Equipment" : "Add New Equipment"}</DialogTitle>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Basic Information */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Name *</Label>
                            <Input
                                placeholder="e.g., Hematology Analyzer"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Code</Label>
                            <Input
                                placeholder="e.g., EQ-001"
                                value={formData.code}
                                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Type *</Label>
                            <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="analyzer">Analyzer</SelectItem>
                                    <SelectItem value="centrifuge">Centrifuge</SelectItem>
                                    <SelectItem value="microscope">Microscope</SelectItem>
                                    <SelectItem value="xray">X-Ray Machine</SelectItem>
                                    <SelectItem value="ct">CT Scanner</SelectItem>
                                    <SelectItem value="mri">MRI Machine</SelectItem>
                                    <SelectItem value="ultrasound">Ultrasound</SelectItem>
                                    <SelectItem value="mammography">Mammography</SelectItem>
                                    <SelectItem value="lab_machine">Lab Machine (Other)</SelectItem>
                                    <SelectItem value="imaging_machine">Imaging Machine (Other)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Status</Label>
                            <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ACTIVE">Active</SelectItem>
                                    <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                                    <SelectItem value="RETIRED">Retired</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label>Manufacturer</Label>
                            <Input
                                placeholder="e.g., Siemens"
                                value={formData.manufacturer}
                                onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Model</Label>
                            <Input
                                placeholder="e.g., ADVIA 2120i"
                                value={formData.model}
                                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Serial Number</Label>
                            <Input
                                placeholder="e.g., SN123456"
                                value={formData.serialNumber}
                                onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Location */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Location</Label>
                            <Input
                                placeholder="e.g., Lab Room 2"
                                value={formData.location}
                                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Department</Label>
                            <Input
                                placeholder="e.g., Hematology"
                                value={formData.department}
                                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Dates */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Purchase Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !formData.purchaseDate && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {formData.purchaseDate ? format(formData.purchaseDate, "PPP") : "Pick a date"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar mode="single" selected={formData.purchaseDate} onSelect={(date) => setFormData({ ...formData, purchaseDate: date })} />
                                </PopoverContent>
                            </Popover>
                        </div>
                        <div className="space-y-2">
                            <Label>Warranty Expiry</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !formData.warrantyExpiry && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {formData.warrantyExpiry ? format(formData.warrantyExpiry, "PPP") : "Pick a date"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar mode="single" selected={formData.warrantyExpiry} onSelect={(date) => setFormData({ ...formData, warrantyExpiry: date })} />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    {/* Service Dates */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Last Service Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !formData.lastServiceDate && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {formData.lastServiceDate ? format(formData.lastServiceDate, "PPP") : "Pick a date"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar mode="single" selected={formData.lastServiceDate} onSelect={(date) => setFormData({ ...formData, lastServiceDate: date })} />
                                </PopoverContent>
                            </Popover>
                        </div>
                        <div className="space-y-2">
                            <Label>Next Service Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !formData.nextServiceDate && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {formData.nextServiceDate ? format(formData.nextServiceDate, "PPP") : "Pick a date"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar mode="single" selected={formData.nextServiceDate} onSelect={(date) => setFormData({ ...formData, nextServiceDate: date })} />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    {/* Calibration */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label>Requires Calibration</Label>
                            <Switch
                                checked={formData.requiresCalibration}
                                onCheckedChange={(checked) => setFormData({ ...formData, requiresCalibration: checked })}
                            />
                        </div>

                        {formData.requiresCalibration && (
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Calibration Frequency (Days)</Label>
                                    <Input
                                        type="number"
                                        placeholder="e.g., 30"
                                        value={formData.calibrationFrequency}
                                        onChange={(e) => setFormData({ ...formData, calibrationFrequency: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Last Calibration Date</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !formData.lastCalibrationDate && "text-muted-foreground")}>
                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                {formData.lastCalibrationDate ? format(formData.lastCalibrationDate, "PPP") : "Pick a date"}
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0">
                                            <Calendar mode="single" selected={formData.lastCalibrationDate} onSelect={(date) => setFormData({ ...formData, lastCalibrationDate: date })} />
                                        </PopoverContent>
                                    </Popover>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Availability & Capacity */}
                    <div className="space-y-4 border-t pt-4">
                        <h3 className="font-semibold text-sm">Availability & Capacity</h3>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Available From</Label>
                                <Input
                                    type="time"
                                    value={formData.availableFrom}
                                    onChange={(e) => setFormData({ ...formData, availableFrom: e.target.value })}
                                    placeholder="08:00"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Available To</Label>
                                <Input
                                    type="time"
                                    value={formData.availableTo}
                                    onChange={(e) => setFormData({ ...formData, availableTo: e.target.value })}
                                    placeholder="20:00"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Max Capacity</Label>
                            <Input
                                type="number"
                                min="1"
                                value={formData.maxCapacity}
                                onChange={(e) => setFormData({ ...formData, maxCapacity: e.target.value })}
                                placeholder="1"
                            />
                            <p className="text-xs text-muted-foreground">
                                Maximum number of concurrent tests/procedures
                            </p>
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                        <Label>Notes</Label>
                        <Textarea
                            placeholder="Additional notes about this equipment..."
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            rows={3}
                        />
                    </div>

                    {/* Active Toggle */}
                    <div className="flex items-center justify-between">
                        <Label>Active</Label>
                        <Switch
                            checked={formData.isActive}
                            onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {equipment ? "Update" : "Create"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
