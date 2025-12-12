"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"

interface DischargeDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    admission: any
    onSuccess: () => void
}

export function DischargeDialog({
    open,
    onOpenChange,
    admission,
    onSuccess,
}: DischargeDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        dischargeDate: new Date(),
        dischargeSummary: "",
        dischargeInstructions: "",
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const response = await fetch(`/api/inpatient/admissions/${admission.id}/discharge`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            })

            if (!response.ok) {
                const error = await response.text()
                throw new Error(error)
            }

            toast.success("Patient discharged successfully")
            onSuccess()
            onOpenChange(false)
        } catch (error: any) {
            toast.error(error.message || "Failed to discharge patient")
        } finally {
            setLoading(false)
        }
    }

    if (!admission) return null

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Discharge Patient</DialogTitle>
                    <DialogDescription>
                        Discharge {admission.patient?.firstName} {admission.patient?.lastName} from the hospital
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Discharge Date */}
                    <div className="space-y-2">
                        <Label>Discharge Date *</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="w-full justify-start text-left font-normal">
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {format(formData.dischargeDate, "PPP")}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar
                                    mode="single"
                                    selected={formData.dischargeDate}
                                    onSelect={(date) => date && setFormData({ ...formData, dischargeDate: date })}
                                />
                            </PopoverContent>
                        </Popover>
                    </div>

                    {/* Discharge Summary */}
                    <div className="space-y-2">
                        <Label htmlFor="dischargeSummary">Discharge Summary</Label>
                        <Textarea
                            id="dischargeSummary"
                            value={formData.dischargeSummary}
                            onChange={(e) => setFormData({ ...formData, dischargeSummary: e.target.value })}
                            placeholder="Summary of treatment and patient condition at discharge"
                            rows={4}
                        />
                    </div>

                    {/* Discharge Instructions */}
                    <div className="space-y-2">
                        <Label htmlFor="dischargeInstructions">Discharge Instructions</Label>
                        <Textarea
                            id="dischargeInstructions"
                            value={formData.dischargeInstructions}
                            onChange={(e) => setFormData({ ...formData, dischargeInstructions: e.target.value })}
                            placeholder="Instructions for patient care after discharge"
                            rows={4}
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Discharge Patient
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
