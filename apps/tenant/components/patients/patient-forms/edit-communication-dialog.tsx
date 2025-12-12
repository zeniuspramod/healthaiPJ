"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { Patient } from "@/lib/types"

interface EditCommunicationDialogProps {
    patient: Patient
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess: () => void
}

export function EditCommunicationDialog({
    patient,
    open,
    onOpenChange,
    onSuccess
}: EditCommunicationDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        preferredCommunicationMethod: patient.preferredCommunicationMethod || "email",
        communicationChannel: patient.communicationChannel || "email",
        primaryLanguage: patient.primaryLanguage || "English",
        emergencyContactName: patient.emergencyContactName || "",
        emergencyContactRelationship: patient.emergencyContactRelationship || "",
        emergencyContactPhone: patient.emergencyContactPhone || ""
    })
    const [phoneError, setPhoneError] = useState("")

    const validatePhone = (phone: string) => {
        if (!phone) return true // Phone is optional
        // Basic phone validation: 10-15 digits, can include +, -, (, ), spaces
        const phoneRegex = /^[\d\s\-\+\(\)]{10,15}$/
        return phoneRegex.test(phone.replace(/\s/g, ''))
    }

    const handlePhoneChange = (value: string) => {
        setFormData({ ...formData, emergencyContactPhone: value })
        if (value && !validatePhone(value)) {
            setPhoneError("Invalid phone number format")
        } else {
            setPhoneError("")
        }
    }

    const handleSubmit = async () => {
        // Validate emergency contact
        if (formData.emergencyContactPhone && !formData.emergencyContactName) {
            toast.error("Emergency contact name is required when phone is provided")
            return
        }

        if (formData.emergencyContactPhone && !validatePhone(formData.emergencyContactPhone)) {
            toast.error("Invalid phone number format")
            return
        }

        setLoading(true)
        try {
            const response = await fetch(`/api/patients/${patient.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData)
            })

            if (response.ok) {
                toast.success("Communication preferences updated")
                onSuccess()
                onOpenChange(false)
            } else {
                toast.error("Failed to update preferences")
            }
        } catch (error) {
            toast.error("Error updating preferences")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Edit Communication Preferences</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="grid gap-2">
                        <Label>Preferred Method</Label>
                        <Select
                            value={formData.preferredCommunicationMethod}
                            onValueChange={(val) => setFormData({ ...formData, preferredCommunicationMethod: val })}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="email">Email</SelectItem>
                                <SelectItem value="phone">Phone</SelectItem>
                                <SelectItem value="sms">SMS</SelectItem>
                                <SelectItem value="portal">Patient Portal</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label>Communication Channel</Label>
                        <Select
                            value={formData.communicationChannel}
                            onValueChange={(val) => setFormData({ ...formData, communicationChannel: val })}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="email">Email</SelectItem>
                                <SelectItem value="phone">Phone</SelectItem>
                                <SelectItem value="sms">SMS</SelectItem>
                                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label>Primary Language</Label>
                        <Select
                            value={formData.primaryLanguage}
                            onValueChange={(val) => setFormData({ ...formData, primaryLanguage: val })}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="English">English</SelectItem>
                                <SelectItem value="Spanish">Spanish</SelectItem>
                                <SelectItem value="French">French</SelectItem>
                                <SelectItem value="German">German</SelectItem>
                                <SelectItem value="Chinese">Chinese</SelectItem>
                                <SelectItem value="Hindi">Hindi</SelectItem>
                                <SelectItem value="Arabic">Arabic</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="border-t pt-4 mt-4">
                        <h4 className="font-medium mb-3 text-sm">Emergency Contact</h4>
                        <div className="grid gap-3">
                            <div className="grid gap-2">
                                <Label>Name</Label>
                                <Input
                                    value={formData.emergencyContactName}
                                    onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="grid gap-2">
                                    <Label>Relationship</Label>
                                    <Input
                                        value={formData.emergencyContactRelationship}
                                        onChange={(e) => setFormData({ ...formData, emergencyContactRelationship: e.target.value })}
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label className={phoneError ? "text-destructive" : ""}>Phone</Label>
                                    <Input
                                        value={formData.emergencyContactPhone}
                                        onChange={(e) => handlePhoneChange(e.target.value)}
                                        placeholder="e.g. +1 (555) 123-4567"
                                        className={phoneError ? "border-destructive" : ""}
                                    />
                                    {phoneError && (
                                        <p className="text-xs text-destructive">{phoneError}</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={handleSubmit} disabled={loading}>
                        {loading ? "Saving..." : "Save Changes"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
