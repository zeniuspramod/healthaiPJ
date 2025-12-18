"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Loader2, AlertCircle } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import { useLicenseValidation } from "@/lib/hooks/use-license-validation"

interface NewAdmissionDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    patients: any[]
    doctors: any[]
    beds: any[]
    onSuccess: () => void
}

export function NewAdmissionDialog({
    open,
    onOpenChange,
    patients,
    doctors,
    beds,
    onSuccess,
}: NewAdmissionDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        patientId: "",
        doctorId: "",
        admissionType: "",
        diagnosis: "",
        treatmentPlan: "",
        notes: "",
        symptoms: "",
        bedId: "",
        admissionDate: new Date(),
        estimatedDischargeDate: null as Date | null,
    })

    // License validation for inpatient feature
    const { hasFeature: hasInpatient, isLoading: licenseLoading, warningMessage } = useLicenseValidation('inpatient')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const response = await fetch("/api/inpatient/admissions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...formData,
                    symptoms: formData.symptoms ? formData.symptoms.split(",").map(s => s.trim()) : [],
                }),
            })

            if (!response.ok) {
                const error = await response.text()
                throw new Error(error)
            }

            toast.success("Admission created successfully")
            onSuccess()
            onOpenChange(false)
            resetForm()
        } catch (error: any) {
            toast.error(error.message || "Failed to create admission")
        } finally {
            setLoading(false)
        }
    }

    const resetForm = () => {
        setFormData({
            patientId: "",
            doctorId: "",
            admissionType: "",
            diagnosis: "",
            treatmentPlan: "",
            notes: "",
            symptoms: "",
            bedId: "",
            admissionDate: new Date(),
            estimatedDischargeDate: null,
        })
    }

    const availableBeds = beds.filter(bed => bed.status === "available")

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>New Patient Admission</DialogTitle>
                    <DialogDescription>
                        Admit a new patient to the hospital. Fill in all required information.
                        {!hasInpatient && !licenseLoading && (
                            <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-800">
                                Inpatient features are not available in your current plan.
                            </div>
                        )}
                        {warningMessage && (
                            <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800 flex items-center gap-2">
                                <AlertCircle className="h-4 w-4" />
                                {warningMessage}
                            </div>
                        )}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        {/* Patient Selection */}
                        <div className="space-y-2">
                            <Label htmlFor="patient">Patient *</Label>
                            <Select
                                value={formData.patientId}
                                onValueChange={(value: string) => setFormData({ ...formData, patientId: value })}
                                required
                            >
                                <SelectTrigger>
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

                        {/* Doctor Selection */}
                        <div className="space-y-2">
                            <Label htmlFor="doctor">Attending Doctor *</Label>
                            <Select
                                value={formData.doctorId}
                                onValueChange={(value: string) => setFormData({ ...formData, doctorId: value })}
                                required
                            >
                                <SelectTrigger>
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

                    <div className="grid grid-cols-2 gap-4">
                        {/* Admission Type */}
                        <div className="space-y-2">
                            <Label htmlFor="admissionType">Admission Type *</Label>
                            <Select
                                value={formData.admissionType}
                                onValueChange={(value: string) => setFormData({ ...formData, admissionType: value })}
                                required
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="emergency">Emergency</SelectItem>
                                    <SelectItem value="planned">Planned</SelectItem>
                                    <SelectItem value="transfer">Transfer</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Admission Date */}
                        <div className="space-y-2">
                            <Label>Admission Date *</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {format(formData.admissionDate, "PPP")}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={formData.admissionDate}
                                        onSelect={(date) => date && setFormData({ ...formData, admissionDate: date })}
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    {/* Diagnosis */}
                    <div className="space-y-2">
                        <Label htmlFor="diagnosis">Diagnosis *</Label>
                        <Input
                            id="diagnosis"
                            value={formData.diagnosis}
                            onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                            placeholder="Primary diagnosis"
                            required
                        />
                    </div>

                    {/* Symptoms */}
                    <div className="space-y-2">
                        <Label htmlFor="symptoms">Symptoms (comma-separated)</Label>
                        <Input
                            id="symptoms"
                            value={formData.symptoms}
                            onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                            placeholder="e.g., fever, cough, headache"
                        />
                    </div>

                    {/* Treatment Plan */}
                    <div className="space-y-2">
                        <Label htmlFor="treatmentPlan">Treatment Plan</Label>
                        <Textarea
                            id="treatmentPlan"
                            value={formData.treatmentPlan}
                            onChange={(e) => setFormData({ ...formData, treatmentPlan: e.target.value })}
                            placeholder="Describe the treatment plan"
                            rows={3}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {/* Bed Assignment */}
                        <div className="space-y-2">
                            <Label htmlFor="bed">Assign Bed (Optional)</Label>
                            <Select
                                value={formData.bedId || undefined}
                                onValueChange={(value: string) => setFormData({ ...formData, bedId: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="No bed assignment (optional)" />
                                </SelectTrigger>
                                <SelectContent>
                                    {availableBeds.map((bed) => (
                                        <SelectItem key={bed.id} value={bed.id}>
                                            {bed.bedNumber} - {bed.ward?.name} (${bed.dailyRate}/day)
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {formData.bedId && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setFormData({ ...formData, bedId: "" })}
                                    className="text-xs"
                                >
                                    Clear bed selection
                                </Button>
                            )}
                        </div>

                        {/* Estimated Discharge Date */}
                        <div className="space-y-2">
                            <Label>Estimated Discharge Date</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {formData.estimatedDischargeDate
                                            ? format(formData.estimatedDischargeDate, "PPP")
                                            : "Select date"}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={formData.estimatedDischargeDate || undefined}
                                        onSelect={(date) => setFormData({ ...formData, estimatedDischargeDate: date || null })}
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                        <Label htmlFor="notes">Additional Notes</Label>
                        <Textarea
                            id="notes"
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            placeholder="Any additional notes or observations"
                            rows={2}
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading || licenseLoading || (!hasInpatient && !licenseLoading)}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {licenseLoading ? 'Validating...' : 'Create Admission'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
