"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface DeferModalProps {
    isOpen: boolean
    onClose: () => void
    onConfirm: (reason: string, duration: string, notes: string) => void
}

export function DeferModal({ isOpen, onClose, onConfirm }: DeferModalProps) {
    const [reason, setReason] = useState("patient_unstable")
    const [duration, setDuration] = useState("24h")
    const [notes, setNotes] = useState("")

    const handleConfirm = () => {
        onConfirm(reason, duration, notes)
        onClose()
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>⏸️ Defer Discharge Planning</DialogTitle>
                    <DialogDescription>
                        Pause AI recommendations for this patient. Monitoring will continue.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label>Reason for deferring</Label>
                        <RadioGroup value={reason} onValueChange={setReason} className="grid gap-2">
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="patient_unstable" id="r1" />
                                <Label htmlFor="r1">Patient condition deteriorating</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="complications" id="r2" />
                                <Label htmlFor="r2">New clinical complications</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="family_meeting" id="r3" />
                                <Label htmlFor="r3">Family meeting needed first</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="transfer" id="r4" />
                                <Label htmlFor="r4">Transfer to higher level of care</Label>
                            </div>
                        </RadioGroup>
                    </div>

                    <div className="grid gap-2">
                        <Label>Defer duration</Label>
                        <Select value={duration} onValueChange={setDuration}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select duration" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="24h">24 hours</SelectItem>
                                <SelectItem value="48h">48 hours</SelectItem>
                                <SelectItem value="72h">72 hours</SelectItem>
                                <SelectItem value="indefinite">Until further notice</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid gap-2">
                        <Label>Additional Notes (Optional)</Label>
                        <Textarea
                            placeholder="Add clinical context..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Cancel</Button>
                    <Button onClick={handleConfirm}>Confirm Deferral</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
