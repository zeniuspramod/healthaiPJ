"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

interface FamilyHistoryItem {
    relative: string
    condition: string
    notes?: string
}

interface EditFamilyHistoryDialogProps {
    patientId: string
    initialData: FamilyHistoryItem[]
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess: () => void
}

export function EditFamilyHistoryDialog({
    patientId,
    initialData,
    open,
    onOpenChange,
    onSuccess
}: EditFamilyHistoryDialogProps) {
    const [history, setHistory] = useState<FamilyHistoryItem[]>(initialData || [])
    const [loading, setLoading] = useState(false)

    const handleAddItem = () => {
        setHistory([...history, { relative: "", condition: "", notes: "" }])
    }

    const handleRemoveItem = (index: number) => {
        const newHistory = [...history]
        newHistory.splice(index, 1)
        setHistory(newHistory)
    }

    const handleChange = (index: number, field: keyof FamilyHistoryItem, value: string) => {
        const newHistory = [...history]
        newHistory[index] = { ...newHistory[index], [field]: value }
        setHistory(newHistory)
    }

    const handleSubmit = async () => {
        setLoading(true)
        try {
            // Filter out empty items
            const validHistory = history.filter(item => item.relative && item.condition)

            const response = await fetch(`/api/patients/${patientId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ familyHistory: validHistory })
            })

            if (response.ok) {
                toast.success("Family history updated")
                onSuccess()
                onOpenChange(false)
            } else {
                toast.error("Failed to update family history")
            }
        } catch (error) {
            toast.error("Error updating family history")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Edit Family History</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    {history.map((item, index) => (
                        <div key={index} className="grid gap-4 p-4 border rounded-lg relative bg-slate-50">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute top-2 right-2 h-6 w-6 text-muted-foreground hover:text-destructive"
                                onClick={() => handleRemoveItem(index)}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label>Relative</Label>
                                    <Select
                                        value={item.relative}
                                        onValueChange={(val) => handleChange(index, "relative", val)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select relative" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Father">Father</SelectItem>
                                            <SelectItem value="Mother">Mother</SelectItem>
                                            <SelectItem value="Brother">Brother</SelectItem>
                                            <SelectItem value="Sister">Sister</SelectItem>
                                            <SelectItem value="Grandfather (Paternal)">Grandfather (Paternal)</SelectItem>
                                            <SelectItem value="Grandmother (Paternal)">Grandmother (Paternal)</SelectItem>
                                            <SelectItem value="Grandfather (Maternal)">Grandfather (Maternal)</SelectItem>
                                            <SelectItem value="Grandmother (Maternal)">Grandmother (Maternal)</SelectItem>
                                            <SelectItem value="Uncle">Uncle</SelectItem>
                                            <SelectItem value="Aunt">Aunt</SelectItem>
                                            <SelectItem value="Other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid gap-2">
                                    <Label>Condition</Label>
                                    <Input
                                        value={item.condition}
                                        onChange={(e) => handleChange(index, "condition", e.target.value)}
                                        placeholder="e.g. Diabetes, Hypertension"
                                    />
                                </div>
                            </div>
                            <div className="grid gap-2">
                                <Label>Notes</Label>
                                <Textarea
                                    value={item.notes}
                                    onChange={(e) => handleChange(index, "notes", e.target.value)}
                                    placeholder="Additional details (e.g. age of onset)"
                                    className="h-20"
                                />
                            </div>
                        </div>
                    ))}
                    <Button variant="outline" onClick={handleAddItem} className="w-full">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Record
                    </Button>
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
