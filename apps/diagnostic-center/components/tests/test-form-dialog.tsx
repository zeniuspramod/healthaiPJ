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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Loader2 } from "lucide-react"
import { useToast } from "@healthai/ui"
import { ParametersTab } from "./parameters-tab"

interface TestFormDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    test: any | null
    onSave: () => void
}

export function TestFormDialog({ open, onOpenChange, test, onSave }: TestFormDialogProps) {
    const [loading, setLoading] = useState(false)
    const [equipment, setEquipment] = useState<any[]>([])
    const { toast } = useToast()
    const [formData, setFormData] = useState({
        code: "",
        name: "",
        category: "Biochemistry",
        subCategory: "",
        mrp: "",
        b2bPrice: "",
        homeCollectionCharge: "",
        sampleType: "Blood",
        sampleVolume: "",
        container: "",
        turnaroundTime: "",
        methodology: "",
        equipmentId: "",
        normalRangeMale: "",
        normalRangeFemale: "",
        normalRangeChild: "",
        unit: "",
        criticalValueMin: "",
        criticalValueMax: "",
        nablAccredited: false,
        capAccredited: false,
        ayushmanEligible: false,
        gstRate: "5",
        hsnCode: "",
        requiresFasting: false,
        requiresConsent: false,
        instructions: "",
        isActive: true,
        // Scheduling Constraints (NEW - from TestConstraint merge)
        testingDuration: "10",
        fastingHours: "",
        morningOnly: false,
        capacityWeight: "1",
    })

    useEffect(() => {
        if (open) {
            fetchEquipment()
        }
    }, [open])

    useEffect(() => {
        if (test) {
            setFormData({
                code: test.code || "",
                name: test.name || "",
                category: test.category || "Biochemistry",
                subCategory: test.subCategory || "",
                mrp: test.mrp?.toString() || "",
                b2bPrice: test.b2bPrice?.toString() || "",
                homeCollectionCharge: test.homeCollectionCharge?.toString() || "",
                sampleType: test.sampleType || "Blood",
                sampleVolume: test.sampleVolume || "",
                container: test.container || "",
                turnaroundTime: test.turnaroundTime?.toString() || "",
                methodology: test.methodology || "",
                equipmentId: test.equipmentId || "",
                normalRangeMale: test.normalRangeMale || "",
                normalRangeFemale: test.normalRangeFemale || "",
                normalRangeChild: test.normalRangeChild || "",
                unit: test.unit || "",
                criticalValueMin: test.criticalValueMin?.toString() || "",
                criticalValueMax: test.criticalValueMax?.toString() || "",
                nablAccredited: test.nablAccredited || false,
                capAccredited: test.capAccredited || false,
                ayushmanEligible: test.ayushmanEligible || false,
                gstRate: test.gstRate?.toString() || "5",
                hsnCode: test.hsnCode || "",
                requiresFasting: test.requiresFasting || false,
                requiresConsent: test.requiresConsent || false,
                instructions: test.instructions || "",
                isActive: test.isActive ?? true,
                // Scheduling Constraints
                testingDuration: test.testingDuration?.toString() || "10",
                fastingHours: test.fastingHours?.toString() || "",
                morningOnly: test.morningOnly || false,
                capacityWeight: test.capacityWeight?.toString() || "1",
            })
        } else {
            setFormData({
                code: "",
                name: "",
                category: "Biochemistry",
                subCategory: "",
                mrp: "",
                b2bPrice: "",
                homeCollectionCharge: "",
                sampleType: "Blood",
                sampleVolume: "",
                container: "",
                turnaroundTime: "",
                methodology: "",
                equipmentId: "",
                normalRangeMale: "",
                normalRangeFemale: "",
                normalRangeChild: "",
                unit: "",
                criticalValueMin: "",
                criticalValueMax: "",
                nablAccredited: false,
                capAccredited: false,
                ayushmanEligible: false,
                gstRate: "5",
                hsnCode: "",
                requiresFasting: false,
                requiresConsent: false,
                instructions: "",
                isActive: true,
                testingDuration: "10",
                fastingHours: "",
                morningOnly: false,
                capacityWeight: "1",
            })
        }
    }, [test, open])

    const fetchEquipment = async () => {
        try {
            const res = await fetch("/api/equipment")
            if (res.ok) {
                const data = await res.json()
                setEquipment(data.filter((e: any) => e.type.includes('lab') || e.type === 'analyzer' || e.type === 'centrifuge' || e.type === 'microscope'))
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
                homeCollectionCharge: parseFloat(formData.homeCollectionCharge) || 0,
                turnaroundTime: parseInt(formData.turnaroundTime) || 24,
                criticalValueMin: formData.criticalValueMin ? parseFloat(formData.criticalValueMin) : null,
                criticalValueMax: formData.criticalValueMax ? parseFloat(formData.criticalValueMax) : null,
                gstRate: parseFloat(formData.gstRate) || 5,
                equipmentId: formData.equipmentId || null,
                // Scheduling Constraints
                testingDuration: parseInt(formData.testingDuration) || 10,
                fastingHours: formData.fastingHours ? parseInt(formData.fastingHours) : null,
                capacityWeight: parseInt(formData.capacityWeight) || 1,
            }

            const url = test ? `/api/lab-tests/${test.id}` : "/api/lab-tests"
            const method = test ? "PUT" : "POST"

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            if (res.ok) {
                toast({
                    title: "Success",
                    description: `Test ${test ? "updated" : "created"} successfully`,
                })
                onSave()
            } else {
                throw new Error()
            }
        } catch (error) {
            toast({
                title: "Error",
                description: `Failed to ${test ? "update" : "create"} test`,
                variant: "destructive",
            })
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{test ? "Edit Lab Test" : "Add New Lab Test"}</DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="basic" className="w-full">
                    <TabsList className="grid w-full grid-cols-6">
                        <TabsTrigger value="basic">Basic</TabsTrigger>
                        <TabsTrigger value="pricing">Pricing</TabsTrigger>
                        <TabsTrigger value="technical">Technical</TabsTrigger>
                        <TabsTrigger value="scheduling">Scheduling</TabsTrigger>
                        <TabsTrigger value="parameters">Parameters</TabsTrigger>
                        <TabsTrigger value="compliance">Compliance</TabsTrigger>
                    </TabsList>

                    <TabsContent value="basic" className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Test Code *</Label>
                                <Input
                                    placeholder="e.g., CBC001"
                                    value={formData.code}
                                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Test Name *</Label>
                                <Input
                                    placeholder="e.g., Complete Blood Count"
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
                                        <SelectItem value="Biochemistry">Biochemistry</SelectItem>
                                        <SelectItem value="Hematology">Hematology</SelectItem>
                                        <SelectItem value="Microbiology">Microbiology</SelectItem>
                                        <SelectItem value="Immunology">Immunology</SelectItem>
                                        <SelectItem value="Pathology">Pathology</SelectItem>
                                        <SelectItem value="Molecular">Molecular Diagnostics</SelectItem>
                                        <SelectItem value="Serology">Serology</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Sub-Category</Label>
                                <Input
                                    placeholder="e.g., Lipid Profile"
                                    value={formData.subCategory}
                                    onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
                                />
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="pricing" className="space-y-4">
                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label>MRP (₹) *</Label>
                                <Input
                                    type="number"
                                    placeholder="500"
                                    value={formData.mrp}
                                    onChange={(e) => setFormData({ ...formData, mrp: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>B2B Price (₹)</Label>
                                <Input
                                    type="number"
                                    placeholder="400"
                                    value={formData.b2bPrice}
                                    onChange={(e) => setFormData({ ...formData, b2bPrice: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Home Collection (₹)</Label>
                                <Input
                                    type="number"
                                    placeholder="100"
                                    value={formData.homeCollectionCharge}
                                    onChange={(e) => setFormData({ ...formData, homeCollectionCharge: e.target.value })}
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
                    </TabsContent>

                    <TabsContent value="technical" className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Sample Type</Label>
                                <Select value={formData.sampleType} onValueChange={(value) => setFormData({ ...formData, sampleType: value })}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Blood">Blood</SelectItem>
                                        <SelectItem value="Serum">Serum</SelectItem>
                                        <SelectItem value="Plasma">Plasma</SelectItem>
                                        <SelectItem value="Urine">Urine</SelectItem>
                                        <SelectItem value="Stool">Stool</SelectItem>
                                        <SelectItem value="Sputum">Sputum</SelectItem>
                                        <SelectItem value="Swab">Swab</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Sample Volume</Label>
                                <Input
                                    placeholder="e.g., 5ml"
                                    value={formData.sampleVolume}
                                    onChange={(e) => setFormData({ ...formData, sampleVolume: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Container</Label>
                                <Input
                                    placeholder="e.g., Purple top (EDTA)"
                                    value={formData.container}
                                    onChange={(e) => setFormData({ ...formData, container: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Turnaround Time (hours)</Label>
                                <Input
                                    type="number"
                                    placeholder="24"
                                    value={formData.turnaroundTime}
                                    onChange={(e) => setFormData({ ...formData, turnaroundTime: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Methodology</Label>
                                <Input
                                    placeholder="e.g., ELISA, CLIA, PCR"
                                    value={formData.methodology}
                                    onChange={(e) => setFormData({ ...formData, methodology: e.target.value })}
                                />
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
                        </div>
                    </TabsContent>

                    <TabsContent value="scheduling" className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Testing Duration (minutes)</Label>
                                <Input
                                    type="number"
                                    placeholder="10"
                                    value={formData.testingDuration}
                                    onChange={(e) => setFormData({ ...formData, testingDuration: e.target.value })}
                                />
                                <p className="text-xs text-muted-foreground">
                                    Time to collect sample (distinct from TAT)
                                </p>
                            </div>
                            <div className="space-y-2">
                                <Label>Capacity Weight (1-10)</Label>
                                <Input
                                    type="number"
                                    placeholder="1"
                                    min="1"
                                    max="10"
                                    value={formData.capacityWeight}
                                    onChange={(e) => setFormData({ ...formData, capacityWeight: e.target.value })}
                                />
                                <p className="text-xs text-muted-foreground">
                                    How many capacity units this test consumes
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-between">
                            <div>
                                <Label>Requires Fasting</Label>
                                <p className="text-xs text-muted-foreground">Patient must fast before test</p>
                            </div>
                            <Switch
                                checked={formData.requiresFasting}
                                onCheckedChange={(checked) => setFormData({ ...formData, requiresFasting: checked })}
                            />
                        </div>

                        {formData.requiresFasting && (
                            <div className="space-y-2 ml-6">
                                <Label>Fasting Hours</Label>
                                <Input
                                    type="number"
                                    placeholder="8"
                                    min="1"
                                    max="24"
                                    value={formData.fastingHours}
                                    onChange={(e) => setFormData({ ...formData, fastingHours: e.target.value })}
                                />
                                <p className="text-xs text-muted-foreground">
                                    Number of hours patient must fast
                                </p>
                            </div>
                        )}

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
                    </TabsContent>

                    <TabsContent value="parameters" className="space-y-4">
                        <ParametersTab testId={test?.id} />
                    </TabsContent>

                    <TabsContent value="compliance" className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label>NABL Accredited</Label>
                            <Switch
                                checked={formData.nablAccredited}
                                onCheckedChange={(checked) => setFormData({ ...formData, nablAccredited: checked })}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <Label>CAP Accredited</Label>
                            <Switch
                                checked={formData.capAccredited}
                                onCheckedChange={(checked) => setFormData({ ...formData, capAccredited: checked })}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <Label>Ayushman Eligible</Label>
                            <Switch
                                checked={formData.ayushmanEligible}
                                onCheckedChange={(checked) => setFormData({ ...formData, ayushmanEligible: checked })}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <Label>Active</Label>
                            <Switch
                                checked={formData.isActive}
                                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                            />
                        </div>
                    </TabsContent>
                </Tabs>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {test ? "Update" : "Create"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
