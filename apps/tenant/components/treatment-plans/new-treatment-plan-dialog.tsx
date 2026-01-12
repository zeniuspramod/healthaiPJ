"use client"

import { useState, useEffect } from "react"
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import {
    Plus,
    Loader2,
    X,
    Upload,
    CheckCircle2,
    AlertCircle,
    Users,
    Pill,
    FileText,
    Target,
    ChevronLeft,
    ChevronRight,
    Activity
} from "lucide-react"
import { toast } from "sonner"

interface NewTreatmentPlanDialogProps {
    patients: Array<{
        id: string
        firstName: string
        lastName: string
        mrn: string
    }>
    doctors: Array<{
        id: string
        firstName: string
        lastName: string
    }>
    medications?: Array<{
        id: string
        name: string
        dosageForm: string
    }>
    onPlanCreated?: () => void
}

interface TreatmentPlanFormData {
    // Basic Info
    patientId: string
    doctorId: string
    diagnosis: string
    diagnosisCodes: string[]
    startDate: string
    endDate: string
    status: string
    priority: string
    notes: string
    reviewDate: string
    consentObtained: boolean
    estimatedCost: string
    billingCodes: string[]

    // Goals
    goals: Array<{
        description: string
        targetDate: string
    }>

    // Interventions
    interventions: Array<{
        type: string
        description: string
        frequency: string
        duration: string
        assignedTo?: string
    }>

    // Medications
    medications: Array<{
        medicationId: string
        medicationName: string
        dosage: string
        frequency: string
        startDate: string
        endDate?: string
        indication: string
    }>

    // Care Team
    careTeam: Array<{
        userId: string
        name: string
        role: string
        specialization?: string
    }>

    // Attachments
    attachments: Array<{
        name: string
        file: File
        fileType: string
    }>

    // Recurring Tasks
    recurringTasks: Array<{
        title: string
        description: string
        frequency: string
        nextDue: string
        assignedTo?: string
    }>
}

const TREATMENT_PLAN_TEMPLATES = [
    {
        id: "diabetes-management",
        name: "Diabetes Management",
        diagnosis: "Type 2 Diabetes Mellitus",
        diagnosisCodes: ["E11.9"],
        goals: [
            { description: "Achieve HbA1c < 7.0%", targetDate: "" },
            { description: "Maintain blood glucose 80-180 mg/dL", targetDate: "" }
        ],
        interventions: [
            { type: "monitoring", description: "Daily blood glucose monitoring", frequency: "Daily", duration: "Ongoing" },
            { type: "lifestyle", description: "Dietary counseling", frequency: "Weekly", duration: "3 months" }
        ]
    },
    {
        id: "hypertension",
        name: "Hypertension Management",
        diagnosis: "Essential Hypertension",
        diagnosisCodes: ["I10"],
        goals: [
            { description: "Blood pressure < 130/80 mmHg", targetDate: "" },
            { description: "Lifestyle modifications implemented", targetDate: "" }
        ],
        interventions: [
            { type: "monitoring", description: "Blood pressure monitoring", frequency: "Weekly", duration: "Ongoing" },
            { type: "lifestyle", description: "Exercise program", frequency: "3x weekly", duration: "3 months" }
        ]
    }
]

