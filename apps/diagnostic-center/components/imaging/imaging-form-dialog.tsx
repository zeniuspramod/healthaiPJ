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
import { Loader2 } from "lucide-react"
import { useToast } from "@healthai/ui"

interface ImagingFormDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    service: any | null
    onSave: () => void
}

export function ImagingFormDialog({ open, onOpenChange, service, onSave }: ImagingFormDialogProps) {
    const [loading, setLoading] = useState(false)
    const [equipment, setEquipment] = useState<any[]>([])
    const { toast } = useToast()
    const [formData, setFormData] = useState({
        code: "",
        name: "",
        category: "sonography",
        subCategory: "",
        mrp: "",
        b2bPrice: "",
        duration: "", // DEPRECATED: Use testingDuration
        testingDuration: "30",
        turnaroundTime: "",
        equipmentId: "",
        requiresFasting: false,
        requiresContrast: false,
        requiresConsent: false,
        radiationExposure: "None",
        preparation: "",
        gstRate: "5",
        hsnCode: "",
        isActive: true,
        // Scheduling Constraints (NEW)
        morningOnly: false,
        capacityWeight: "2",
    })

    useEffect(() => {
        if (open) {
            fetchEquipment()
        }
    }, [open])

    useEffect(() => {
        if (service) {
            setFormData({
                code: service.code || "",
                name: service.name || "",
                category: service.category || "sonography",
                subCategory: service.subCategory || "",
                mrp: service.mrp?.toString() || "",
                b2bPrice: service.b2bPrice?.toString() || "",
                duration: service.duration?.toString() || service.testingDuration?.toString() || "",
                testingDuration: service.testingDuration?.toString() || service.duration?.toString() || "30",
                turnaroundTime: service.turnaroundTime?.toString() || "",
                equipmentId: service.equipmentId || "",
                requiresFasting: service.requiresFasting || false,
                requiresContrast: service.requiresContrast || false,
                requiresConsent: service.requiresConsent || false,
                radiationExposure: service.radiationExposure || "None",
                preparation: service.preparation || "",
                gstRate: service.gstRate?.toString() || "5",
                hsnCode: service.hsnCode || "",
                isActive: service.isActive ?? true,
                // Scheduling Constraints
                morningOnly: service.morningOnly || false,
                capacityWeight: service.capacityWeight?.toString() || "2",
            })
        } else {
            setFormData({
                code: "",
                name: "",
                category: "sonography",
                subCategory: "",
                mrp: "",
                b2bPrice: "",
                duration: "",
                testingDuration: "30",
                turnaroundTime: "",
                equipmentId: "",
                requiresFasting: false,
                requiresContrast: false,
                requiresConsent: false,
                radiationExposure: "None",
                preparation: "",
                gstRate: "5",
                hsnCode: "",
                isActive: true,
                morningOnly: false,
                capacityWeight: "2",
            })
        }
    }, [service, open])

    const fetchEquipment = async () => {
        try {
            const res = await fetch("/api/equipment")
            if (res.ok) {
                const data = await res.json()
                setEquipment(data.filter((e: any) =>
                    e.type.includes('imaging') ||
                    ['xray', 'ct', 'mri', 'ultrasound', 'mammography'].includes(e.type)
                ))
            }
        } catch (error) {
            console.error("Failed to fetch equipment:", error)
        }
    }

    const handleSubmit = async () => {
        if (!formData.code || !formData.name || !formData.category) {
            toast({
                title: "Validation Error",
                description: "Code, Name, and Category are required",
                variant: "destructive",
            })
            return
        }

        setLoading(true)
        try {
            const payload = {
                ...formData,
                mrp: parseFloat(formData.mrp) || 0,
                b2bPrice: formData.b2bPrice ? parseFloat(formData.b2bPrice) : null,
                duration: parseInt(formData.testingDuration) || 30, // Keep for backward compat
                testingDuration: parseInt(formData.testingDuration) || 30,
                turnaroundTime: parseInt(formData.turnaroundTime) || 24,
                gstRate: parseFloat(formData.gstRate) || 5,
                equipmentId: formData.equipmentId || null,
                // Scheduling Constraints
                capacityWeight: parseInt(formData.capacityWeight) || 2,
            }

            const url = service ? `/api/imaging/${service.id}` : "/api/imaging"
            const method = service ? "PUT" : "POST"

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            if (res.ok) {
                toast({
                    title: "Success",
                    description: `Service ${service ? "updated" : "created"} successfully`,
                })
                onSave()
            } else {
                throw new Error()
            }
        } catch (error) {
            toast({
                title: "Error",
                description: `Failed to ${service ? "update" : "create"} service`,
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
                    <DialogTitle>{service ? "Edit Imaging Service" : "Add New Imaging Service"}</DialogTitle>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Basic Information */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Service Code *</Label>
                            <Input
                                placeholder="e.g., USG001"
                                value={formData.code}
                                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Service Name *</Label>
                            <Input
                                placeholder="e.g., Abdominal Ultrasound"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Category *</Label>
                            <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="sonography">Sonography/Ultrasound</SelectItem>
                                    <SelectItem value="xray">X-Ray</SelectItem>
                                    <SelectItem value="ct">CT Scan</SelectItem>
                                    <SelectItem value="mri">MRI</SelectItem>
                                    <SelectItem value="mammography">Mammography</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Sub-Category</Label>
                            <Input
                                placeholder="e.g., Obstetric, Abdominal"
                                value={formData.subCategory}
                                onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Pricing */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>MRP (₹) *</Label>
                            <Input
                                type="number"
                                placeholder="1500"
                                value={formData.mrp}
                                onChange={(e) => setFormData({ ...formData, mrp: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>B2B Price (₹)</Label>
                            <Input
                                type="number"
                                placeholder="1200"
                                value={formData.b2bPrice}
                                onChange={(e) => setFormData({ ...formData, b2bPrice: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>GST Rate (%)</Label>
                            <Input
                                type="number"
                                placeholder="5"
                                value={formData.gstRate}
                                onChange={(e) => setFormData({ ...formData, gstRate: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>HSN Code</Label>
                            <Input
                                placeholder="9996"
                                value={formData.hsnCode}
                                onChange={(e) => setFormData({ ...formData, hsnCode: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Technical */}
                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label>Testing Duration (minutes)</Label>
                            <Input
                                type="number"
                                placeholder="30"
                                value={formData.testingDuration}
                                onChange={(e) => setFormData({ ...formData, testingDuration: e.target.value, duration: e.target.value })}
                            />
                            <p className="text-xs text-muted-foreground">
                                Time to perform imaging
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label>Capacity Weight (1-10)</Label>
                            <Input
                                type="number"
                                placeholder="2"
                                min="1"
                                max="10"
                                value={formData.capacityWeight}
                                onChange={(e) => setFormData({ ...formData, capacityWeight: e.target.value })}
                            />
                            <p className="text-xs text-muted-foreground">
                                Capacity units consumed
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label>Radiation Exposure</Label>
                            <Select value={formData.radiationExposure} onValueChange={(value) => setFormData({ ...formData, radiationExposure: value })}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="None">None</SelectItem>
                                    <SelectItem value="Low">Low</SelectItem>
                                    <SelectItem value="Medium">Medium</SelectItem>
                                    <SelectItem value="High">High</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Equipment</Label>
                        <Select value={formData.equipmentId || undefined} onValueChange={(value) => setFormData({ ...formData, equipmentId: value })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select equipment (optional)" />
                            </SelectTrigger>
                            <SelectContent>
                                {equipment.map((eq) => (
                                    <SelectItem key={eq.id} value={eq.id}>
                                        {eq.name} ({eq.type})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Preparation */}
                    <div className="space-y-2">
                        <Label>Preparation Instructions</Label>
                        <Textarea
                            placeholder="Patient preparation instructions..."
                            value={formData.preparation}
                            onChange={(e) => setFormData({ ...formData, preparation: e.target.value })}
                            rows={3}
                        />
                    </div>

                    {/* Flags */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <Label>Requires Fasting</Label>
                                <p className="text-xs text-muted-foreground">Patient must fast before scan</p>
                            </div>
                            <Switch
                                checked={formData.requiresFasting}
                                onCheckedChange={(checked) => setFormData({ ...formData, requiresFasting: checked })}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <div>
                                <Label>Morning Only</Label>
                                <p className="text-xs text-muted-foreground">Restrict to morning slots (before 12 PM)</p>
                            </div>
                            <Switch
                                checked={formData.morningOnly}
                                onCheckedChange={(checked) => setFormData({ ...formData, morningOnly: checked })}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <Label>Requires Contrast</Label>
                            <Switch
                                checked={formData.requiresContrast}
                                onCheckedChange={(checked) => setFormData({ ...formData, requiresContrast: checked })}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <Label>Requires Consent</Label>
                            <Switch
                                checked={formData.requiresConsent}
                                onCheckedChange={(checked) => setFormData({ ...formData, requiresConsent: checked })}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <Label>Active</Label>
                            <Switch
                                checked={formData.isActive}
                                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                            />
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {service ? "Update" : "Create"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
