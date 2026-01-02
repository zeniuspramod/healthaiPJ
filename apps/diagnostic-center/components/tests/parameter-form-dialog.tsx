"use client"

import { useState, useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@healthai/ui"
import { Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch, Textarea } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Plus, Trash2 } from "lucide-react"
import { useToast } from "@healthai/ui"

interface ReferenceRange {
    id?: string
    gender?: 'male' | 'female' | null
    ageMin?: number
    ageMax?: number
    minValue?: number
    maxValue?: number
    textValue?: string
    interpretation?: string
}

interface ParameterFormData {
    code: string
    name: string
    displayOrder: number
    dataType: 'numeric' | 'text' | 'boolean' | 'select'
    unit?: string
    minValue?: number
    maxValue?: number
    decimalPlaces: number
    allowedValues?: string[]
    groupName?: string
    isMandatory: boolean
    isCritical: boolean
}

interface ParameterFormDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    testId: string
    parameter?: any
    onSave: () => void
}

export function ParameterFormDialog({ open, onOpenChange, testId, parameter, onSave }: ParameterFormDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState<ParameterFormData>({
        code: '',
        name: '',
        displayOrder: 0,
        dataType: 'numeric',
        decimalPlaces: 2,
        isMandatory: true,
        isCritical: false
    })
    const [ranges, setRanges] = useState<ReferenceRange[]>([])
    const [allowedValuesText, setAllowedValuesText] = useState('')
    const { toast } = useToast()

    useEffect(() => {
        if (parameter) {
            setFormData({
                code: parameter.code || '',
                name: parameter.name || '',
                displayOrder: parameter.displayOrder || 0,
                dataType: parameter.dataType || 'numeric',
                unit: parameter.unit,
                minValue: parameter.minValue,
                maxValue: parameter.maxValue,
                decimalPlaces: parameter.decimalPlaces || 2,
                allowedValues: parameter.allowedValues ? JSON.parse(parameter.allowedValues) : undefined,
                groupName: parameter.groupName,
                isMandatory: parameter.isMandatory ?? true,
                isCritical: parameter.isCritical || false
            })
            setRanges(parameter.referenceRanges || [])
            if (parameter.allowedValues) {
                setAllowedValuesText(JSON.parse(parameter.allowedValues).join(', '))
            }
        } else {
            setFormData({
                code: '',
                name: '',
                displayOrder: 0,
                dataType: 'numeric',
                decimalPlaces: 2,
                isMandatory: true,
                isCritical: false
            })
            setRanges([])
            setAllowedValuesText('')
        }
    }, [parameter, open])

    const handleSubmit = async () => {
        if (!formData.code || !formData.name) {
            toast({ title: 'Validation Error', description: 'Code and Name are required', variant: 'destructive' })
            return
        }

        setLoading(true)
        try {
            const payload = {
                ...formData,
                allowedValues: formData.dataType === 'select' && allowedValuesText
                    ? allowedValuesText.split(',').map(v => v.trim()).filter(Boolean)
                    : undefined
            }

            const url = parameter
                ? `/api/tests/${testId}/parameters/${parameter.id}`
                : `/api/tests/${testId}/parameters`
            const method = parameter ? 'PATCH' : 'POST'

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })

            if (res.ok) {
                const savedParam = await res.json()

                // Save reference ranges
                for (const range of ranges) {
                    if (!range.id) {
                        await fetch(`/api/tests/${testId}/parameters/${savedParam.id}/ranges`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(range)
                        })
                    }
                }

                toast({ title: 'Success', description: `Parameter ${parameter ? 'updated' : 'created'}` })
                onSave()
                onOpenChange(false)
            }
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to save parameter', variant: 'destructive' })
        } finally {
            setLoading(false)
        }
    }

    const addRange = () => {
        setRanges([...ranges, { gender: null }])
    }

    const updateRange = (index: number, field: keyof ReferenceRange, value: any) => {
        const updated = [...ranges]
        updated[index] = { ...updated[index], [field]: value }
        setRanges(updated)
    }

    const removeRange = (index: number) => {
        setRanges(ranges.filter((_, i) => i !== index))
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{parameter ? 'Edit Parameter' : 'Add Parameter'}</DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="basic">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="basic">Basic Info</TabsTrigger>
                        <TabsTrigger value="ranges">Reference Ranges</TabsTrigger>
                    </TabsList>

                    <TabsContent value="basic" className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Parameter Code *</Label>
                                <Input
                                    placeholder="e.g., HGB, WBC"
                                    value={formData.code}
                                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Parameter Name *</Label>
                                <Input
                                    placeholder="e.g., Hemoglobin"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label>Data Type</Label>
                                <Select value={formData.dataType} onValueChange={(value: any) => setFormData({ ...formData, dataType: value })}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="numeric">Numeric</SelectItem>
                                        <SelectItem value="text">Text</SelectItem>
                                        <SelectItem value="boolean">Boolean</SelectItem>
                                        <SelectItem value="select">Select</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Unit</Label>
                                <Input
                                    placeholder="e.g., g/dL, mg/dL"
                                    value={formData.unit || ''}
                                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Group Name</Label>
                                <Input
                                    placeholder="e.g., CBC, Lipid Panel"
                                    value={formData.groupName || ''}
                                    onChange={(e) => setFormData({ ...formData, groupName: e.target.value })}
                                />
                            </div>
                        </div>

                        {formData.dataType === 'numeric' && (
                            <div className="grid grid-cols-3 gap-4">
                                <div className="space-y-2">
                                    <Label>Min Value</Label>
                                    <Input
                                        type="number"
                                        placeholder="0"
                                        value={formData.minValue || ''}
                                        onChange={(e) => setFormData({ ...formData, minValue: parseFloat(e.target.value) })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Max Value</Label>
                                    <Input
                                        type="number"
                                        placeholder="100"
                                        value={formData.maxValue || ''}
                                        onChange={(e) => setFormData({ ...formData, maxValue: parseFloat(e.target.value) })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Decimal Places</Label>
                                    <Input
                                        type="number"
                                        value={formData.decimalPlaces}
                                        onChange={(e) => setFormData({ ...formData, decimalPlaces: parseInt(e.target.value) })}
                                    />
                                </div>
                            </div>
                        )}

                        {formData.dataType === 'select' && (
                            <div className="space-y-2">
                                <Label>Allowed Values (comma-separated)</Label>
                                <Input
                                    placeholder="e.g., Positive, Negative, Indeterminate"
                                    value={allowedValuesText}
                                    onChange={(e) => setAllowedValuesText(e.target.value)}
                                />
                            </div>
                        )}

                        <div className="flex items-center justify-between">
                            <Label>Mandatory Parameter</Label>
                            <Switch
                                checked={formData.isMandatory}
                                onCheckedChange={(checked) => setFormData({ ...formData, isMandatory: checked })}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <Label>Critical Parameter</Label>
                            <Switch
                                checked={formData.isCritical}
                                onCheckedChange={(checked) => setFormData({ ...formData, isCritical: checked })}
                            />
                        </div>
                    </TabsContent>

                    <TabsContent value="ranges" className="space-y-4">
                        <div className="flex items-center justify-between">
                            <p className="text-sm text-muted-foreground">Define age/gender-specific reference ranges</p>
                            <Button onClick={addRange} size="sm" variant="outline">
                                <Plus className="h-4 w-4 mr-2" />
                                Add Range
                            </Button>
                        </div>

                        {ranges.length === 0 ? (
                            <div className="border-2 border-dashed rounded-lg p-6 text-center text-muted-foreground">
                                No reference ranges defined. Click "Add Range" to create one.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {ranges.map((range, index) => (
                                    <div key={index} className="border rounded-lg p-4 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="font-medium text-sm">Range {index + 1}</span>
                                            <Button variant="ghost" size="icon" onClick={() => removeRange(index)}>
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </div>

                                        <div className="grid grid-cols-3 gap-3">
                                            <div className="space-y-2">
                                                <Label className="text-xs">Gender</Label>
                                                <Select
                                                    value={range.gender || 'both'}
                                                    onValueChange={(value) => updateRange(index, 'gender', value === 'both' ? null : value)}
                                                >
                                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="both">Both</SelectItem>
                                                        <SelectItem value="male">Male</SelectItem>
                                                        <SelectItem value="female">Female</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs">Age Min (years)</Label>
                                                <Input
                                                    type="number"
                                                    placeholder="0"
                                                    value={range.ageMin || ''}
                                                    onChange={(e) => updateRange(index, 'ageMin', parseInt(e.target.value))}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs">Age Max (years)</Label>
                                                <Input
                                                    type="number"
                                                    placeholder="120"
                                                    value={range.ageMax || ''}
                                                    onChange={(e) => updateRange(index, 'ageMax', parseInt(e.target.value))}
                                                />
                                            </div>
                                        </div>

                                        {formData.dataType === 'numeric' ? (
                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="space-y-2">
                                                    <Label className="text-xs">Min Value</Label>
                                                    <Input
                                                        type="number"
                                                        value={range.minValue || ''}
                                                        onChange={(e) => updateRange(index, 'minValue', parseFloat(e.target.value))}
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label className="text-xs">Max Value</Label>
                                                    <Input
                                                        type="number"
                                                        value={range.maxValue || ''}
                                                        onChange={(e) => updateRange(index, 'maxValue', parseFloat(e.target.value))}
                                                    />
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="space-y-2">
                                                <Label className="text-xs">Text Value</Label>
                                                <Input
                                                    value={range.textValue || ''}
                                                    onChange={(e) => updateRange(index, 'textValue', e.target.value)}
                                                />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </TabsContent>
                </Tabs>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={loading}>
                        {loading ? 'Saving...' : parameter ? 'Update' : 'Create'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
