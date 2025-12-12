"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { Search, ShoppingCart, Trash2, Lock, AlertCircle } from "lucide-react"
import { useLicenseValidation } from "@/lib/hooks/use-license-validation"

interface Medication {
    id: string
    name: string
    unitPrice: number
    stockQuantity: number
}

interface CartItem extends Medication {
    quantity: number
}

export function POSInterface() {
    const { toast } = useToast()
    const [medications, setMedications] = useState<Medication[]>([])
    const [cart, setCart] = useState<CartItem[]>([])
    const [search, setSearch] = useState("")
    const [patientId, setPatientId] = useState("")
    const [loading, setLoading] = useState(false)
    
    // License validation for pharmacy feature
    const { hasFeature: hasPharmacy, isLoading: licenseLoading, warningMessage } = useLicenseValidation('pharmacy')

    useEffect(() => {
        fetchMedications()
    }, [search])

    const fetchMedications = async () => {
        try {
            let url = "/api/pharmacy/medications?status=in-stock"
            if (search) url += `&search=${search}`
            const res = await fetch(url)
            const data = await res.json()
            setMedications(data)
        } catch (error) {
            console.error("Failed to fetch medications", error)
        }
    }

    const addToCart = (medication: Medication) => {
        setCart((prev) => {
            const existing = prev.find((item) => item.id === medication.id)
            if (existing) {
                return prev.map((item) =>
                    item.id === medication.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                )
            }
            return [...prev, { ...medication, quantity: 1 }]
        })
    }

    const removeFromCart = (id: string) => {
        setCart((prev) => prev.filter((item) => item.id !== id))
    }

    const updateQuantity = (id: string, quantity: number) => {
        if (quantity < 1) return
        setCart((prev) =>
            prev.map((item) => (item.id === id ? { ...item, quantity } : item))
        )
    }

    const totalAmount = cart.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0
    )

    const handleCheckout = async () => {
        if (!patientId) {
            toast({
                title: "Patient required",
                description: "Please enter a Patient ID.",
                variant: "destructive",
            })
            return
        }

        setLoading(true)
        try {
            const res = await fetch("/api/pharmacy/transactions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    patientId,
                    items: cart.map((item) => ({
                        description: item.name,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                    })),
                    totalAmount,
                    paymentMethod: "cash", // Default for now
                }),
            })

            if (!res.ok) throw new Error("Transaction failed")

            toast({
                title: "Transaction successful",
                description: "Invoice created and payment recorded.",
            })

            setCart([])
            setPatientId("")
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to process transaction.",
                variant: "destructive",
            })
        } finally {
            setLoading(false)
        }
    }

    // Show license error if pharmacy feature is not available
    if (!hasPharmacy && !licenseLoading) {
        return (
            <Card className="w-full">
                <CardContent className="flex flex-col items-center justify-center py-12">
                    <div className="bg-destructive/10 p-4 rounded-full w-20 h-20 mb-6 flex items-center justify-center">
                        <Lock className="h-10 w-10 text-destructive" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Pharmacy POS Not Available</h3>
                    <p className="text-muted-foreground text-center max-w-md">
                        Your current subscription does not include pharmacy POS features. Please contact your administrator to upgrade your plan.
                    </p>
                </CardContent>
            </Card>
        )
    }

    return (
        <div className="space-y-4">
            {/* License warning banner */}
            {warningMessage && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-yellow-800">
                        <AlertCircle className="h-4 w-4" />
                        <span className="text-sm">{warningMessage}</span>
                    </div>
                </div>
            )}
            
            <div className="grid gap-4 md:grid-cols-2">
            <Card className="h-[600px] flex flex-col">
                <CardHeader>
                    <CardTitle>Select Medications</CardTitle>
                    <div className="relative">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-8"
                        />
                    </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-auto">
                    <div className="space-y-2">
                        {medications.map((med) => (
                            <div
                                key={med.id}
                                className="flex items-center justify-between p-2 border rounded hover:bg-accent cursor-pointer"
                                onClick={() => addToCart(med)}
                            >
                                <div>
                                    <div className="font-medium">{med.name}</div>
                                    <div className="text-sm text-muted-foreground">
                                        Stock: {med.stockQuantity}
                                    </div>
                                </div>
                                <div className="font-bold">${med.unitPrice.toFixed(2)}</div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            <Card className="h-[600px] flex flex-col">
                <CardHeader>
                    <CardTitle>Current Sale</CardTitle>
                    <Input
                        placeholder="Patient ID"
                        value={patientId}
                        onChange={(e) => setPatientId(e.target.value)}
                    />
                </CardHeader>
                <CardContent className="flex-1 overflow-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Item</TableHead>
                                <TableHead>Qty</TableHead>
                                <TableHead>Price</TableHead>
                                <TableHead></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {cart.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell>{item.name}</TableCell>
                                    <TableCell>
                                        <Input
                                            type="number"
                                            value={item.quantity}
                                            onChange={(e) =>
                                                updateQuantity(item.id, parseInt(e.target.value))
                                            }
                                            className="w-16 h-8"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        ${(item.unitPrice * item.quantity).toFixed(2)}
                                    </TableCell>
                                    <TableCell>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeFromCart(item.id)}
                                        >
                                            <Trash2 className="h-4 w-4 text-red-500" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter className="flex-col space-y-4 border-t pt-4">
                    <div className="flex justify-between w-full text-lg font-bold">
                        <span>Total</span>
                        <span>${totalAmount.toFixed(2)}</span>
                    </div>
                    <Button
                        className="w-full"
                        size="lg"
                        onClick={handleCheckout}
                        disabled={cart.length === 0 || loading || licenseLoading}
                    >
                        <ShoppingCart className="mr-2 h-4 w-4" />
                        {loading ? "Processing..." : licenseLoading ? "Loading..." : "Complete Sale"}
                    </Button>
                </CardFooter>
            </Card>
            </div>
        </div>
    )
}
