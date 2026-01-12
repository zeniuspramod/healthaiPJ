"use client"

import { useState, useEffect } from "react"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { toast } from "sonner"
import { Search, ShoppingCart, Trash2, Plus, Minus, AlertTriangle, Barcode, Filter, Save, X, Check, ChevronsUpDown, Loader2 } from "lucide-react"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { cn } from "@/lib/utils"

interface Medication {
    id: string
    name: string
    genericName?: string
    unitPrice: number
    stockQuantity: number
    batchNumber: string
    expiryDate: string
    category: string
    status: string
}

interface CartItem extends Medication {
    quantity: number
}

interface Patient {
    id: string
    firstName: string
    lastName: string
    mrn: string
}

interface POSInterfaceAdvancedProps {
    prescriptionId?: string
    onComplete?: () => void
}

export function POSInterfaceAdvanced({ prescriptionId, onComplete }: POSInterfaceAdvancedProps = {}) {
    const [medications, setMedications] = useState<Medication[]>([])
    const [patients, setPatients] = useState<Patient[]>([])
    const [cart, setCart] = useState<CartItem[]>([])
    const [discounts, setDiscounts] = useState<any[]>([])
    const [couponCode, setCouponCode] = useState("")
    const [appliedCoupon, setAppliedCoupon] = useState<any>(null)
    const [couponLoading, setCouponLoading] = useState(false)
    const [search, setSearch] = useState("")
    const [selectedCategory, setSelectedCategory] = useState("all")
    const [selectedStatus, setSelectedStatus] = useState("all")
    const [selectedPatientId, setSelectedPatientId] = useState<string>("")
    const [patientOpen, setPatientOpen] = useState(false)
    const [prescriptionRef, setPrescriptionRef] = useState(prescriptionId || "")
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        fetchMedications()
        fetchPatients()
        fetchDiscounts()
    }, [search, selectedCategory, selectedStatus])

    const fetchMedications = async () => {
        try {
            let url = "/api/pharmacy/medications?"
            const params = new URLSearchParams()
            if (search) params.append("search", search)
            if (selectedCategory !== "all") params.append("category", selectedCategory)
            if (selectedStatus !== "all") params.append("status", selectedStatus)

            const res = await fetch(url + params.toString())
            const data = await res.json()
            // Handle both formats: direct array or { data: [...] }
            setMedications(data.medications || [])
        } catch (error) {
            console.error("Failed to fetch medications", error)
        }
    }

    const fetchPatients = async () => {
        try {
            const res = await fetch("/api/patients")
            if (res.ok) {
                const data = await res.json()
                // API returns { success: true, data: [...] }
                setPatients(Array.isArray(data.data) ? data.data : [])
            }
        } catch (error) {
            console.error("Failed to fetch patients", error)
            setPatients([])
        }
    }

    useEffect(() => {
        fetchPatients()
        fetchMedications()
        fetchDiscounts()
    }, [])

    const fetchDiscounts = async () => {
        try {
            const res = await fetch("/api/pharmacy/discounts?activeOnly=true")
            if (res.ok) {
                const data = await res.json()
                setDiscounts(Array.isArray(data) ? data : [])
            }
        } catch (error) {
            console.error("Failed to fetch discounts", error)
            setDiscounts([])
        }
    }

    const applyCoupon = async () => {
        if (!couponCode.trim()) {
            toast.error("Please enter a coupon code")
            return
        }

        setCouponLoading(true)
        try {
            const res = await fetch("/api/pharmacy/coupons/validate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ couponCode: couponCode.toUpperCase() }),
            })

            const data = await res.json()

            if (data.valid) {
                setAppliedCoupon(data.coupon)
                // Add coupon to discounts list so it's applied automatically
                setDiscounts(prev => [...prev, data.coupon])
                toast.success(data.message)
                setCouponCode("")
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            console.error("Failed to validate coupon", error)
            toast.error("Failed to validate coupon code")
        } finally {
            setCouponLoading(false)
        }
    }

    const removeCoupon = () => {
        if (appliedCoupon) {
            setDiscounts(prev => prev.filter(d => d.id !== appliedCoupon.id))
            setAppliedCoupon(null)
            toast.success("Coupon removed")
        }
    }

    const addToCart = (medication: Medication) => {
        console.log('addToCart called with:', medication)
        if (medication.stockQuantity <= 0) {
            console.log('Stock is 0 or less, showing toast')
            toast.error("This medication is currently out of stock.")
            return
        }

        setCart((prev) => {
            const existing = prev.find((item) => item.id === medication.id)
            if (existing) {
                console.log('Item already in cart, incrementing quantity')
                if (existing.quantity >= medication.stockQuantity) {
                    toast.error("Cannot add more than available stock.")
                    return prev
                }
                return prev.map((item) =>
                    item.id === medication.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                )
            }
            console.log('Adding new item to cart')
            return [...prev, { ...medication, quantity: 1 }]
        })
    }

    const removeFromCart = (id: string) => {
        setCart((prev) => prev.filter((item) => item.id !== id))
    }

    const updateQuantity = (id: string, delta: number) => {
        setCart((prev) => {
            return prev.map((item) => {
                if (item.id === id) {
                    const newQuantity = item.quantity + delta
                    if (newQuantity < 1) return item
                    if (newQuantity > item.stockQuantity) {
                        toast.error("Cannot add more than available stock.")
                        return item
                    }
                    return { ...item, quantity: newQuantity }
                }
                return item
            })
        })
    }

    // Calculate discounts for cart items
    const calculateItemDiscount = (item: CartItem) => {
        const itemTotal = item.quantity * item.unitPrice
        let discountAmount = 0

        const applicableDiscounts = discounts.filter((discount: any) => {
            // Check if discount applies to this medication or is store-wide
            if (discount.medicationId && discount.medicationId !== item.id) {
                return false
            }

            // Check quantity requirements
            if (item.quantity < discount.minQuantity) return false
            if (discount.maxQuantity && item.quantity > discount.maxQuantity) return false

            return true
        })

        if (applicableDiscounts.length > 0) {
            const discountCalculations = applicableDiscounts.map((discount: any) => {
                if (discount.discountType === "percentage") {
                    return (itemTotal * discount.discountValue) / 100
                } else {
                    return discount.discountValue
                }
            })

            discountAmount = Math.max(...discountCalculations)
            discountAmount = Math.min(discountAmount, itemTotal)
        }

        return discountAmount
    }

    const originalSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    const totalDiscount = cart.reduce((sum, item) => sum + calculateItemDiscount(item), 0)
    const subtotal = originalSubtotal - totalDiscount
    const tax = subtotal * 0.05
    const totalAmount = subtotal + tax
    const savingsPercentage = originalSubtotal > 0 ? (totalDiscount / originalSubtotal) * 100 : 0

    const handleCheckout = async () => {
        console.log('handleCheckout called', { selectedPatientId, cartLength: cart.length })

        if (!selectedPatientId) {
            console.log('No patient selected, showing toast')
            toast.error("Please select a patient to proceed.")
            return
        }

        if (cart.length === 0) {
            toast.error("Please add medications to the cart before dispensing.")
            return
        }

        console.log('Starting checkout process...')
        setLoading(true)
        try {
            const requestBody = {
                prescriptionOrderId: prescriptionRef || null,
                patientId: selectedPatientId,
                items: cart.map((item) => ({
                    medicationId: item.id,
                    medicationName: item.name,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    total: item.unitPrice * item.quantity,
                })),
                subtotal: subtotal,
                tax: tax,
                total: totalAmount,
                paymentMethod: "cash",
            }
            console.log('Sending transaction request:', requestBody)

            const res = await fetch("/api/pharmacy/transactions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(requestBody),
            })

            console.log('Transaction response status:', res.status)

            if (!res.ok) {
                const errorText = await res.text()
                console.error('Transaction failed:', errorText)

                // Show specific error message from backend
                toast.error(errorText || "Failed to process transaction.")
                return
            }

            const responseData = await res.json()
            console.log('Transaction successful:', responseData)

            // Show success with transaction details
            const successMessage = totalDiscount > 0
                ? `✓ Medication Dispensed Successfully! ${cart.length} item(s) dispensed. Total: $${totalAmount.toFixed(2)} (Saved $${totalDiscount.toFixed(2)}!)`
                : `✓ Medication Dispensed Successfully! ${cart.length} item(s) dispensed. Total: $${totalAmount.toFixed(2)}`
            toast.success(successMessage)

            // Clear cart and reset form
            setCart([])
            setSelectedPatientId("")
            setPrescriptionRef("")

            // Refresh medication inventory to show updated stock
            fetchMedications()

            // Delay closing the dialog to allow user to see the success message
            setTimeout(() => {
                if (onComplete) onComplete()
            }, 1500) // 1.5 second delay
        } catch (error) {
            console.error('Checkout error:', error)
            toast.error("An unexpected error occurred. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    const isExpiringSoon = (dateString: string) => {
        const date = new Date(dateString)
        const today = new Date()
        const threeMonthsFromNow = new Date()
        threeMonthsFromNow.setMonth(today.getMonth() + 3)
        return date < threeMonthsFromNow
    }

    return (
        <div className="grid gap-4 lg:grid-cols-5 h-full overflow-hidden">
            {/* Left Panel: Inventory */}
            <div className="lg:col-span-3 flex flex-col gap-4 min-h-0">
                {/* Search and Filters */}
                <div className="bg-background p-4 rounded-lg border shadow-sm space-y-4">
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search medications..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                        <Badge variant="secondary" className="h-10 px-4 flex items-center justify-center text-sm">
                            {medications.length} Items
                        </Badge>
                    </div>
                    <div className="flex gap-2">
                        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                            <SelectTrigger className="w-[150px]">
                                <Filter className="w-4 h-4 mr-2" />
                                <SelectValue placeholder="Category" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All</SelectItem>
                                <SelectItem value="antibiotic">Antibiotics</SelectItem>
                                <SelectItem value="analgesic">Analgesics</SelectItem>
                                <SelectItem value="antihypertensive">Antihypertensive</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                            <SelectTrigger className="w-[150px]">
                                <SelectValue placeholder="Stock" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Stock</SelectItem>
                                <SelectItem value="in-stock">In Stock</SelectItem>
                                <SelectItem value="low-stock">Low Stock</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Medication Grid */}
                <div className="flex-1 overflow-y-auto pr-2 min-h-0">
                    <div className="grid grid-cols-2 gap-3">
                        {medications.map((med) => (
                            <Card
                                key={med.id}
                                className="cursor-pointer hover:border-primary transition-colors"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    console.log('Medication card clicked:', med.name)
                                    addToCart(med)
                                }}
                            >
                                <CardContent className="p-4">
                                    <div className="flex flex-col gap-2">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className="font-bold text-base truncate">{med.name}</h3>
                                                <p className="text-xs text-muted-foreground truncate">{med.genericName}</p>
                                            </div>
                                            <div className="flex gap-1">
                                                {(() => {
                                                    const medDiscount = discounts.find((d: any) =>
                                                        (d.medicationId === med.id || d.medicationId === null) && d.isActive
                                                    )
                                                    return medDiscount ? (
                                                        <Badge className="bg-green-500 hover:bg-green-600 text-xs px-1.5 py-0.5 h-5">
                                                            {medDiscount.discountType === 'percentage'
                                                                ? `${medDiscount.discountValue}% OFF`
                                                                : `$${medDiscount.discountValue} OFF`}
                                                        </Badge>
                                                    ) : null
                                                })()}
                                                <Badge className="bg-blue-500 hover:bg-blue-600 text-xs px-2 py-0.5 h-6">
                                                    {med.stockQuantity}
                                                </Badge>
                                            </div>
                                        </div>

                                        <div className="flex justify-between items-end mt-2">
                                            <div className="text-lg font-bold text-orange-600">
                                                ${med.unitPrice.toFixed(2)}
                                            </div>
                                            <div className="text-[10px] text-muted-foreground text-right leading-tight">
                                                <div>Batch: {med.batchNumber}</div>
                                                <div className={`flex items-center justify-end gap-1 ${isExpiringSoon(med.expiryDate) ? "text-red-500 font-medium" : ""}`}>
                                                    {isExpiringSoon(med.expiryDate) && <AlertTriangle className="h-3 w-3" />}
                                                    Exp: {new Date(med.expiryDate).toLocaleDateString(undefined, { month: '2-digit', year: 'numeric' })}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Panel: Cart */}
            <div className="lg:col-span-2 h-full min-h-0">
                <Card className="h-full flex flex-col border-none shadow-lg overflow-hidden p-0">
                    <CardHeader className="bg-orange-50 border-b py-3 px-4 shrink-0">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-orange-700 flex items-center gap-2 text-base">
                                <ShoppingCart className="h-5 w-5" />
                                Dispense Cart
                            </CardTitle>
                            <div className="flex gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-orange-600" onClick={() => setCart([])} disabled={cart.length === 0} title="Clear Cart">
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-orange-600" disabled={cart.length === 0} title="Save Draft">
                                    <Save className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col gap-2 p-4 overflow-hidden min-h-0">
                        <div className="space-y-2 shrink-0">
                            <label className="text-xs font-semibold text-muted-foreground uppercase">Patient Name <span className="text-red-500">*</span></label>
                            <Popover open={patientOpen} onOpenChange={setPatientOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        aria-expanded={patientOpen}
                                        className="w-full justify-between text-foreground font-normal"
                                    >
                                        <span className={selectedPatientId ? "text-foreground" : "text-muted-foreground"}>
                                            {selectedPatientId
                                                ? patients.find((patient) => patient.id === selectedPatientId)?.firstName + " " + patients.find((patient) => patient.id === selectedPatientId)?.lastName
                                                : "Select Patient..."}
                                        </span>
                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[300px] p-0">
                                    <Command>
                                        <CommandInput placeholder="Search patient..." />
                                        <CommandList>
                                            <CommandEmpty>No patient found.</CommandEmpty>
                                            <CommandGroup>
                                                {patients.map((patient) => (
                                                    <CommandItem
                                                        key={patient.id}
                                                        value={patient.firstName + " " + patient.lastName}
                                                        onSelect={() => {
                                                            setSelectedPatientId(patient.id === selectedPatientId ? "" : patient.id)
                                                            setPatientOpen(false)
                                                        }}
                                                    >
                                                        <Check
                                                            className={cn(
                                                                "mr-2 h-4 w-4",
                                                                selectedPatientId === patient.id ? "opacity-100" : "opacity-0"
                                                            )}
                                                        />
                                                        {patient.firstName} {patient.lastName} ({patient.mrn})
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                        </div>

                        <div className="space-y-1.5 shrink-0">
                            <label className="text-xs font-semibold text-muted-foreground uppercase">Coupon Code</label>
                            {!appliedCoupon ? (
                                <div className="flex gap-2">
                                    <Input
                                        placeholder="Enter coupon code..."
                                        value={couponCode}
                                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                applyCoupon()
                                            }
                                        }}
                                        className="flex-1 h-9"
                                    />
                                    <Button
                                        onClick={applyCoupon}
                                        disabled={couponLoading}
                                        className="bg-green-600 hover:bg-green-700 h-9 px-3"
                                        size="sm"
                                    >
                                        {couponLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}
                                    </Button>
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 bg-green-50 dark:bg-green-950/30 px-2 py-1.5 rounded border border-green-200 dark:border-green-800">
                                    <Badge className="bg-green-600 text-white text-xs px-1.5 py-0">
                                        {appliedCoupon.code}
                                    </Badge>
                                    <span className="text-xs text-green-700 dark:text-green-400 flex-1 truncate">
                                        Applied
                                    </span>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={removeCoupon}
                                        className="h-5 w-5 p-0 hover:bg-red-100 dark:hover:bg-red-950"
                                    >
                                        <X className="h-3 w-3 text-red-600" />
                                    </Button>
                                </div>
                            )}
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-1 pr-1 min-h-0">
                            {cart.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
                                    <ShoppingCart className="h-12 w-12 mb-2" />
                                    <p>Cart is empty</p>
                                </div>
                            ) : (
                                cart.map((item) => (
                                    <div key={item.id} className="bg-muted/30 p-1.5 rounded-lg border text-sm">
                                        <div className="flex justify-between items-start mb-0.5">
                                            <div>
                                                <span className="font-medium block text-xs">{item.name}</span>
                                                <span className="text-[9px] text-muted-foreground">Batch: {item.batchNumber}</span>
                                            </div>
                                            <div className="text-right">
                                                <span className="font-bold block text-xs">${(item.unitPrice * item.quantity).toFixed(2)}</span>
                                                <span className="text-[9px] text-muted-foreground">${item.unitPrice.toFixed(2)} / unit</span>
                                            </div>
                                        </div>

                                        {isExpiringSoon(item.expiryDate) && (
                                            <div className="flex items-center gap-1 text-[9px] text-red-500 mb-0.5">
                                                <AlertTriangle className="h-2.5 w-2.5" />
                                                Expires: {new Date(item.expiryDate).toLocaleDateString()}
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between mt-0.5">
                                            <div className="flex items-center gap-1 bg-background rounded-md border p-0.5 h-6">
                                                <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => updateQuantity(item.id, -1)}>
                                                    <Minus className="h-2.5 w-2.5" />
                                                </Button>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={item.quantity}
                                                    onChange={(e) => {
                                                        const newQty = parseInt(e.target.value) || 1
                                                        if (newQty > 0) {
                                                            setCart(prev => prev.map(cartItem =>
                                                                cartItem.id === item.id
                                                                    ? { ...cartItem, quantity: newQty }
                                                                    : cartItem
                                                            ))
                                                        }
                                                    }}
                                                    className="w-10 text-center text-xs font-medium bg-transparent border-none focus:outline-none focus:ring-0"
                                                />
                                                <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => updateQuantity(item.id, 1)}>
                                                    <Plus className="h-2.5 w-2.5" />
                                                </Button>
                                            </div>
                                            <Button variant="ghost" size="icon" className="h-5 w-5 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => removeFromCart(item.id)}>
                                                <Trash2 className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </CardContent>

                    <CardFooter className="flex-col gap-2 bg-muted/20 p-2 border-t shrink-0 mt-auto">
                        <div className="w-full space-y-0.5">
                            {totalDiscount > 0 && (
                                <div className="flex justify-between text-xs text-muted-foreground">
                                    <span>Original</span>
                                    <span className="font-mono line-through">${originalSubtotal.toFixed(2)}</span>
                                </div>
                            )}
                            {totalDiscount > 0 && (
                                <div className="flex justify-between text-xs text-green-600 font-medium">
                                    <span>💚 Discount</span>
                                    <span className="font-mono">-${totalDiscount.toFixed(2)}</span>
                                </div>
                            )}
                            <div className="flex justify-between text-xs">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span className="font-mono">${subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                                <span className="text-muted-foreground">Tax (5%)</span>
                                <span className="font-mono">${tax.toFixed(2)}</span>
                            </div>
                            {totalDiscount > 0 && (
                                <div className="flex justify-between text-xs bg-green-50 dark:bg-green-950/30 px-1.5 py-1 rounded font-semibold text-green-700 dark:text-green-400">
                                    <span>🎉 Savings</span>
                                    <span className="font-mono">${totalDiscount.toFixed(2)} ({savingsPercentage.toFixed(0)}%)</span>
                                </div>
                            )}
                            <div className="flex justify-between text-base font-bold text-orange-700 pt-1 border-t mt-1">
                                <span>Total</span>
                                <span className="font-mono">${totalAmount.toFixed(2)}</span>
                            </div>
                        </div>

                        <Button
                            className="w-full bg-orange-600 hover:bg-orange-700 text-white shadow-md"
                            size="lg"
                            onClick={handleCheckout}
                            disabled={cart.length === 0 || loading || !selectedPatientId}
                        >
                            {loading ? "Processing..." : "Dispense Medication"}
                        </Button>
                    </CardFooter>
                </Card>
            </div >
        </div >
    )
}
