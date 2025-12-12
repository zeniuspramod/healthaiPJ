import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Trash2 } from "lucide-react"

interface MedicalHistoryFormProps {
    formData: any
    setFormData: (data: any) => void
}

export function MedicalHistoryForm({ formData, setFormData }: MedicalHistoryFormProps) {
    const addCondition = () => {
        setFormData({
            ...formData,
            conditions: [
                ...(formData.conditions || []),
                { name: "", status: "active", diagnosedDate: "", notes: "" }
            ]
        })
    }

    const removeCondition = (index: number) => {
        const newConditions = [...(formData.conditions || [])]
        newConditions.splice(index, 1)
        setFormData({ ...formData, conditions: newConditions })
    }

    const updateCondition = (index: number, field: string, value: string) => {
        const newConditions = [...(formData.conditions || [])]
        newConditions[index] = { ...newConditions[index], [field]: value }
        setFormData({ ...formData, conditions: newConditions })
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="font-semibold text-[#1E3A5F]">Medical Conditions</h3>
                <Button type="button" variant="outline" size="sm" onClick={addCondition}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Condition
                </Button>
            </div>

            {(formData.conditions || []).length === 0 && (
                <div className="text-center py-8 text-gray-500 border-2 border-dashed rounded-lg">
                    No conditions added yet. Click "Add Condition" to start.
                </div>
            )}

            <div className="space-y-4">
                {(formData.conditions || []).map((condition: any, index: number) => (
                    <div key={index} className="p-4 border rounded-lg bg-gray-50 relative">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2 text-red-500 hover:text-red-700 hover:bg-red-50"
                            onClick={() => removeCondition(index)}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>

                        <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className="space-y-2">
                                <Label>Condition Name *</Label>
                                <Input
                                    value={condition.name}
                                    onChange={(e) => updateCondition(index, "name", e.target.value)}
                                    placeholder="e.g. Hypertension"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Status</Label>
                                <Select
                                    value={condition.status}
                                    onValueChange={(value) => updateCondition(index, "status", value)}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">Active</SelectItem>
                                        <SelectItem value="resolved">Resolved</SelectItem>
                                        <SelectItem value="remission">Remission</SelectItem>
                                        <SelectItem value="recurring">Recurring</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Diagnosed Date</Label>
                                <Input
                                    type="date"
                                    value={condition.diagnosedDate}
                                    onChange={(e) => updateCondition(index, "diagnosedDate", e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Notes</Label>
                                <Input
                                    value={condition.notes}
                                    onChange={(e) => updateCondition(index, "notes", e.target.value)}
                                    placeholder="Additional notes..."
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>


            <div className="space-y-6 pt-6 border-t">
                <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-[#1E3A5F]">Family History</h3>
                    <Button type="button" variant="outline" size="sm" onClick={() => {
                        setFormData({
                            ...formData,
                            familyHistory: [
                                ...(formData.familyHistory || []),
                                { relative: "", condition: "", notes: "" }
                            ]
                        })
                    }}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add History
                    </Button>
                </div>

                {(formData.familyHistory || []).length === 0 && (
                    <div className="text-center py-8 text-gray-500 border-2 border-dashed rounded-lg">
                        No family history recorded.
                    </div>
                )}

                <div className="space-y-4">
                    {(formData.familyHistory || []).map((item: any, index: number) => (
                        <div key={index} className="p-4 border rounded-lg bg-gray-50 relative">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="absolute top-2 right-2 text-red-500 hover:text-red-700 hover:bg-red-50"
                                onClick={() => {
                                    const newHistory = [...(formData.familyHistory || [])]
                                    newHistory.splice(index, 1)
                                    setFormData({ ...formData, familyHistory: newHistory })
                                }}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>

                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div className="space-y-2">
                                    <Label>Relative *</Label>
                                    <Select
                                        value={item.relative}
                                        onValueChange={(value) => {
                                            const newHistory = [...(formData.familyHistory || [])]
                                            newHistory[index] = { ...newHistory[index], relative: value }
                                            setFormData({ ...formData, familyHistory: newHistory })
                                        }}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select relative" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Father">Father</SelectItem>
                                            <SelectItem value="Mother">Mother</SelectItem>
                                            <SelectItem value="Sibling">Sibling</SelectItem>
                                            <SelectItem value="Grandparent">Grandparent</SelectItem>
                                            <SelectItem value="Other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Condition *</Label>
                                    <Input
                                        value={item.condition}
                                        onChange={(e) => {
                                            const newHistory = [...(formData.familyHistory || [])]
                                            newHistory[index] = { ...newHistory[index], condition: e.target.value }
                                            setFormData({ ...formData, familyHistory: newHistory })
                                        }}
                                        placeholder="e.g. Diabetes, Heart Disease"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Notes</Label>
                                <Input
                                    value={item.notes}
                                    onChange={(e) => {
                                        const newHistory = [...(formData.familyHistory || [])]
                                        newHistory[index] = { ...newHistory[index], notes: e.target.value }
                                        setFormData({ ...formData, familyHistory: newHistory })
                                    }}
                                    placeholder="Additional details..."
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div >
    )
}
