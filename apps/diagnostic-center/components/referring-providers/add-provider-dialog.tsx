"use client"

import { useState } from "react"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
    Button, Input, Label,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@healthai/ui"
import { Plus, Loader2 } from "lucide-react"
import { toast } from "sonner"

interface AddProviderDialogProps {
    onSuccess?: () => void
    trigger?: React.ReactNode
}

export function AddProviderDialog({ onSuccess, trigger }: AddProviderDialogProps) {
    const [open, setOpen] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [formData, setFormData] = useState({
        type: 'doctor',
        name: '',
        phone: '',
        email: '',
        hospitalName: '',
        commissionType: 'percentage',
        commissionValue: 0
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSubmitting(true)

        try {
            const res = await fetch('/api/referring-providers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (!res.ok) {
                const error = await res.text()
                throw new Error(error || 'Failed to create provider')
            }

            toast.success('Provider added successfully')
            setOpen(false)
            setFormData({
                type: 'doctor',
                name: '',
                phone: '',
                email: '',
                hospitalName: '',
                commissionType: 'percentage',
                commissionValue: 0
            })
            onSuccess?.()
        } catch (error: any) {
            console.error('Error creating provider:', error)
            toast.error(error.message || 'Failed to create provider')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        Add Provider
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Add Referring Provider</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="type">Provider Type</Label>
                            <Select
                                value={formData.type}
                                onValueChange={(value) => setFormData({ ...formData, type: value })}
                            >
                                <SelectTrigger id="type">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="doctor">Doctor</SelectItem>
                                    <SelectItem value="hospital">Hospital</SelectItem>
                                    <SelectItem value="clinic">Clinic</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="name">Name *</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="phone">Phone *</Label>
                            <Input
                                id="phone"
                                type="tel"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2 col-span-2">
                            <Label htmlFor="hospitalName">Hospital/Clinic Name</Label>
                            <Input
                                id="hospitalName"
                                value={formData.hospitalName}
                                onChange={(e) => setFormData({ ...formData, hospitalName: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="commissionType">Commission Type</Label>
                            <Select
                                value={formData.commissionType}
                                onValueChange={(value) => setFormData({ ...formData, commissionType: value })}
                            >
                                <SelectTrigger id="commissionType">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="percentage">Percentage</SelectItem>
                                    <SelectItem value="flat">Flat Amount</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="commissionValue">
                                Commission Value {formData.commissionType === 'percentage' ? '(%)' : '(₹)'}
                            </Label>
                            <Input
                                id="commissionValue"
                                type="number"
                                min="0"
                                step={formData.commissionType === 'percentage' ? '0.1' : '1'}
                                value={formData.commissionValue}
                                onChange={(e) => setFormData({ ...formData, commissionValue: parseFloat(e.target.value) || 0 })}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Provider
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
