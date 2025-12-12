import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Trash2 } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"

interface InsuranceFormProps {
    formData: any
    setFormData: (data: any) => void
}

export function InsuranceForm({ formData, setFormData }: InsuranceFormProps) {
    const addPolicy = () => {
        setFormData({
            ...formData,
            insurancePolicies: [
                ...(formData.insurancePolicies || []),
                {
                    provider: "",
                    policyNumber: "",
                    groupNumber: "",
                    planName: "",
                    coverageType: "medical",
                    isPrimary: (formData.insurancePolicies || []).length === 0,
                    status: "active"
                }
            ]
        })
    }

    const removePolicy = (index: number) => {
        const newPolicies = [...(formData.insurancePolicies || [])]
        newPolicies.splice(index, 1)
        setFormData({ ...formData, insurancePolicies: newPolicies })
    }

    const updatePolicy = (index: number, field: string, value: any) => {
        const newPolicies = [...(formData.insurancePolicies || [])]
        newPolicies[index] = { ...newPolicies[index], [field]: value }
        setFormData({ ...formData, insurancePolicies: newPolicies })
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="font-semibold text-[#1E3A5F]">Insurance Policies</h3>
                <Button type="button" variant="outline" size="sm" onClick={addPolicy}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Policy
                </Button>
            </div>

            {(formData.insurancePolicies || []).length === 0 && (
                <div className="text-center py-8 text-gray-500 border-2 border-dashed rounded-lg">
                    No insurance policies added. Click "Add Policy" to add one.
                </div>
            )}

            <div className="space-y-4">
                {(formData.insurancePolicies || []).map((policy: any, index: number) => (
                    <div key={index} className="p-4 border rounded-lg bg-gray-50 relative">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2 text-red-500 hover:text-red-700 hover:bg-red-50"
                            onClick={() => removePolicy(index)}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>

                        <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className="space-y-2">
                                <Label>Provider Name *</Label>
                                <Input
                                    value={policy.provider}
                                    onChange={(e) => updatePolicy(index, "provider", e.target.value)}
                                    placeholder="e.g. Blue Cross"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Policy Number *</Label>
                                <Input
                                    value={policy.policyNumber}
                                    onChange={(e) => updatePolicy(index, "policyNumber", e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className="space-y-2">
                                <Label>Group Number</Label>
                                <Input
                                    value={policy.groupNumber}
                                    onChange={(e) => updatePolicy(index, "groupNumber", e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Plan Name</Label>
                                <Input
                                    value={policy.planName}
                                    onChange={(e) => updatePolicy(index, "planName", e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-4">
                            <div className="space-y-2">
                                <Label>Coverage Type</Label>
                                <Select
                                    value={policy.coverageType}
                                    onValueChange={(value) => updatePolicy(index, "coverageType", value)}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="medical">Medical</SelectItem>
                                        <SelectItem value="dental">Dental</SelectItem>
                                        <SelectItem value="vision">Vision</SelectItem>
                                        <SelectItem value="drug">Prescription</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Start Date</Label>
                                <Input
                                    type="date"
                                    value={policy.startDate}
                                    onChange={(e) => updatePolicy(index, "startDate", e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>End Date</Label>
                                <Input
                                    type="date"
                                    value={policy.endDate}
                                    onChange={(e) => updatePolicy(index, "endDate", e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id={`primary-${index}`}
                                checked={policy.isPrimary}
                                onCheckedChange={(checked) => updatePolicy(index, "isPrimary", checked)}
                            />
                            <Label htmlFor={`primary-${index}`}>Primary Insurance</Label>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
