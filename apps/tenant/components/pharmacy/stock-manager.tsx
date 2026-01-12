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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { useToast } from "@healthai/ui"
import { PackagePlus } from "lucide-react"

interface StockManagerProps {
    medicationId: string
    medicationName: string
    currentStock: number
    onUpdate?: () => void
}

export function StockManager({
    medicationId,
    medicationName,
    currentStock,
    onUpdate,
}: StockManagerProps) {
    const { toast } = useToast()
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [type, setType] = useState("purchase")
    const [quantity, setQuantity] = useState("")
    const [notes, setNotes] = useState("")

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const res = await fetch("/api/pharmacy/inventory", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    medicationId,
                    type,
                    quantity,
                    notes,
                }),
            })

            if (!res.ok) {
                throw new Error("Failed to update stock")
            }

            toast({
                title: "Stock updated",
                description: `Successfully updated stock for ${medicationName}`,
            })

            setOpen(false)
            setQuantity("")
            setNotes("")
            if (onUpdate) onUpdate()
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to update stock. Please try again.",
                variant: "destructive",
            })
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <PackagePlus className="mr-2 h-4 w-4" />
                    Manage Stock
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Manage Stock</DialogTitle>
                    <DialogDescription>
                        Update stock levels for {medicationName}. Current stock: {currentStock}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="type" className="text-right">
                                Type
                            </Label>
                            <Select value={type} onValueChange={setType}>
                                <SelectTrigger className="col-span-3">
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="purchase">Purchase (Add)</SelectItem>
                                    <SelectItem value="return">Return (Add)</SelectItem>
                                    <SelectItem value="dispensed">Dispensed (Remove)</SelectItem>
                                    <SelectItem value="expired">Expired (Remove)</SelectItem>
                                    <SelectItem value="adjustment">Adjustment (Remove)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="quantity" className="text-right">
                                Quantity
                            </Label>
                            <Input
                                id="quantity"
                                type="number"
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                className="col-span-3"
                                min="1"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="notes" className="text-right">
                                Notes
                            </Label>
                            <Textarea
                                id="notes"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="col-span-3"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={loading}>
                            {loading ? "Updating..." : "Update Stock"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