export function NewTreatmentPlanDialog({ patients, doctors, medications = [], onPlanCreated }: NewTreatmentPlanDialogProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [currentStep, setCurrentStep] = useState(0)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [submitting, setSubmitting] = useState(false) // Additional safeguard against double submission

    const [formData, setFormData] = useState<TreatmentPlanFormData>({
        patientId: "",
        doctorId: "",
        diagnosis: "",
        diagnosisCodes: [],
        startDate: new Date().toISOString().split('T')[0],
        endDate: "",
        status: "active",
        priority: "medium",
        notes: "",
        reviewDate: "",
        consentObtained: false,
        estimatedCost: "",
        billingCodes: [],
        goals: [],
        interventions: [],
        medications: [],
        careTeam: [],
        attachments: [],
        recurringTasks: [],
    })

    // Temporary state for form inputs
    const [currentGoal, setCurrentGoal] = useState({ description: "", targetDate: "" })
    const [currentIntervention, setCurrentIntervention] = useState({
        type: "procedure",
        description: "",
        frequency: "",
        duration: "",
        assignedTo: ""
    })
    const [currentMedication, setCurrentMedication] = useState({
        medicationId: "",
        medicationName: "",
        dosage: "",
        frequency: "",
        startDate: new Date().toISOString().split('T')[0],
        endDate: "",
        indication: ""
    })
    const [currentCareTeamMember, setCurrentCareTeamMember] = useState({
        userId: "",
        name: "",
        role: "",
        specialization: ""
    })
    const [currentRecurringTask, setCurrentRecurringTask] = useState({
        title: "",
        description: "",
        frequency: "weekly",
        nextDue: "",
        assignedTo: ""
    })
    const [selectedTemplate, setSelectedTemplate] = useState("")
    const [availableMedications, setAvailableMedications] = useState<Array<{
        id: string
        name: string
        dosageForm: string
    }>>(medications)

    const steps = [
        { id: "basic", title: "Basic Information", icon: FileText },
        { id: "goals", title: "Treatment Goals", icon: Target },
        { id: "interventions", title: "Interventions", icon: Activity },
        { id: "medications", title: "Medications", icon: Pill },
        { id: "care-team", title: "Care Team", icon: Users },
        { id: "attachments", title: "Attachments", icon: Upload },
        { id: "review", title: "Review & Submit", icon: CheckCircle2 },
    ]

    // Reset form to initial clean state
    const resetForm = () => {
        setFormData({
            patientId: "",
            doctorId: "",
            diagnosis: "",
            diagnosisCodes: [],
            startDate: new Date().toISOString().split('T')[0],
            endDate: "",
            status: "active",
            priority: "medium",
            notes: "",
            reviewDate: "",
            consentObtained: false,
            estimatedCost: "",
            billingCodes: [],
            goals: [],
            interventions: [],
            medications: [],
            careTeam: [],
            attachments: [],
            recurringTasks: [],
        })
        setCurrentStep(0)
        setErrors({})
        setLoading(false)
        setSubmitting(false)
        setSelectedTemplate("")
        setCurrentGoal({ description: "", targetDate: "" })
        setCurrentIntervention({
            type: "procedure",
            description: "",
            frequency: "",
            duration: "",
            assignedTo: ""
        })
        setCurrentMedication({
            medicationId: "",
            medicationName: "",
            dosage: "",
            frequency: "",
            startDate: new Date().toISOString().split('T')[0],
            endDate: "",
            indication: ""
        })
        setCurrentCareTeamMember({
            userId: "",
            name: "",
            role: "",
            specialization: ""
        })
        setCurrentRecurringTask({
            title: "",
            description: "",
            frequency: "weekly",
            nextDue: "",
            assignedTo: ""
        })
    }

    // Always reset form when dialog opens
    useEffect(() => {
        if (open) {
            resetForm()
        }
    }, [open])


    // Fetch medications based on diagnosis
    useEffect(() => {
        const fetchMedicationsForDiagnosis = async () => {
            if (formData.diagnosis.trim()) {
                try {
                    const response = await fetch(`/api/pharmacy/medications?diagnosis=${encodeURIComponent(formData.diagnosis)}&status=in-stock`)
                    if (response.ok) {
                        const result = await response.json()
                        // Handle both array response and object with data property
                        const diagnosisMedications = Array.isArray(result) ? result : (result.data || result.medications || [])
                        setAvailableMedications(diagnosisMedications)
                    } else {
                        // Fallback to all medications if diagnosis filtering fails
                        setAvailableMedications(Array.isArray(medications) ? medications : [])
                    }
                } catch (error) {
                    console.error('Failed to fetch medications for diagnosis:', error)
                    setAvailableMedications(Array.isArray(medications) ? medications : [])
                }
            } else {
                setAvailableMedications(Array.isArray(medications) ? medications : [])
            }
        }

        fetchMedicationsForDiagnosis()
    }, [formData.diagnosis, medications])


    const handleAddGoal = () => {
        if (currentGoal.description.trim() && currentGoal.targetDate) {
            setFormData(prev => ({
                ...prev,
                goals: [...prev.goals, {
                    description: currentGoal.description.trim(),
                    targetDate: currentGoal.targetDate
                }]
            }))
            setCurrentGoal({ description: "", targetDate: "" })
        }
    }

    const handleRemoveGoal = (index: number) => {
        setFormData(prev => ({
            ...prev,
            goals: prev.goals.filter((_, i) => i !== index)
        }))
    }


    // Validation functions
    const validateStep = (step: number): boolean => {
        const newErrors: Record<string, string> = {}

        switch (step) {
            case 0: // Basic Info
                if (!formData.patientId) newErrors.patientId = "Patient is required"
                if (!formData.doctorId) newErrors.doctorId = "Doctor is required"
                if (!formData.diagnosis.trim()) newErrors.diagnosis = "Diagnosis is required"
                if (!formData.startDate) newErrors.startDate = "Start date is required"
                if (!formData.consentObtained) newErrors.consentObtained = "Patient consent is required"
                if (formData.endDate && new Date(formData.endDate) <= new Date(formData.startDate)) {
                    newErrors.endDate = "End date must be after start date"
                }
                break
            case 1: // Goals
                if (formData.goals.length === 0) newErrors.goals = "At least one treatment goal is required"
                break
            case 2: // Interventions
                // Interventions are recommended but not strictly required for progression
                break
            case 3: // Medications
                // Medications are optional
                break
            case 4: // Care Team
                // Care team is optional
                break
            case 5: // Attachments
                // Attachments are optional
                break
            case 6: // Review & Submit
                // Final comprehensive validation
                if (!formData.patientId) newErrors.patientId = "Patient is required"
                if (!formData.doctorId) newErrors.doctorId = "Doctor is required"
                if (!formData.diagnosis.trim()) newErrors.diagnosis = "Diagnosis is required"
                if (!formData.startDate) newErrors.startDate = "Start date is required"
                if (!formData.consentObtained) newErrors.consentObtained = "Patient consent is required"
                if (formData.goals.length === 0) newErrors.goals = "At least one treatment goal is required"
                if (formData.endDate && new Date(formData.endDate) < new Date(formData.startDate)) {
                    newErrors.endDate = "End date must be on or after start date"
                }
                break
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    // Check if current step is valid without setting state
    const isCurrentStepValid = () => {
        const tempErrors: Record<string, string> = {}

        switch (currentStep) {
            case 0: // Basic Info
                if (!formData.patientId) tempErrors.patientId = "Patient is required"
                if (!formData.doctorId) tempErrors.doctorId = "Doctor is required"
                if (!formData.diagnosis.trim()) tempErrors.diagnosis = "Diagnosis is required"
                if (!formData.startDate) tempErrors.startDate = "Start date is required"
                if (!formData.consentObtained) tempErrors.consentObtained = "Patient consent is required"
                if (formData.endDate && new Date(formData.endDate) <= new Date(formData.startDate)) {
                    tempErrors.endDate = "End date must be after start date"
                }
                break
            case 1: // Goals
                if (formData.goals.length === 0) tempErrors.goals = "At least one treatment goal is required"
                break
            case 2: // Interventions
                // Interventions are recommended but not strictly required
                // Could add validation here if needed
                break
            case 3: // Medications
                // Medications are optional
                break
            case 4: // Care Team
                // Care team is optional
                break
            case 5: // Attachments
                // Attachments are optional
                break
            case 6: // Review & Submit
                // Final validation - ensure critical requirements are met
                if (!formData.patientId) tempErrors.patientId = "Patient is required"
                if (!formData.doctorId) tempErrors.doctorId = "Doctor is required"
                if (!formData.diagnosis.trim()) tempErrors.diagnosis = "Diagnosis is required"
                if (!formData.startDate) tempErrors.startDate = "Start date is required"
                if (!formData.consentObtained) tempErrors.consentObtained = "Patient consent is required"
                if (formData.goals.length === 0) tempErrors.goals = "At least one treatment goal is required"
                if (formData.endDate && new Date(formData.endDate) < new Date(formData.startDate)) {
                    tempErrors.endDate = "End date must be on or after start date"
                }
                break
        }

        return Object.keys(tempErrors).length === 0
    }

    const handleNext = () => {
        if (validateStep(currentStep)) {
            setCurrentStep(prev => Math.min(prev + 1, steps.length - 1))
        }
    }

    const handlePrevious = () => {
        setCurrentStep(prev => Math.max(prev - 1, 0))
    }

    const handleStepClick = (stepIndex: number) => {
        // Allow going back to previous steps
        if (stepIndex < currentStep) {
            setCurrentStep(stepIndex)
        }
        // Allow going forward only if current step is valid
        else if (stepIndex > currentStep && validateStep(currentStep)) {
            setCurrentStep(stepIndex)
        }
    }

    const handleTemplateSelect = (templateId: string) => {
        const template = TREATMENT_PLAN_TEMPLATES.find(t => t.id === templateId)
        if (template) {
            setFormData(prev => ({
                ...prev,
                diagnosis: template.diagnosis,
                diagnosisCodes: template.diagnosisCodes,
                goals: template.goals.map(goal => ({
                    ...goal,
                    targetDate: goal.targetDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // 30 days from now
                })),
                interventions: template.interventions
            }))
        }
        setSelectedTemplate(templateId)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        // Prevent double submission
        if (!validateStep(currentStep) || loading || submitting) return

        try {
            setLoading(true)
            setSubmitting(true)
            setErrors({}) // Clear any previous errors

            // Prepare form data for API - only include fields that match the validation schema
            const submitData = {
                patientId: formData.patientId,
                doctorId: formData.doctorId,
                diagnosis: formData.diagnosis,
                startDate: formData.startDate,
                endDate: formData.endDate || undefined,
                status: formData.status,
                notes: formData.notes || undefined,
                goals: formData.goals.map(goal => ({
                    description: goal.description,
                    targetDate: goal.targetDate,
                    status: "not-started",
                    progress: 0,
                    notes: undefined,
                })),
                interventions: formData.interventions.map(intervention => ({
                    type: intervention.type,
                    description: intervention.description,
                    frequency: intervention.frequency,
                    duration: intervention.duration || undefined,
                    assignedTo: intervention.assignedTo || undefined,
                    status: "pending",
                    notes: undefined,
                })),
                medications: formData.medications.map(med => ({
                    medicationId: med.medicationId,
                    medicationName: med.medicationName,
                    dosage: med.dosage,
                    frequency: med.frequency,
                    startDate: med.startDate,
                    endDate: med.endDate || undefined,
                    indication: med.indication || undefined,
                    status: "active",
                })),
                careTeam: formData.careTeam.map(member => ({
                    userId: member.userId,
                    name: member.name,
                    role: member.role,
                    specialization: member.specialization || undefined,
                })),
            }

            const response = await fetch('/api/clinical/plans', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(submitData),
            })

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}))
                const errorMessage = errorData.message || errorData.error || `Failed to create treatment plan (${response.status})`
                throw new Error(errorMessage)
            }

            const result = await response.json()
            toast.success("Treatment plan created successfully")

            // Close dialog and reset form completely
            setOpen(false)
            resetForm()

            // Refresh parent component data
            setTimeout(() => {
                onPlanCreated?.()
            }, 500)

        } catch (error) {
            console.error('Error creating treatment plan:', error)
            setErrors({
                submit: error instanceof Error
                    ? error.message
                    : 'An unexpected error occurred while creating the treatment plan. Please try again.'
            })
        } finally {
            setLoading(false)
            setSubmitting(false)
        }
    }

    const progressPercentage = ((currentStep + 1) / steps.length) * 100

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white"
                >
                    <Plus className="mr-2 h-4 w-4" />
                    New Treatment Plan
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Create New Treatment Plan</DialogTitle>
                    <DialogDescription>
                        Complete all steps to create a comprehensive treatment plan
                    </DialogDescription>
                </DialogHeader>

                {/* Progress Indicator */}
                <div className="space-y-2">
                    <div className="flex justify-between text-sm text-muted-foreground">
                        <span>Step {currentStep + 1} of {steps.length}</span>
                        <div className="flex items-center gap-2">
                            <span>{Math.round(progressPercentage)}% Complete</span>
                            <span className={`text-xs px-2 py-1 rounded-full ${isCurrentStepValid()
                                ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-700'
                                }`}>
                                {isCurrentStepValid() ? '✓ Ready to proceed' : '⚠ Complete required fields'}
                            </span>
                        </div>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                        <div
                            className="bg-[#FF6B35] h-2 rounded-full transition-all duration-300"
                            style={{ width: `${progressPercentage}%` }}
                        />
                    </div>
                </div>

                {/* Step Navigation */}
                <div className="flex space-x-1 h-112 overflow-x-auto">
                    {steps.map((step, index) => {
                        const Icon = step.icon
                        const isActive = index === currentStep
                        const isCompleted = index < currentStep
                        const isClickable = index <= currentStep

                        return (
                            <button
                                key={step.id}
                                onClick={() => isClickable && handleStepClick(index)}
                                className={`flex flex-col items-center p-3 rounded-lg transition-colors min-w-[80px] ${isActive
                                    ? 'bg-[#FF6B35] text-white'
                                    : isCompleted
                                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                        : isClickable
                                            ? 'bg-secondary hover:bg-secondary/80'
                                            : 'bg-muted text-muted-foreground'
                                    }`}
                                disabled={!isClickable}
                            >
                                <Icon className="w-5 h-5 mb-1" />
                                <span className="text-xs text-center leading-tight">{step.title}</span>
                            </button>
                        )
                    })}
                </div>

                {/* Error Display */}
                {Object.keys(errors).length > 0 && (
                    <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
                        <div className="flex items-center gap-2 text-destructive text-sm">
                            <AlertCircle className="w-4 h-4" />
                            <span>Please fix the following errors:</span>
                        </div>
                        <ul className="mt-2 space-y-1">
                            {Object.entries(errors).map(([field, message]) => (
                                <li key={field} className="text-sm text-destructive">
                                    • {message}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Step Content */}
                <div className="flex-1 overflow-y-auto min-h-[300px] max-h-[400px]">
                    {currentStep === 0 && (
                        <div className="space-y-6">
                            {/* Template Selection */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Quick Start Templates</CardTitle>
                                    <CardDescription>Choose a template to pre-fill common treatment plans</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a template (optional)" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {TREATMENT_PLAN_TEMPLATES.map((template) => (
                                                <SelectItem key={template.id} value={template.id}>
                                                    {template.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </CardContent>
                            </Card>


                            {/* Basic Information */}
                            < Card >
                                <CardHeader>
                                    <CardTitle className="text-lg">Patient & Diagnosis Information</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="patient">Patient *</Label>
                                            <Select
                                                value={formData.patientId}
                                                onValueChange={(value) => setFormData(prev => ({ ...prev, patientId: value }))}
                                            >
                                                <SelectTrigger className={errors.patientId ? "border-destructive" : ""}>
                                                    <SelectValue placeholder="Select patient" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {patients.map((patient) => (
                                                        <SelectItem key={patient.id} value={patient.id}>
                                                            {patient.firstName} {patient.lastName} ({patient.mrn})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="doctor">Primary Doctor *</Label>
                                            <Select
                                                value={formData.doctorId}
                                                onValueChange={(value) => setFormData(prev => ({ ...prev, doctorId: value }))}
                                            >
                                                <SelectTrigger className={errors.doctorId ? "border-destructive" : ""}>
                                                    <SelectValue placeholder="Select doctor" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {doctors.map((doctor) => (
                                                        <SelectItem key={doctor.id} value={doctor.id}>
                                                            Dr. {doctor.firstName} {doctor.lastName}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="diagnosis">Diagnosis *</Label>
                                        <Textarea
                                            id="diagnosis"
                                            placeholder="Enter patient diagnosis"
                                            value={formData.diagnosis}
                                            onChange={(e) => setFormData(prev => ({ ...prev, diagnosis: e.target.value }))}
                                            rows={3}
                                            className={errors.diagnosis ? "border-destructive" : ""}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="diagnosisCodes">Diagnosis Codes (ICD-10)</Label>
                                        <Input
                                            id="diagnosisCodes"
                                            placeholder="E11.9, I10 (comma-separated)"
                                            value={formData.diagnosisCodes.join(', ')}
                                            onChange={(e) => setFormData(prev => ({
                                                ...prev,
                                                diagnosisCodes: e.target.value.split(',').map(code => code.trim()).filter(Boolean)
                                            }))}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="startDate">Start Date *</Label>
                                            <Input
                                                id="startDate"
                                                type="date"
                                                value={formData.startDate}
                                                onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                                                className={errors.startDate ? "border-destructive" : ""}
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="endDate">End Date</Label>
                                            <Input
                                                id="endDate"
                                                type="date"
                                                value={formData.endDate}
                                                onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                                                className={errors.endDate ? "border-destructive" : ""}
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="priority">Priority</Label>
                                            <Select
                                                value={formData.priority}
                                                onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value }))}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="low">Low</SelectItem>
                                                    <SelectItem value="medium">Medium</SelectItem>
                                                    <SelectItem value="high">High</SelectItem>
                                                    <SelectItem value="critical">Critical</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="notes">Additional Notes</Label>
                                        <Textarea
                                            id="notes"
                                            placeholder="Any additional clinical notes or special instructions"
                                            value={formData.notes}
                                            onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                                            rows={2}
                                        />
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        <input
                                            type="checkbox"
                                            id="consent"
                                            checked={formData.consentObtained}
                                            onChange={(e) => setFormData(prev => ({ ...prev, consentObtained: e.target.checked }))}
                                            className="rounded w-4 h-4"
                                        />
                                        <Label htmlFor="consent" className="text-sm cursor-pointer">
                                            Patient consent obtained for treatment plan *
                                        </Label>
                                    </div>
                                    {errors.consentObtained && (
                                        <p className="text-sm text-destructive">{errors.consentObtained}</p>
                                    )}
                                </CardContent>
                            </Card >
                        </div >
                    )
                    }

                    {
                        currentStep === 1 && (
                            <div className="space-y-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <Target className="w-5 h-5" />
                                            Treatment Goals
                                        </CardTitle>
                                        <CardDescription>
                                            Define measurable goals for the treatment plan
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="flex gap-2">
                                            <Input
                                                placeholder="Enter goal description"
                                                value={currentGoal.description}
                                                onChange={(e) => setCurrentGoal(prev => ({ ...prev, description: e.target.value }))}
                                                className="flex-1"
                                            />
                                            <Input
                                                type="date"
                                                placeholder="Target date"
                                                value={currentGoal.targetDate}
                                                onChange={(e) => setCurrentGoal(prev => ({ ...prev, targetDate: e.target.value }))}
                                                className="w-40"
                                            />
                                            <Button type="button" onClick={handleAddGoal} variant="outline">
                                                <Plus className="w-4 h-4 mr-1" />
                                                Add
                                            </Button>
                                        </div>

                                        <div className="space-y-2">
                                            {formData.goals.map((goal, index) => (
                                                <div key={index} className="flex items-center gap-2 p-3 bg-secondary rounded-md">
                                                    <div className="flex-1">
                                                        <p className="font-medium">{goal.description}</p>
                                                        <p className="text-sm text-muted-foreground">
                                                            Target: {new Date(goal.targetDate).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleRemoveGoal(index)}
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>

                                        {formData.goals.length === 0 && (
                                            <div className="text-center py-8 text-muted-foreground">
                                                <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                                <p>No goals added yet. Add at least one treatment goal to continue.</p>
                                            </div>
                                        )}

                                        {errors.goals && (
                                            <p className="text-sm text-destructive">{errors.goals}</p>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>
                        )
                    }

                    {/* Step 2: Interventions */}
                    {
                        currentStep === 2 && (
                            <div className="space-y-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <Activity className="w-5 h-5" />
                                            Treatment Interventions
                                        </CardTitle>
                                        <CardDescription>
                                            Define specific interventions, procedures, and therapies for the treatment plan
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="interventionType">Intervention Type *</Label>
                                                <Select
                                                    value={currentIntervention.type}
                                                    onValueChange={(value) => setCurrentIntervention(prev => ({ ...prev, type: value }))}
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select type" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="procedure">Procedure</SelectItem>
                                                        <SelectItem value="therapy">Therapy</SelectItem>
                                                        <SelectItem value="counseling">Counseling</SelectItem>
                                                        <SelectItem value="monitoring">Monitoring</SelectItem>
                                                        <SelectItem value="lifestyle">Lifestyle</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="interventionDescription">Description *</Label>
                                                <Input
                                                    id="interventionDescription"
                                                    value={currentIntervention.description}
                                                    onChange={(e) => setCurrentIntervention(prev => ({ ...prev, description: e.target.value }))}
                                                    placeholder="e.g., Physical therapy sessions"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="interventionFrequency">Frequency *</Label>
                                                <Input
                                                    id="interventionFrequency"
                                                    value={currentIntervention.frequency}
                                                    onChange={(e) => setCurrentIntervention(prev => ({ ...prev, frequency: e.target.value }))}
                                                    placeholder="e.g., 2x per week"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="interventionDuration">Duration</Label>
                                                <Input
                                                    id="interventionDuration"
                                                    value={currentIntervention.duration}
                                                    onChange={(e) => setCurrentIntervention(prev => ({ ...prev, duration: e.target.value }))}
                                                    placeholder="e.g., 6 weeks"
                                                />
                                            </div>
                                        </div>

                                        <Button
                                            type="button"
                                            onClick={() => {
                                                if (currentIntervention.type && currentIntervention.description && currentIntervention.frequency) {
                                                    setFormData(prev => ({
                                                        ...prev,
                                                        interventions: [...prev.interventions, { ...currentIntervention }]
                                                    }))
                                                    setCurrentIntervention({
                                                        type: "procedure",
                                                        description: "",
                                                        frequency: "",
                                                        duration: "",
                                                        assignedTo: ""
                                                    })
                                                }
                                            }}
                                            className="w-full"
                                            disabled={!currentIntervention.type || !currentIntervention.description || !currentIntervention.frequency}
                                        >
                                            <Plus className="w-4 h-4 mr-2" />
                                            Add Intervention
                                        </Button>

                                        <div className="space-y-2 mt-4">
                                            {formData.interventions.map((intervention, index) => (
                                                <div key={index} className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                                                    <div>
                                                        <p className="font-medium">{intervention.description}</p>
                                                        <p className="text-sm text-muted-foreground">
                                                            {intervention.type} • {intervention.frequency}
                                                        </p>
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setFormData(prev => ({
                                                            ...prev,
                                                            interventions: prev.interventions.filter((_, i) => i !== index)
                                                        }))}
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            ))}
                                            {formData.interventions.length === 0 && (
                                                <p className="text-sm text-muted-foreground text-center py-4">
                                                    No interventions added yet.
                                                </p>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        )
                    }

                    {/* Step 3: Medications */}
                    {
                        currentStep === 3 && (
                            <div className="space-y-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <Pill className="w-5 h-5" />
                                            Medications
                                        </CardTitle>
                                        <CardDescription>
                                            Prescribe medications as part of the treatment plan
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="medication">Medication</Label>
                                                <Select
                                                    value={currentMedication.medicationId}
                                                    onValueChange={(value) => {
                                                        const med = availableMedications.find(m => m.id === value)
                                                        if (med) {
                                                            setCurrentMedication(prev => ({
                                                                ...prev,
                                                                medicationId: med.id,
                                                                medicationName: med.name
                                                            }))
                                                        }
                                                    }}
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select medication" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {availableMedications.map((med) => (
                                                            <SelectItem key={med.id} value={med.id}>
                                                                {med.name} ({med.dosageForm})
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="dosage">Dosage</Label>
                                                <Input
                                                    id="dosage"
                                                    value={currentMedication.dosage}
                                                    onChange={(e) => setCurrentMedication(prev => ({ ...prev, dosage: e.target.value }))}
                                                    placeholder="e.g., 500mg"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="medFrequency">Frequency</Label>
                                                <Input
                                                    id="medFrequency"
                                                    value={currentMedication.frequency}
                                                    onChange={(e) => setCurrentMedication(prev => ({ ...prev, frequency: e.target.value }))}
                                                    placeholder="e.g., Twice daily"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="medStartDate">Start Date</Label>
                                                <Input
                                                    id="medStartDate"
                                                    type="date"
                                                    value={currentMedication.startDate}
                                                    onChange={(e) => setCurrentMedication(prev => ({ ...prev, startDate: e.target.value }))}
                                                />
                                            </div>
                                        </div>

                                        <Button
                                            type="button"
                                            onClick={() => {
                                                if (currentMedication.medicationId && currentMedication.dosage && currentMedication.frequency) {
                                                    setFormData(prev => ({
                                                        ...prev,
                                                        medications: [...prev.medications, { ...currentMedication }]
                                                    }))
                                                    setCurrentMedication({
                                                        medicationId: "",
                                                        medicationName: "",
                                                        dosage: "",
                                                        frequency: "",
                                                        startDate: new Date().toISOString().split('T')[0],
                                                        endDate: "",
                                                        indication: ""
                                                    })
                                                }
                                            }}
                                            className="w-full"
                                            disabled={!currentMedication.medicationId || !currentMedication.dosage || !currentMedication.frequency}
                                        >
                                            <Plus className="w-4 h-4 mr-2" />
                                            Add Medication
                                        </Button>

                                        <div className="space-y-2 mt-4">
                                            {formData.medications.map((med, index) => (
                                                <div key={index} className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                                                    <div>
                                                        <p className="font-medium">{med.medicationName}</p>
                                                        <p className="text-sm text-muted-foreground">
                                                            {med.dosage} • {med.frequency}
                                                        </p>
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setFormData(prev => ({
                                                            ...prev,
                                                            medications: prev.medications.filter((_, i) => i !== index)
                                                        }))}
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        )
                    }

                    {/* Step 4: Care Team */}
                    {
                        currentStep === 4 && (
                            <div className="space-y-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <Users className="w-5 h-5" />
                                            Care Team
                                        </CardTitle>
                                        <CardDescription>
                                            Assign care team members to this treatment plan
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="teamMember">Team Member</Label>
                                                <Select
                                                    value={currentCareTeamMember.userId}
                                                    onValueChange={(value) => {
                                                        const doctor = doctors.find(d => d.id === value)
                                                        setCurrentCareTeamMember(prev => ({
                                                            ...prev,
                                                            userId: value,
                                                            name: doctor ? `Dr. ${doctor.firstName} ${doctor.lastName}` : "Unknown Staff"
                                                        }))
                                                    }}
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select staff member" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {doctors.map((doctor) => (
                                                            <SelectItem key={doctor.id} value={doctor.id}>
                                                                Dr. {doctor.firstName} {doctor.lastName}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="role">Role</Label>
                                                <Select
                                                    value={currentCareTeamMember.role}
                                                    onValueChange={(value) => setCurrentCareTeamMember(prev => ({ ...prev, role: value }))}
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select role" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="primary-care">Primary Care Physician</SelectItem>
                                                        <SelectItem value="specialist">Specialist</SelectItem>
                                                        <SelectItem value="nurse">Nurse</SelectItem>
                                                        <SelectItem value="therapist">Therapist</SelectItem>
                                                        <SelectItem value="pharmacist">Pharmacist</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>

                                        <Button
                                            type="button"
                                            onClick={() => {
                                                if (currentCareTeamMember.userId && currentCareTeamMember.role) {
                                                    setFormData(prev => ({
                                                        ...prev,
                                                        careTeam: [...prev.careTeam, { ...currentCareTeamMember }]
                                                    }))
                                                    setCurrentCareTeamMember({
                                                        userId: "",
                                                        name: "",
                                                        role: "",
                                                        specialization: ""
                                                    })
                                                }
                                            }}
                                            className="w-full"
                                            disabled={!currentCareTeamMember.userId || !currentCareTeamMember.role}
                                        >
                                            <Plus className="w-4 h-4 mr-2" />
                                            Add Team Member
                                        </Button>

                                        <div className="space-y-2 mt-4">
                                            {formData.careTeam.map((member, index) => (
                                                <div key={index} className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                                                    <div>
                                                        <p className="font-medium">{member.name}</p>
                                                        <p className="text-sm text-muted-foreground">{member.role}</p>
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setFormData(prev => ({
                                                            ...prev,
                                                            careTeam: prev.careTeam.filter((_, i) => i !== index)
                                                        }))}
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        )
                    }

                    {/* Step 5: Attachments */}
                    {
                        currentStep === 5 && (
                            <div className="space-y-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <Upload className="w-5 h-5" />
                                            Attachments
                                        </CardTitle>
                                        <CardDescription>
                                            Upload relevant documents, lab results, or imaging
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="border-2 border-dashed rounded-lg p-8 text-center hover:bg-secondary/50 transition-colors cursor-pointer">
                                            <Input
                                                type="file"
                                                className="hidden"
                                                id="file-upload"
                                                multiple
                                                onChange={(e) => {
                                                    if (e.target.files) {
                                                        const newFiles = Array.from(e.target.files).map(file => ({
                                                            name: file.name,
                                                            file: file,
                                                            fileType: file.type
                                                        }))
                                                        setFormData(prev => ({
                                                            ...prev,
                                                            attachments: [...prev.attachments, ...newFiles]
                                                        }))
                                                    }
                                                }}
                                            />
                                            <Label htmlFor="file-upload" className="cursor-pointer">
                                                <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-4" />
                                                <p className="text-sm font-medium">Click to upload or drag and drop</p>
                                                <p className="text-xs text-muted-foreground mt-1">PDF, Images, DICOM (Max 10MB)</p>
                                            </Label>
                                        </div>

                                        <div className="space-y-2">
                                            {formData.attachments.map((file, index) => (
                                                <div key={index} className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                                                    <div className="flex items-center gap-3">
                                                        <FileText className="w-4 h-4 text-muted-foreground" />
                                                        <span className="text-sm font-medium">{file.name}</span>
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setFormData(prev => ({
                                                            ...prev,
                                                            attachments: prev.attachments.filter((_, i) => i !== index)
                                                        }))}
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        )
                    }

                    {/* Step 6: Review & Submit */}
                    {
                        currentStep === 6 && (
                            <div className="space-y-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <CheckCircle2 className="w-5 h-5" />
                                            Review & Submit Treatment Plan
                                        </CardTitle>
                                        <CardDescription>
                                            Please review all information before creating the treatment plan
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-6">
                                        {/* Basic Information Summary */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <Card>
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="text-base">Patient & Diagnosis</CardTitle>
                                                </CardHeader>
                                                <CardContent className="space-y-2">
                                                    <div>
                                                        <span className="font-medium">Patient:</span>
                                                        <p>{patients.find(p => p.id === formData.patientId)?.firstName} {patients.find(p => p.id === formData.patientId)?.lastName}</p>
                                                    </div>
                                                    <div>
                                                        <span className="font-medium">Doctor:</span>
                                                        <p>Dr. {doctors.find(d => d.id === formData.doctorId)?.firstName} {doctors.find(d => d.id === formData.doctorId)?.lastName}</p>
                                                    </div>
                                                    <div>
                                                        <span className="font-medium">Diagnosis:</span>
                                                        <p>{formData.diagnosis}</p>
                                                    </div>
                                                    <div>
                                                        <span className="font-medium">Priority:</span>
                                                        <Badge variant="outline">{formData.priority}</Badge>
                                                    </div>
                                                </CardContent>
                                            </Card>

                                            <Card>
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="text-base">Timeline & Status</CardTitle>
                                                </CardHeader>
                                                <CardContent className="space-y-2">
                                                    <div>
                                                        <span className="font-medium">Start Date:</span>
                                                        <p>{new Date(formData.startDate).toLocaleDateString()}</p>
                                                    </div>
                                                    {formData.endDate && (
                                                        <div>
                                                            <span className="font-medium">End Date:</span>
                                                            <p>{new Date(formData.endDate).toLocaleDateString()}</p>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <span className="font-medium">Status:</span>
                                                        <Badge variant="outline">{formData.status}</Badge>
                                                    </div>
                                                    <div>
                                                        <span className="font-medium">Consent:</span>
                                                        <Badge variant={formData.consentObtained ? "default" : "destructive"}>
                                                            {formData.consentObtained ? "Obtained" : "Not Obtained"}
                                                        </Badge>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </div>

                                        {/* Goals Summary */}
                                        {formData.goals.length > 0 && (
                                            <Card>
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="text-base">Treatment Goals ({formData.goals.length})</CardTitle>
                                                </CardHeader>
                                                <CardContent>
                                                    <div className="space-y-2">
                                                        {formData.goals.map((goal, index) => (
                                                            <div key={index} className="flex items-start gap-2 p-2 bg-secondary rounded">
                                                                <Target className="w-4 h-4 mt-0.5 text-muted-foreground" />
                                                                <div className="flex-1">
                                                                    <p className="font-medium">{goal.description}</p>
                                                                    <p className="text-sm text-muted-foreground">
                                                                        Target: {new Date(goal.targetDate).toLocaleDateString()}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        )}

                                        {/* Interventions Summary */}
                                        {formData.interventions.length > 0 && (
                                            <Card>
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="text-base">Interventions ({formData.interventions.length})</CardTitle>
                                                </CardHeader>
                                                <CardContent>
                                                    <div className="space-y-2">
                                                        {formData.interventions.map((intervention, index) => (
                                                            <div key={index} className="flex items-start gap-2 p-2 bg-secondary rounded">
                                                                <Activity className="w-4 h-4 mt-0.5 text-muted-foreground" />
                                                                <div className="flex-1">
                                                                    <p className="font-medium">{intervention.description}</p>
                                                                    <p className="text-sm text-muted-foreground">
                                                                        {intervention.type} • {intervention.frequency} • {intervention.duration}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        )}

                                        {/* Medications Summary */}
                                        {formData.medications.length > 0 && (
                                            <Card>
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="text-base">Medications ({formData.medications.length})</CardTitle>
                                                </CardHeader>
                                                <CardContent>
                                                    <div className="space-y-2">
                                                        {formData.medications.map((medication, index) => (
                                                            <div key={index} className="flex items-start gap-2 p-2 bg-secondary rounded">
                                                                <Pill className="w-4 h-4 mt-0.5 text-muted-foreground" />
                                                                <div className="flex-1">
                                                                    <p className="font-medium">{medication.medicationName}</p>
                                                                    <p className="text-sm text-muted-foreground">
                                                                        {medication.dosage} • {medication.frequency}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        )}

                                        {/* Care Team Summary */}
                                        {formData.careTeam.length > 0 && (
                                            <Card>
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="text-base">Care Team ({formData.careTeam.length})</CardTitle>
                                                </CardHeader>
                                                <CardContent>
                                                    <div className="space-y-2">
                                                        {formData.careTeam.map((member, index) => (
                                                            <div key={index} className="flex items-start gap-2 p-2 bg-secondary rounded">
                                                                <Users className="w-4 h-4 mt-0.5 text-muted-foreground" />
                                                                <div className="flex-1">
                                                                    <p className="font-medium">{member.name}</p>
                                                                    <p className="text-sm text-muted-foreground">
                                                                        {member.role}
                                                                        {member.specialization && ` • ${member.specialization}`}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        )}

                                        {/* Attachments Summary */}
                                        {formData.attachments.length > 0 && (
                                            <Card>
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="text-base">Attachments ({formData.attachments.length})</CardTitle>
                                                </CardHeader>
                                                <CardContent>
                                                    <div className="space-y-2">
                                                        {formData.attachments.map((attachment, index) => (
                                                            <div key={index} className="flex items-center gap-2 p-2 bg-secondary rounded">
                                                                <FileText className="w-4 h-4 text-muted-foreground" />
                                                                <span className="font-medium">{attachment.name}</span>
                                                                <span className="text-sm text-muted-foreground ml-auto">
                                                                    {(attachment.file.size / 1024 / 1024).toFixed(2)} MB
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        )}

                                        {/* Empty State Messages */}
                                        {formData.goals.length === 0 && (
                                            <Card className="border-yellow-200 bg-yellow-50">
                                                <CardContent className="pt-4">
                                                    <div className="flex items-center gap-2 text-yellow-800">
                                                        <AlertCircle className="h-4 w-4" />
                                                        <span className="font-medium">Warning:</span>
                                                    </div>
                                                    <p className="text-yellow-700 mt-1">
                                                        No treatment goals have been defined. Treatment plans should include measurable goals for patient outcomes.
                                                    </p>
                                                </CardContent>
                                            </Card>
                                        )}

                                        {formData.interventions.length === 0 && (
                                            <Card className="border-yellow-200 bg-yellow-50">
                                                <CardContent className="pt-4">
                                                    <div className="flex items-center gap-2 text-yellow-800">
                                                        <AlertCircle className="h-4 w-4" />
                                                        <span className="font-medium">Warning:</span>
                                                    </div>
                                                    <p className="text-yellow-700 mt-1">
                                                        No interventions have been specified. Consider adding procedures, therapies, or monitoring activities.
                                                    </p>
                                                </CardContent>
                                            </Card>
                                        )}

                                        {!formData.consentObtained && (
                                            <Card className="border-red-200 bg-red-50">
                                                <CardContent className="pt-4">
                                                    <div className="flex items-center gap-2 text-red-800">
                                                        <AlertCircle className="h-4 w-4" />
                                                        <span className="font-medium">Critical:</span>
                                                    </div>
                                                    <p className="text-red-700 mt-1">
                                                        Patient consent has not been obtained. This treatment plan cannot be created without proper consent.
                                                    </p>
                                                </CardContent>
                                            </Card>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>
                        )
                    }
                </div>

                {/* Navigation Footer */}
                <div className="flex justify-between items-center border-t pt-4 mt-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={currentStep === 0 ? () => {
                            resetForm() // Clear all form data when cancelling
                            setOpen(false)
                        } : handlePrevious}
                    >
                        {currentStep === 0 ? (
                            <>Cancel</>
                        ) : (
                            <>
                                <ChevronLeft className="w-4 h-4 mr-1" />
                                Previous
                            </>
                        )}
                    </Button>

                    <div className="flex items-center gap-4">
                        <div className="text-xs text-muted-foreground">
                            Step {currentStep + 1} of {steps.length}
                        </div>

                        {currentStep < steps.length - 1 ? (
                            <Button
                                type="button"
                                onClick={handleNext}
                                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white px-6 py-2"
                                disabled={!isCurrentStepValid()}
                            >
                                Next
                                <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                        ) : (
                            <Button
                                type="submit"
                                disabled={loading || submitting || !isCurrentStepValid()}
                                onClick={handleSubmit}
                                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white"
                            >
                                {(loading || submitting) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {submitting ? 'Creating...' : 'Create Treatment Plan'}
                            </Button>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
