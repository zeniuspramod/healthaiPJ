"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, Button, Label, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Textarea } from "@healthai/ui"
import { useState } from "react"

interface EditCapacityDialogProps {
    block: any
    open: boolean
    onClose: () => void
    onSuccess: () => void
}

export function EditCapacityDialog({ block, open, onClose, onSuccess }: EditCapacityDialogProps) {
    const [formData, setFormData] = useState({
        totalCapacity: block?.totalCapacity || 12,
        status: block?.status || "available",
        blockReason: block?.blockReason || "",
        isActive: block?.isActive ?? true
    })
    const [loading, setLoading] = useState(false)

    const handleSubmit = async () => {
        setLoading(true)
        try {
            const res = await fetch(`/api/capacity/${block.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (res.ok) {
                onSuccess()
                onClose()
            } else {
                const error = await res.json()
                alert(error.error || "Failed to update capacity block")
            }
        } catch (error) {
            console.error("Error updating capacity:", error)
            alert("Failed to update capacity block")
        } finally {
            setLoading(false)
        }
    }

    if (!block) return null

    const canReduceCapacity = formData.totalCapacity >= block.scheduledCount

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Edit Capacity Block</DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Read-only info */}
                    <div className="grid grid-cols-2 gap-4 text-sm p-3 bg-muted rounded-md">
                        <div>
                            <span className="text-muted-foreground">Date:</span>{" "}
                            <span className="font-medium">{new Date(block.date).toLocaleDateString()}</span>
                        </div>
                        <div>
                            <span className="text-muted-foreground">Time:</span>{" "}
                            <span className="font-medium">{block.hourBlock}</span>
                        </div>
                        <div>
                            <span className="text-muted-foreground">Service:</span>{" "}
                            <span className="font-medium">{block.serviceType}</span>
                        </div>
                        <div>
                            <span className="text-muted-foreground">Scheduled:</span>{" "}
                            <span className="font-medium">{block.scheduledCount}</span>
                        </div>
                    </div>

                    {/* Total Capacity */}
                    <div className="space-y-2">
                        <Label htmlFor="totalCapacity">Total Capacity</Label>
                        <Input
                            id="totalCapacity"
                            type="number"
                            min={block.scheduledCount}
                            value={formData.totalCapacity}
                            onChange={(e) => setFormData({
                                ...formData,
                                totalCapacity: parseInt(e.target.value) || 0
                            })}
                        />
                        {!canReduceCapacity && (
                            <p className="text-sm text-destructive">
                                Cannot reduce below scheduled count ({block.scheduledCount})
                            </p>
                        )}
                    </div>

                    {/* Status */}
                    <div className="space-y-2">
                        <Label htmlFor="status">Status</Label>
                        <Select
                            value={formData.status}
                            onValueChange={(value) => setFormData({
                                ...formData,
                                status: value
                            })}
                        >
                            <SelectTrigger id="status">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="available">Available</SelectItem>
                                <SelectItem value="break">Break</SelectItem>
                                <SelectItem value="blocked">Blocked</SelectItem>
                                <SelectItem value="maintenance">Maintenance</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Reason (if break/blocked/maintenance) */}
                    {formData.status !== "available" && (
                        <div className="space-y-2">
                            <Label htmlFor="blockReason">Reason</Label>
                            <Textarea
                                id="blockReason"
                                value={formData.blockReason}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    blockReason: e.target.value
                                })}
                                placeholder="e.g., Lunch break, Equipment maintenance"
                                rows={3}
                            />
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={loading}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={!canReduceCapacity || loading}
                    >
                        {loading ? "Saving..." : "Save Changes"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
