"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Separator } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { toast } from "sonner"
import { Check, ChevronsUpDown, Plus, ShoppingCart, Loader2, Search, Minus, X, Trash2, Save, Filter, Barcode, AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"
// import { downloadInvoice } from "@/lib/pdf/invoice-generator"
import { Card, CardContent } from "@healthai/ui"

interface NewSaleDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess: () => void
    medications: any[]
    patients: any[]
}

interface CartItem {
    medicationId: string
    medicationName: string
    unitPrice: number
    availableStock: number
    quantity: number
    batchNumber?: string
    expiryDate?: string
}

export function NewSaleDialog({ open, onOpenChange, onSuccess, medications, patients }: NewSaleDialogProps) {
    const [selectedPatient, setSelectedPatient] = useState<any>(null)
    const [patientComboboxOpen, setPatientComboboxOpen] = useState(false)
    const [cart, setCart] = useState<CartItem[]>([])
    const [notes, setNotes] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")
    const [barcodeInput, setBarcodeInput] = useState("")
    const [prescriptionId, setPrescriptionId] = useState("")
    const [categoryFilter, setCategoryFilter] = useState("all")
    const [stockFilter, setStockFilter] = useState("all")

    const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    const tax = subtotal * 0.05
    const total = subtotal + tax

    useEffect(() => {
        if (!open) {
            setSelectedPatient(null)
            setCart([])
            setNotes("")
            setSearchQuery("")
            setBarcodeInput("")
            setPrescriptionId("")
            setCategoryFilter("all")
            setStockFilter("all")
        }
    }, [open])

    const handleAddToCart = (medication: any) => {
        if (medication.stockQuantity <= 0) {
            toast.error("Item is out of stock")
            return
        }

        const existingItem = cart.find((item) => item.medicationId === medication.id)

        if (existingItem) {
            if (existingItem.quantity >= medication.stockQuantity) {
                toast.error(`Only ${medication.stockQuantity} units available`)
                return
            }
            setCart(cart.map(item =>
                item.medicationId === medication.id
                    ? { ...item, quantity: item.quantity + 1 }
                    : item
            ))
        } else {
            setCart([...cart, {
                medicationId: medication.id,
                medicationName: medication.name,
                unitPrice: medication.unitPrice,
                availableStock: medication.stockQuantity,
                quantity: 1,
                batchNumber: medication.batchNumber || "N/A",
                expiryDate: medication.expiryDate || "N/A"
            }])
        }
        toast.success("Added to cart")
    }

    const handleRemoveFromCart = (medicationId: string) => {
        setCart(cart.filter((item) => item.medicationId !== medicationId))
        toast.success("Removed from cart")
    }

    const handleUpdateQuantity = (medicationId: string, delta: number) => {
        const item = cart.find((i) => i.medicationId === medicationId)
        if (!item) return

        const newQuantity = item.quantity + delta

        if (newQuantity <= 0) {
            handleRemoveFromCart(medicationId)
            return
        }

        if (newQuantity > item.availableStock) {
            toast.error(`Only ${item.availableStock} units available`)
            return
        }

        setCart(cart.map((i) => (i.medicationId === medicationId ? { ...i, quantity: newQuantity } : i)))
    }

    const handleClearCart = () => {
        setCart([])
        toast.success("Cart cleared")
    }

    const handleBarcodeSearch = () => {
        if (!barcodeInput.trim()) return

        const medication = medications.find(med =>
            med.barcode === barcodeInput ||
            med.sku === barcodeInput
        )

        if (medication) {
            handleAddToCart(medication)
            setBarcodeInput("")
        } else {
            toast.error("Medication not found with this barcode")
        }
    }

    const handleSubmit = async () => {
        if (!selectedPatient) {
            toast.error("Please select a patient")
            return
        }

        if (cart.length === 0) {
            toast.error("Cart is empty")
            return
        }

        setIsSubmitting(true)
        try {
            const res = await fetch("/api/pharmacy/sales", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    patientId: selectedPatient.id,
                    items: cart.map((item) => ({
                        medicationId: item.medicationId,
                        quantity: item.quantity,
                        batchNumber: item.batchNumber,
                    })),
                    paymentMethod: "dispensed",
                    notes,
                    prescriptionId: prescriptionId || null,
                    transactionType: "dispense"
                }),
            })

            if (!res.ok) {
                const errorData = await res.json()
                throw new Error(errorData.error || "Failed to dispense medication")
            }

            const transaction = await res.json()
            toast.success("Medication dispensed successfully!")

            const invoiceData = {
                transactionId: transaction.id,
                date: new Date(transaction.transactionDate).toLocaleDateString(),
                patientName: `${transaction.patient.firstName} ${transaction.patient.lastName}`,
                patientMRN: transaction.patient.mrn,
                items: transaction.items.map((item: any) => ({
                    medicationName: item.medicationName,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    total: item.total,
                })),
                subtotal: transaction.subtotal,
                tax: transaction.tax,
                total: transaction.total,
                paymentMethod: "Dispensed",
                paymentStatus: transaction.paymentStatus,
            }

            //downloadInvoice(invoiceData)
            onSuccess()
            onOpenChange(false)
        } catch (error: any) {
            toast.error(error.message)
        } finally {
            setIsSubmitting(false)
        }
    }

    const filteredMedications = medications.filter(med => {
        const matchesSearch = med.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
            med.status !== "expired"

        const matchesCategory = categoryFilter === "all" || med.category === categoryFilter

        const matchesStock = stockFilter === "all" ||
            (stockFilter === "in-stock" && med.stockQuantity > 10) ||
            (stockFilter === "low-stock" && med.stockQuantity > 0 && med.stockQuantity <= 10) ||
            (stockFilter === "out-of-stock" && med.stockQuantity === 0)

        return matchesSearch && matchesCategory && matchesStock
    })

    const isNearExpiry = (expiryDate: string) => {
        if (!expiryDate || expiryDate === "N/A") return false
        const expiry = new Date(expiryDate)
        const today = new Date()
        const daysUntilExpiry = Math.floor((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        return daysUntilExpiry <= 90 && daysUntilExpiry > 0
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="!max-w-[95vw] h-[90vh] p-0 gap-0 flex flex-col bg-background"
                showCloseButton={false}
            >
                <div className="flex flex-1 h-full overflow-hidden">
                    {/* Left Side - Medication Catalog */}
                    <div className="flex-1 flex flex-col border-r bg-muted/10 overflow-hidden">
                        {/* Header with Search and Filters */}
                        <div className="p-4 border-b bg-background space-y-3 shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="relative flex-1">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Search medications..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="pl-9 h-10"
                                    />
                                </div>
                                <Badge variant="outline" className="h-10 px-3">
                                    {filteredMedications.length} Items
                                </Badge>
                            </div>

                            <div className="flex items-center gap-2">
                                <div className="relative flex-1">
                                    <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Scan or enter barcode..."
                                        value={barcodeInput}
                                        onChange={(e) => setBarcodeInput(e.target.value)}
                                        onKeyDown={(e) => e.key === "Enter" && handleBarcodeSearch()}
                                        className="pl-9 h-9 text-sm"
                                    />
                                </div>

                                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                                    <SelectTrigger className="w-[140px] h-9">
                                        <Filter className="h-3.5 w-3.5 mr-2" />
                                        <SelectValue placeholder="Category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Categories</SelectItem>
                                        <SelectItem value="antibiotic">Antibiotics</SelectItem>
                                        <SelectItem value="analgesic">Analgesics</SelectItem>
                                        <SelectItem value="antidiabetic">Antidiabetic</SelectItem>
                                        <SelectItem value="cardiovascular">Cardiovascular</SelectItem>
                                    </SelectContent>
                                </Select>

                                <Select value={stockFilter} onValueChange={setStockFilter}>
                                    <SelectTrigger className="w-[130px] h-9">
                                        <SelectValue placeholder="Stock" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Stock</SelectItem>
                                        <SelectItem value="in-stock">In Stock</SelectItem>
                                        <SelectItem value="low-stock">Low Stock</SelectItem>
                                        <SelectItem value="out-of-stock">Out of Stock</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Medication List */}
                        <div className="flex-1 overflow-y-auto p-4">
                            <div className="grid grid-cols-2 gap-3">
                                {filteredMedications.map((med) => (
                                    <Card
                                        key={med.id}
                                        className={cn(
                                            "cursor-pointer transition-all hover:border-orange-500 hover:shadow-md",
                                            med.stockQuantity === 0 && "opacity-50 cursor-not-allowed"
                                        )}
                                        onClick={() => handleAddToCart(med)}
                                    >
                                        <CardContent className="p-3">
                                            <div className="flex justify-between items-start gap-2 mb-2">
                                                <h3 className="font-semibold text-sm line-clamp-1 flex-1">{med.name}</h3>
                                                <Badge
                                                    variant={med.stockQuantity > 10 ? "secondary" : med.stockQuantity > 0 ? "outline" : "destructive"}
                                                    className="shrink-0 text-xs"
                                                >
                                                    {med.stockQuantity}
                                                </Badge>
                                            </div>
                                            <p className="text-xs text-muted-foreground mb-2 line-clamp-1">
                                                {med.genericName || "Generic"}
                                            </p>
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-orange-600">${med.unitPrice.toFixed(2)}</span>
                                                <div className="text-xs text-muted-foreground space-y-0.5">
                                                    {med.batchNumber && (
                                                        <div className="flex items-center gap-1">
                                                            <span className="font-medium">Batch:</span> {med.batchNumber}
                                                        </div>
                                                    )}
                                                    {med.expiryDate && (
                                                        <div className={cn(
                                                            "flex items-center gap-1",
                                                            isNearExpiry(med.expiryDate) && "text-orange-600 font-medium"
                                                        )}>
                                                            {isNearExpiry(med.expiryDate) && <AlertTriangle className="h-3 w-3" />}
                                                            <span>Exp: {new Date(med.expiryDate).toLocaleDateString('en-US', { month: '2-digit', year: 'numeric' })}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Right Side - Dispense Cart */}
                    <div className="w-[500px] flex flex-col bg-background shadow-xl">
                        {/* Header */}
                        <div className="p-4 border-b flex items-center justify-between bg-orange-50">
                            <div className="font-semibold text-lg flex items-center gap-2 text-orange-700">
                                <ShoppingCart className="h-5 w-5" />
                                Dispense Cart
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
                                <X className="h-4 w-4" />
                            </Button>
                        </div>

                        {/* Patient Selector */}
                        <div className="p-4 border-b bg-muted/10 space-y-3">
                            <div>
                                <Label className="mb-2 block text-xs uppercase text-muted-foreground font-semibold">Customer</Label>
                                <Popover open={patientComboboxOpen} onOpenChange={setPatientComboboxOpen}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            className="w-full justify-between"
                                        >
                                            {selectedPatient
                                                ? `${selectedPatient.firstName} ${selectedPatient.lastName}`
                                                : "Select Patient..."}
                                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[450px] p-0">
                                        <Command>
                                            <CommandInput placeholder="Search patient..." />
                                            <CommandList>
                                                <CommandEmpty>No patient found.</CommandEmpty>
                                                <CommandGroup>
                                                    {patients.map((patient) => (
                                                        <CommandItem
                                                            key={patient.id}
                                                            value={`${patient.firstName} ${patient.lastName} ${patient.mrn}`}
                                                            onSelect={() => {
                                                                setSelectedPatient(patient)
                                                                setPatientComboboxOpen(false)
                                                            }}
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    selectedPatient?.id === patient.id ? "opacity-100" : "opacity-0"
                                                                )}
                                                            />
                                                            <div>
                                                                <div className="font-medium">{patient.firstName} {patient.lastName}</div>
                                                                <div className="text-xs text-muted-foreground">{patient.mrn}</div>
                                                            </div>
                                                        </CommandItem>
                                                    ))}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </div>

                            <div>
                                <Label className="mb-2 block text-xs uppercase text-muted-foreground font-semibold">
                                    Prescription ID (Optional)
                                </Label>
                                <Input
                                    placeholder="Enter prescription reference..."
                                    value={prescriptionId}
                                    onChange={(e) => setPrescriptionId(e.target.value)}
                                    className="h-9"
                                />
                            </div>
                        </div>

                        {/* Cart Items */}
                        <div className="flex-1 overflow-y-auto p-4">
                            {cart.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
                                    <ShoppingCart className="h-12 w-12 mb-4" />
                                    <p>Cart is empty</p>
                                    <p className="text-xs mt-1">Click on medications to add</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {cart.map((item) => (
                                        <div key={item.medicationId} className="p-3 border rounded-lg bg-card shadow-sm space-y-2">
                                            <div className="flex justify-between items-start">
                                                <div className="flex-1">
                                                    <div className="font-medium text-sm">{item.medicationName}</div>
                                                    <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                                                        <div>Batch: {item.batchNumber}</div>
                                                        <div className={cn(
                                                            isNearExpiry(item.expiryDate || "") && "text-orange-600 font-medium flex items-center gap-1"
                                                        )}>
                                                            {isNearExpiry(item.expiryDate || "") && <AlertTriangle className="h-3 w-3" />}
                                                            Exp: {item.expiryDate}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-bold text-orange-600">${(item.unitPrice * item.quantity).toFixed(2)}</div>
                                                    <div className="text-xs text-muted-foreground">${item.unitPrice.toFixed(2)} / unit</div>
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-1 bg-muted rounded p-0.5">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7"
                                                        onClick={() => handleUpdateQuantity(item.medicationId, -1)}
                                                    >
                                                        <Minus className="h-3 w-3" />
                                                    </Button>
                                                    <span className="w-10 text-center text-sm font-medium">{item.quantity}</span>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7"
                                                        onClick={() => handleUpdateQuantity(item.medicationId, 1)}
                                                    >
                                                        <Plus className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 text-destructive hover:text-destructive"
                                                    onClick={() => handleRemoveFromCart(item.medicationId)}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Footer / Checkout */}
                        <div className="p-4 bg-muted/30 border-t space-y-4">
                            <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span>${subtotal.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Tax (5%)</span>
                                    <span>${tax.toFixed(2)}</span>
                                </div>
                                <Separator />
                                <div className="flex justify-between text-xl font-bold">
                                    <span>Total</span>
                                    <span className="text-orange-600">${total.toFixed(2)}</span>
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    className="flex-1"
                                    onClick={handleClearCart}
                                    disabled={cart.length === 0}
                                >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Clear Cart
                                </Button>
                                <Button
                                    variant="outline"
                                    className="flex-1"
                                    disabled={cart.length === 0}
                                >
                                    <Save className="h-4 w-4 mr-2" />
                                    Save Draft
                                </Button>
                            </div>

                            <Button
                                className="w-full h-12 text-lg bg-orange-600 hover:bg-orange-700"
                                onClick={handleSubmit}
                                disabled={isSubmitting || cart.length === 0 || !selectedPatient}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="h-5 w-5 animate-spin mr-2" />
                                        Processing...
                                    </>
                                ) : (
                                    "Dispense Medication"
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
