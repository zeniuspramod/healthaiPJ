"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Edit } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

interface EditSDOHDialogProps {
    patientId: string
    data: any
    open?: boolean
    onOpenChange?: (open: boolean) => void
    onSuccess?: () => void
    trigger?: React.ReactNode
}

export function EditSDOHDialog({ patientId, data, open: controlledOpen, onOpenChange, onSuccess, trigger }: EditSDOHDialogProps) {
    const [internalOpen, setInternalOpen] = useState(false)
    const open = controlledOpen ?? internalOpen
    const setOpen = onOpenChange || setInternalOpen
    const [isSubmitting, setIsSubmitting] = useState(false)
    const router = useRouter()

    const [formData, setFormData] = useState({
        housingStatus: data?.housingStatus || "",
        financialStability: data?.financialStability || "",
        transportationAccess: data?.transportationAccess || "",
        foodSecurity: data?.foodSecurity || "",
        socialSupport: data?.socialSupport || "",
        educationLevel: data?.educationLevel || "",
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSubmitting(true)

        try {
            const response = await fetch(`/api/patients/${patientId}/sdoh`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            })

            if (!response.ok) {
                throw new Error('Failed to update SDOH')
            }

            toast.success("Social Determinants updated successfully")
            setOpen(false)
            router.refresh()
            if (onSuccess) onSuccess()
        } catch (error) {
            toast.error("Failed to update Social Determinants")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Edit Social Determinants</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="housingStatus">Housing Status</Label>
                        <Select value={formData.housingStatus} onValueChange={(val) => setFormData({ ...formData, housingStatus: val })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Stable">Stable</SelectItem>
                                <SelectItem value="Unstable">Unstable</SelectItem>
                                <SelectItem value="Homeless">Homeless</SelectItem>
                                <SelectItem value="At Risk">At Risk</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="financialStability">Financial Stability</Label>
                        <Select value={formData.financialStability} onValueChange={(val) => setFormData({ ...formData, financialStability: val })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Stable">Stable</SelectItem>
                                <SelectItem value="Unstable">Unstable</SelectItem>
                                <SelectItem value="Dependent">Dependent</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="transportationAccess">Transportation Access</Label>
                        <Select value={formData.transportationAccess} onValueChange={(val) => setFormData({ ...formData, transportationAccess: val })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select access" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Reliable">Reliable</SelectItem>
                                <SelectItem value="Unreliable">Unreliable</SelectItem>
                                <SelectItem value="None">None</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="foodSecurity">Food Security</Label>
                        <Select value={formData.foodSecurity} onValueChange={(val) => setFormData({ ...formData, foodSecurity: val })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select security" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Secure">Secure</SelectItem>
                                <SelectItem value="Insecure">Insecure</SelectItem>
                                <SelectItem value="At Risk">At Risk</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="socialSupport">Social Support</Label>
                        <Select value={formData.socialSupport} onValueChange={(val) => setFormData({ ...formData, socialSupport: val })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select support" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Strong">Strong</SelectItem>
                                <SelectItem value="Moderate">Moderate</SelectItem>
                                <SelectItem value="Weak">Weak</SelectItem>
                                <SelectItem value="None">None</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="educationLevel">Education Level</Label>
                        <Select value={formData.educationLevel} onValueChange={(val) => setFormData({ ...formData, educationLevel: val })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select level" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="High School">High School</SelectItem>
                                <SelectItem value="Associate Degree">Associate Degree</SelectItem>
                                <SelectItem value="Bachelor's Degree">Bachelor's Degree</SelectItem>
                                <SelectItem value="Master's Degree">Master's Degree</SelectItem>
                                <SelectItem value="Doctorate">Doctorate</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex justify-end space-x-2 pt-4">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? "Saving..." : "Save Changes"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
