"use client"

import { useState, useEffect } from "react"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@healthai/ui"
import { Button, Input, Label, Switch, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Loader2, X } from "lucide-react"
import { useToast } from "@healthai/ui"
import { Calendar } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { CalendarIcon } from "lucide-react"

interface LabTest {
    id: string
    code: string
    name: string
}

interface Discount {
    id: string
    name: string
    code: string
    type: "PERCENTAGE" | "FLAT" | "PACKAGE" | "REFERRAL" | "SEASONAL"
    value: number
    minOrderValue?: number
    applicableTests: string[]
    validFrom: Date
    validTo: Date
    isActive: boolean
    maxUsagePerPatient?: number
}

interface DiscountFormDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    discount?: Discount | null
    onSave: () => void
}

export function DiscountFormDialog({ open, onOpenChange, discount, onSave }: DiscountFormDialogProps) {
    const [loading, setLoading] = useState(false)
    const [availableTests, setAvailableTests] = useState<LabTest[]>([])
    const [searchQuery, setSearchQuery] = useState("")
    const { toast } = useToast()

    const [formData, setFormData] = useState({
        name: "",
        code: "",
        type: "PERCENTAGE" as const,
        value: 0,
        minOrderValue: 0,
        applicableTests: [] as string[],
        applyToAll: false,
        validFrom: new Date(),
        validTo: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        isActive: true,
        maxUsagePerPatient: 0,
    })

    useEffect(() => {
        if (open) {
            fetchTests()
            if (discount) {
                setFormData({
                    name: discount.name,
                    code: discount.code,
                    type: discount.type,
                    value: discount.value,
                    minOrderValue: discount.minOrderValue || 0,
                    applicableTests: discount.applicableTests.filter(t => t !== "ALL"),
                    applyToAll: discount.applicableTests.includes("ALL"),
                    validFrom: discount.validFrom,
                    validTo: discount.validTo,
                    isActive: discount.isActive,
                    maxUsagePerPatient: discount.maxUsagePerPatient || 0,
                })
            } else {
                resetForm()
            }
        }
    }, [open, discount])

    const fetchTests = async () => {
        try {
            const res = await fetch("/api/tests")
            if (res.ok) {
                const data = await res.json()
                setAvailableTests(data)
            }
        } catch (error) {
            console.error("Failed to fetch tests", error)
        }
    }

    const resetForm = () => {
        setFormData({
            name: "",
            code: "",
            type: "PERCENTAGE",
            value: 0,
            minOrderValue: 0,
            applicableTests: [],
            applyToAll: false,
            validFrom: new Date(),
            validTo: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            isActive: true,
            maxUsagePerPatient: 0,
        })
        setSearchQuery("")
    }

    const handleAddTest = (testId: string) => {
        if (!formData.applicableTests.includes(testId)) {
            setFormData({
                ...formData,
                applicableTests: [...formData.applicableTests, testId]
            })
        }
        setSearchQuery("")
    }

    const handleRemoveTest = (testId: string) => {
        setFormData({
            ...formData,
            applicableTests: formData.applicableTests.filter(id => id !== testId)
        })
    }

    const handleSubmit = async () => {
        if (!formData.name || !formData.code || formData.value <= 0) {
            toast({
                title: "Validation Error",
                description: "Please fill in all required fields (Name, Code, Value)",
                variant: "destructive",
            })
            return
        }

        if (!formData.applyToAll && formData.applicableTests.length === 0) {
            toast({
                title: "Validation Error",
                description: "Please select at least one test or apply to all tests",
                variant: "destructive",
            })
            return
        }

        setLoading(true)
        try {
            const payload = {
                ...formData,
                applicableTests: formData.applyToAll ? ["ALL"] : formData.applicableTests,
                minOrderValue: formData.minOrderValue || undefined,
                maxUsagePerPatient: formData.maxUsagePerPatient || undefined,
            }

            const url = discount ? `/api/discounts/${discount.id}` : "/api/discounts"
            const method = discount ? "PUT" : "POST"

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            if (res.ok) {
                toast({
                    title: "Success",
                    description: `Discount ${discount ? "updated" : "created"} successfully`,
                })
                onSave()
                onOpenChange(false)
            } else {
                throw new Error("Save failed")
            }
        } catch (error) {
            toast({
                title: "Error",
                description: `Failed to ${discount ? "update" : "create"} discount`,
                variant: "destructive",
            })
        } finally {
            setLoading(false)
        }
    }

    const filteredTests = availableTests.filter(test =>
        !formData.applicableTests.includes(test.id) &&
        (test.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            test.code.toLowerCase().includes(searchQuery.toLowerCase()))
    )

    const selectedTestObjects = availableTests.filter(test => formData.applicableTests.includes(test.id))

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{discount ? "Edit" : "Create"} Discount</DialogTitle>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Basic Information */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Discount Name *</Label>
                            <Input
                                placeholder="New Year Sale"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Discount Code *</Label>
                            <Input
                                placeholder="SALE2024"
                                value={formData.code}
                                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Discount Type *</Label>
                            <Select
                                value={formData.type}
                                onValueChange={(value: any) => setFormData({ ...formData, type: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                                    <SelectItem value="FLAT">Flat Amount (₹)</SelectItem>
                                    <SelectItem value="PACKAGE">Package Discount</SelectItem>
                                    <SelectItem value="REFERRAL">Referral Discount</SelectItem>
                                    <SelectItem value="SEASONAL">Seasonal Discount</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Discount Value *</Label>
                            <Input
                                type="number"
                                placeholder={formData.type === "PERCENTAGE" ? "10" : "100"}
                                value={formData.value || ""}
                                onChange={(e) => setFormData({ ...formData, value: parseFloat(e.target.value) || 0 })}
                            />
                            <p className="text-xs text-muted-foreground">
                                {formData.type === "PERCENTAGE" ? "Enter percentage (e.g., 10 for 10%)" : "Enter amount in ₹"}
                            </p>
                        </div>
                    </div>

                    {/* Validity Period */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Valid From *</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !formData.validFrom && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {formData.validFrom ? format(formData.validFrom, "PPP") : "Pick a date"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={formData.validFrom}
                                        onSelect={(date) => date && setFormData({ ...formData, validFrom: date })}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>

                        <div className="space-y-2">
                            <Label>Valid To *</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !formData.validTo && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {formData.validTo ? format(formData.validTo, "PPP") : "Pick a date"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={formData.validTo}
                                        onSelect={(date) => date && setFormData({ ...formData, validTo: date })}
                                        disabled={(date) => date < formData.validFrom}
                                        initialFocus
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    {/* Conditions */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Minimum Order Value (Optional)</Label>
                            <Input
                                type="number"
                                placeholder="0"
                                value={formData.minOrderValue || ""}
                                onChange={(e) => setFormData({ ...formData, minOrderValue: parseFloat(e.target.value) || 0 })}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Max Usage Per Patient (Optional)</Label>
                            <Input
                                type="number"
                                placeholder="Unlimited"
                                value={formData.maxUsagePerPatient || ""}
                                onChange={(e) => setFormData({ ...formData, maxUsagePerPatient: parseInt(e.target.value) || 0 })}
                            />
                        </div>
                    </div>

                    {/* Applicable Tests */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label>Applicable Tests</Label>
                            <div className="flex items-center gap-2">
                                <Label className="text-sm font-normal">Apply to All Tests</Label>
                                <Switch
                                    checked={formData.applyToAll}
                                    onCheckedChange={(checked) => setFormData({ ...formData, applyToAll: checked })}
                                />
                            </div>
                        </div>

                        {!formData.applyToAll && (
                            <div className="border rounded-lg p-4 space-y-3">
                                <Input
                                    placeholder="Search tests to add..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />

                                {searchQuery && filteredTests.length > 0 && (
                                    <div className="max-h-40 overflow-y-auto border rounded p-2 space-y-1">
                                        {filteredTests.slice(0, 10).map(test => (
                                            <div
                                                key={test.id}
                                                className="flex items-center justify-between p-2 hover:bg-muted rounded cursor-pointer"
                                                onClick={() => handleAddTest(test.id)}
                                            >
                                                <div>
                                                    <div className="font-medium text-sm">{test.name}</div>
                                                    <div className="text-xs text-muted-foreground">{test.code}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {selectedTestObjects.length > 0 ? (
                                    <div className="space-y-2">
                                        <div className="text-sm font-medium">Selected Tests ({selectedTestObjects.length})</div>
                                        {selectedTestObjects.map(test => (
                                            <div key={test.id} className="flex items-center justify-between p-2 bg-muted rounded">
                                                <span className="text-sm">{test.name}</span>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleRemoveTest(test.id)}
                                                >
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-sm text-muted-foreground text-center py-4">
                                        No tests selected. Search and click to add tests.
                                    </div>
                                )}
                            </div>
                        )}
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
                        {discount ? "Update" : "Create"} Discount
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
