import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Trash2 } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"

interface ConsentFormProps {
    formData: any
    setFormData: (data: any) => void
}

export function ConsentForm({ formData, setFormData }: ConsentFormProps) {
    const addConsent = () => {
        setFormData({
            ...formData,
            consents: [
                ...(formData.consents || []),
                {
                    type: "treatment",
                    title: "General Treatment Consent",
                    description: "Consent for general medical treatment and procedures.",
                    status: "granted",
                    grantedDate: new Date().toISOString().split('T')[0]
                }
            ]
        })
    }

    const removeConsent = (index: number) => {
        const newConsents = [...(formData.consents || [])]
        newConsents.splice(index, 1)
        setFormData({ ...formData, consents: newConsents })
    }

    const updateConsent = (index: number, field: string, value: any) => {
        const newConsents = [...(formData.consents || [])]
        newConsents[index] = { ...newConsents[index], [field]: value }
        setFormData({ ...formData, consents: newConsents })
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="font-semibold text-[#1E3A5F]">Consent Management</h3>
                <Button type="button" variant="outline" size="sm" onClick={addConsent}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Consent
                </Button>
            </div>

            {(formData.consents || []).length === 0 && (
                <div className="text-center py-8 text-gray-500 border-2 border-dashed rounded-lg">
                    No consents recorded. Click "Add Consent" to record patient consents.
                </div>
            )}

            <div className="space-y-4">
                {(formData.consents || []).map((consent: any, index: number) => (
                    <div key={index} className="p-4 border rounded-lg bg-gray-50 relative">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2 text-red-500 hover:text-red-700 hover:bg-red-50"
                            onClick={() => removeConsent(index)}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>

                        <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className="space-y-2">
                                <Label>Consent Title *</Label>
                                <Input
                                    value={consent.title}
                                    onChange={(e) => updateConsent(index, "title", e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Type</Label>
                                <Select
                                    value={consent.type}
                                    onValueChange={(value) => updateConsent(index, "type", value)}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="treatment">Treatment</SelectItem>
                                        <SelectItem value="hipaa">HIPAA / Privacy</SelectItem>
                                        <SelectItem value="photo">Photography</SelectItem>
                                        <SelectItem value="research">Research</SelectItem>
                                        <SelectItem value="telehealth">Telehealth</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2 mb-4">
                            <Label>Description</Label>
                            <Input
                                value={consent.description}
                                onChange={(e) => updateConsent(index, "description", e.target.value)}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Status</Label>
                                <Select
                                    value={consent.status}
                                    onValueChange={(value) => updateConsent(index, "status", value)}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="granted">Granted</SelectItem>
                                        <SelectItem value="revoked">Revoked</SelectItem>
                                        <SelectItem value="expired">Expired</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Date Granted</Label>
                                <Input
                                    type="date"
                                    value={consent.grantedDate}
                                    onChange={(e) => updateConsent(index, "grantedDate", e.target.value)}
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
