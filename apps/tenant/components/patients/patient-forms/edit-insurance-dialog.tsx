"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Edit, Plus, Trash2, ArrowLeft } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { format } from "date-fns"

interface InsurancePolicy {
    id: string
    provider: string
    policyNumber: string
    groupNumber?: string | null
    planName?: string | null
    coverageType?: string | null
    startDate?: string | Date | null
    endDate?: string | Date | null
    isPrimary: boolean
    status: string
}

interface EditInsuranceDialogProps {
    patientId: string
    policies: InsurancePolicy[]
    open?: boolean
    onOpenChange?: (open: boolean) => void
    onSuccess?: () => void
    trigger?: React.ReactNode
}

export function EditInsuranceDialog({ patientId, policies, open: controlledOpen, onOpenChange, onSuccess, trigger }: EditInsuranceDialogProps) {
    const [internalOpen, setInternalOpen] = useState(false)
    const open = controlledOpen ?? internalOpen
    const setOpen = onOpenChange || setInternalOpen
    const [view, setView] = useState<'list' | 'form'>('list')
    const [editingPolicy, setEditingPolicy] = useState<InsurancePolicy | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const router = useRouter()

    const initialFormState = {
        provider: "",
        policyNumber: "",
        groupNumber: "",
        planName: "",
        coverageType: "",
        startDate: "",
        endDate: "",
        isPrimary: false,
        status: "active",
    }

    const [formData, setFormData] = useState(initialFormState)

    const handleEdit = (policy: InsurancePolicy) => {
        setEditingPolicy(policy)
        setFormData({
            provider: policy.provider,
            policyNumber: policy.policyNumber,
            groupNumber: policy.groupNumber || "",
            planName: policy.planName || "",
            coverageType: policy.coverageType || "",
            startDate: policy.startDate ? new Date(policy.startDate).toISOString().split('T')[0] : "",
            endDate: policy.endDate ? new Date(policy.endDate).toISOString().split('T')[0] : "",
            isPrimary: policy.isPrimary,
            status: policy.status,
        })
        setView('form')
    }

    const handleAdd = () => {
        setEditingPolicy(null)
        setFormData(initialFormState)
        setView('form')
    }

    const handleDelete = async (policyId: string) => {
        if (!confirm("Are you sure you want to delete this policy?")) return

        try {
            const response = await fetch(`/api/patients/${patientId}/insurance/${policyId}`, {
                method: 'DELETE',
            })

            if (!response.ok) throw new Error("Failed to delete policy")

            toast.success("Policy deleted successfully")
            router.refresh()
            if (onSuccess) onSuccess()
        } catch (error) {
            toast.error("Failed to delete policy")
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSubmitting(true)

        try {
            const url = editingPolicy
                ? `/api/patients/${patientId}/insurance/${editingPolicy.id}`
                : `/api/patients/${patientId}/insurance`

            const method = editingPolicy ? 'PUT' : 'POST'

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            })

            if (!response.ok) throw new Error("Failed to save policy")

            toast.success(`Policy ${editingPolicy ? 'updated' : 'added'} successfully`)
            setView('list')
            router.refresh()
            if (onSuccess) onSuccess()
        } catch (error) {
            toast.error("Failed to save policy")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(val: boolean) => {
            setOpen(val)
            if (!val) setView('list')
        }}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Insurance
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{view === 'list' ? 'Insurance Policies' : (editingPolicy ? 'Edit Policy' : 'Add Policy')}</DialogTitle>
                </DialogHeader>

                {view === 'list' ? (
                    <div className="space-y-4">
                        <div className="flex justify-end">
                            <Button onClick={handleAdd} size="sm">
                                <Plus className="h-4 w-4 mr-2" />
                                Add Policy
                            </Button>
                        </div>
                        <div className="space-y-2">
                            {policies.length === 0 ? (
                                <p className="text-center text-muted-foreground py-4">No insurance policies found.</p>
                            ) : (
                                policies.map((policy) => (
                                    <div key={policy.id} className="flex items-center justify-between p-3 border rounded-lg">
                                        <div>
                                            <div className="font-medium flex items-center gap-2">
                                                {policy.provider}
                                                {policy.isPrimary && <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">Primary</span>}
                                                <span className={`text-xs px-2 py-0.5 rounded-full ${policy.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                                    {policy.status}
                                                </span>
                                            </div>
                                            <div className="text-sm text-muted-foreground">
                                                Policy #: {policy.policyNumber}
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => handleEdit(policy)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleDelete(policy.id)}>
                                                <Trash2 className="h-4 w-4 text-red-500" />
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="provider">Provider *</Label>
                                <Input
                                    id="provider"
                                    required
                                    value={formData.provider}
                                    onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="policyNumber">Policy Number *</Label>
                                <Input
                                    id="policyNumber"
                                    required
                                    value={formData.policyNumber}
                                    onChange={(e) => setFormData({ ...formData, policyNumber: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="groupNumber">Group Number</Label>
                                <Input
                                    id="groupNumber"
                                    value={formData.groupNumber}
                                    onChange={(e) => setFormData({ ...formData, groupNumber: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="planName">Plan Name</Label>
                                <Input
                                    id="planName"
                                    value={formData.planName}
                                    onChange={(e) => setFormData({ ...formData, planName: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="coverageType">Coverage Type</Label>
                                <Select value={formData.coverageType} onValueChange={(val: string) => setFormData({ ...formData, coverageType: val })}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Medical">Medical</SelectItem>
                                        <SelectItem value="Dental">Dental</SelectItem>
                                        <SelectItem value="Vision">Vision</SelectItem>
                                        <SelectItem value="Prescription">Prescription</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="status">Status</Label>
                                <Select value={formData.status} onValueChange={(val: string) => setFormData({ ...formData, status: val })}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">Active</SelectItem>
                                        <SelectItem value="expired">Expired</SelectItem>
                                        <SelectItem value="terminated">Terminated</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="startDate">Start Date</Label>
                                <Input
                                    id="startDate"
                                    type="date"
                                    value={formData.startDate}
                                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="endDate">End Date</Label>
                                <Input
                                    id="endDate"
                                    type="date"
                                    value={formData.endDate}
                                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="isPrimary"
                                checked={formData.isPrimary}
                                onCheckedChange={(checked) => setFormData({ ...formData, isPrimary: checked as boolean })}
                            />
                            <Label htmlFor="isPrimary">Set as Primary Policy</Label>
                        </div>
                        <div className="flex justify-between pt-4">
                            <Button type="button" variant="ghost" onClick={() => setView('list')}>
                                <ArrowLeft className="h-4 w-4 mr-2" />
                                Back to List
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Saving..." : "Save Policy"}
                            </Button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    )
}
