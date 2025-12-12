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

interface EditLifestyleDialogProps {
    patientId: string
    data: any
    open?: boolean
    onOpenChange?: (open: boolean) => void
    onSuccess?: () => void
    trigger?: React.ReactNode
}

export function EditLifestyleDialog({ patientId, data, open: controlledOpen, onOpenChange, onSuccess, trigger }: EditLifestyleDialogProps) {
    const [internalOpen, setInternalOpen] = useState(false)
    const open = controlledOpen ?? internalOpen
    const setOpen = onOpenChange || setInternalOpen
    const [isSubmitting, setIsSubmitting] = useState(false)
    const router = useRouter()

    const [formData, setFormData] = useState({
        dietaryHabits: data?.dietaryHabits || "",
        exerciseFrequency: data?.exerciseFrequency || "",
        sleepDuration: data?.sleepDuration || "",
        smokingStatus: data?.smokingStatus || "",
        alcoholConsumption: data?.alcoholConsumption || "",
        stressLevel: data?.stressLevel || "",
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSubmitting(true)

        try {
            const response = await fetch(`/api/patients/${patientId}/lifestyle`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            })

            if (!response.ok) {
                throw new Error('Failed to update Lifestyle')
            }

            toast.success("Lifestyle updated successfully")
            setOpen(false)
            router.refresh()
            if (onSuccess) onSuccess()
        } catch (error) {
            toast.error("Failed to update Lifestyle")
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
                    <DialogTitle>Edit Lifestyle</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="dietaryHabits">Dietary Habits</Label>
                        <Select value={formData.dietaryHabits} onValueChange={(val) => setFormData({ ...formData, dietaryHabits: val })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select habits" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Healthy">Healthy</SelectItem>
                                <SelectItem value="Balanced">Balanced</SelectItem>
                                <SelectItem value="Unhealthy">Unhealthy</SelectItem>
                                <SelectItem value="Vegetarian">Vegetarian</SelectItem>
                                <SelectItem value="Vegan">Vegan</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="exerciseFrequency">Exercise Frequency</Label>
                        <Select value={formData.exerciseFrequency} onValueChange={(val) => setFormData({ ...formData, exerciseFrequency: val })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select frequency" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Sedentary">Sedentary</SelectItem>
                                <SelectItem value="Light">Light (1-2 times/week)</SelectItem>
                                <SelectItem value="Moderate">Moderate (3-4 times/week)</SelectItem>
                                <SelectItem value="Active">Active (5+ times/week)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="sleepDuration">Sleep Duration</Label>
                        <Select value={formData.sleepDuration} onValueChange={(val) => setFormData({ ...formData, sleepDuration: val })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select duration" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="< 6 hours">&lt; 6 hours</SelectItem>
                                <SelectItem value="6-8 hours">6-8 hours</SelectItem>
                                <SelectItem value="> 8 hours">&gt; 8 hours</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="smokingStatus">Smoking Status</Label>
                        <Select value={formData.smokingStatus} onValueChange={(val) => setFormData({ ...formData, smokingStatus: val })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Never">Never</SelectItem>
                                <SelectItem value="Former">Former</SelectItem>
                                <SelectItem value="Current">Current</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="alcoholConsumption">Alcohol Consumption</Label>
                        <Select value={formData.alcoholConsumption} onValueChange={(val) => setFormData({ ...formData, alcoholConsumption: val })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select consumption" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="None">None</SelectItem>
                                <SelectItem value="Occasional">Occasional</SelectItem>
                                <SelectItem value="Moderate">Moderate</SelectItem>
                                <SelectItem value="Heavy">Heavy</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="stressLevel">Stress Level</Label>
                        <Select value={formData.stressLevel} onValueChange={(val) => setFormData({ ...formData, stressLevel: val })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select level" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Low">Low</SelectItem>
                                <SelectItem value="Moderate">Moderate</SelectItem>
                                <SelectItem value="High">High</SelectItem>
                                <SelectItem value="Severe">Severe</SelectItem>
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
