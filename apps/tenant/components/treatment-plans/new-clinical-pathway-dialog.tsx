"use client"

import { useState } from "react"
import { Button } from "@healthai/ui"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Plus, Loader2, X } from "lucide-react"

interface NewClinicalPathwayDialogProps {
    trigger?: React.ReactNode
    onPathwayCreated?: () => void
}

export function NewClinicalPathwayDialog({ trigger, onPathwayCreated }: NewClinicalPathwayDialogProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        name: "",
        specialty: "",
        description: "",
        status: "active",
        steps: [] as Array<{ title: string; description: string; duration: number; required: boolean }>,
        outcomes: [] as Array<string>,
    })
    const [currentStep, setCurrentStep] = useState({
        title: "",
        description: "",
        duration: 30,
        required: true,
    })
    const [currentOutcome, setCurrentOutcome] = useState("")


    const specialties = [
        "Cardiology",
        "Neurology",
        "Oncology",
        "Orthopedics",
        "Pediatrics",
        "Internal Medicine",
        "Surgery",
        "Emergency Medicine",
        "Psychiatry",
        "Dermatology",
        "Ophthalmology",
        "ENT",
        "Gynecology",
        "Urology",
        "Radiology",
        "Other"
    ]

    const handleAddStep = () => {
        if (currentStep.title.trim() && currentStep.description.trim()) {
            setFormData(prev => ({
                ...prev,
                steps: [...prev.steps, { ...currentStep }]
            }))
            setCurrentStep({
                title: "",
                description: "",
                duration: 30,
                required: true,
            })
        }
    }

    const handleRemoveStep = (index: number) => {
        setFormData(prev => ({
            ...prev,
            steps: prev.steps.filter((_, i) => i !== index)
        }))
    }

    const handleAddOutcome = () => {
        if (currentOutcome.trim()) {
            setFormData(prev => ({
                ...prev,
                outcomes: [...prev.outcomes, currentOutcome.trim()]
            }))
            setCurrentOutcome("")
        }
    }

    const handleRemoveOutcome = (index: number) => {
        setFormData(prev => ({
            ...prev,
            outcomes: prev.outcomes.filter((_, i) => i !== index)
        }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!formData.name || !formData.specialty || !formData.description || formData.steps.length === 0) {
            return
        }

        try {
            setLoading(true)

            const response = await fetch('/api/clinical/pathways', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            })

            if (!response.ok) {
                throw new Error('Failed to create clinical pathway')
            }

            setOpen(false)
            setFormData({
                name: "",
                specialty: "",
                description: "",
                status: "active",
                steps: [],
                outcomes: [],
            })

            // Notify parent component to refresh data
            onPathwayCreated?.()

        } catch (error) {
            console.error('Error creating clinical pathway:', error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white">
                        <Plus className="mr-2 h-4 w-4" />
                        New Clinical Pathway
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Create New Clinical Pathway</DialogTitle>
                    <DialogDescription>
                        Define a standardized clinical pathway with steps and expected outcomes for patient care.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Pathway Name *</Label>
                            <Input
                                id="name"
                                placeholder="e.g., Acute Coronary Syndrome Management"
                                value={formData.name}
                                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="specialty">Specialty *</Label>
                            <Select
                                value={formData.specialty}
                                onValueChange={(value) => setFormData(prev => ({ ...prev, specialty: value }))}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select specialty" />
                                </SelectTrigger>
                                <SelectContent>
                                    {specialties.map((specialty) => (
                                        <SelectItem key={specialty} value={specialty}>
                                            {specialty}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Description *</Label>
                        <Textarea
                            id="description"
                            placeholder="Describe the clinical pathway and its purpose"
                            value={formData.description}
                            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                            rows={3}
                        />
                    </div>

                    <div className="space-y-4">
                        <Label>Pathway Steps *</Label>

                        <div className="space-y-3 p-4 border rounded-lg bg-secondary/20">
                            <div className="grid grid-cols-2 gap-3">
                                <Input
                                    placeholder="Step title"
                                    value={currentStep.title}
                                    onChange={(e) => setCurrentStep(prev => ({ ...prev, title: e.target.value }))}
                                />
                                <div className="flex gap-2">
                                    <Input
                                        type="number"
                                        placeholder="Duration (min)"
                                        value={currentStep.duration}
                                        onChange={(e) => setCurrentStep(prev => ({ ...prev, duration: parseInt(e.target.value) || 30 }))}
                                        className="w-32"
                                    />
                                    <Button
                                        type="button"
                                        onClick={handleAddStep}
                                        size="sm"
                                        variant="outline"
                                    >
                                        Add Step
                                    </Button>
                                </div>
                            </div>

                            <Textarea
                                placeholder="Step description"
                                value={currentStep.description}
                                onChange={(e) => setCurrentStep(prev => ({ ...prev, description: e.target.value }))}
                                rows={2}
                            />

                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    id="required"
                                    checked={currentStep.required}
                                    onChange={(e) => setCurrentStep(prev => ({ ...prev, required: e.target.checked }))}
                                />
                                <Label htmlFor="required" className="text-sm">Required step</Label>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-sm font-medium">Added Steps ({formData.steps.length})</Label>
                            {formData.steps.map((step, index) => (
                                <div key={index} className="flex items-center gap-3 p-3 bg-secondary rounded-md">
                                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-medium flex-shrink-0">
                                        {index + 1}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium">{step.title}</span>
                                            {step.required && <Badge variant="outline" className="text-xs">Required</Badge>}
                                        </div>
                                        <p className="text-sm text-muted-foreground">{step.description}</p>
                                        <p className="text-xs text-muted-foreground">Duration: {step.duration} minutes</p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleRemoveStep(index)}
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <Label>Expected Outcomes</Label>

                        <div className="flex gap-2">
                            <Input
                                placeholder="Enter expected outcome"
                                value={currentOutcome}
                                onChange={(e) => setCurrentOutcome(e.target.value)}
                                className="flex-1"
                            />
                            <Button type="button" onClick={handleAddOutcome} variant="outline">
                                Add Outcome
                            </Button>
                        </div>

                        <div className="space-y-2">
                            {formData.outcomes.map((outcome, index) => (
                                <div key={index} className="flex items-center gap-2 p-2 bg-secondary rounded-md">
                                    <span className="flex-1">{outcome}</span>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleRemoveOutcome(index)}
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white">
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Clinical Pathway
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}