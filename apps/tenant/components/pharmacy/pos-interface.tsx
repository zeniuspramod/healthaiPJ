/**
 * POS Interface Component
 *
 * Point of Sale interface for pharmacy medication sales
 * Follows the 8-section component template structure
 */

"use client"

import { useState, useEffect } from "react"
import {
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from "@healthai/ui"
import { Search, ShoppingCart, Trash2, Loader2 } from "lucide-react"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Medication item from inventory
 */
interface Medication {
  id: string
  name: string
  unitPrice: number
  stockQuantity: number
}

/**
 * Cart item with quantity
 */
interface CartItem extends Medication {
  quantity: number
}

/**
 * Component props interface
 */
interface POSInterfaceProps {
  // No props currently needed
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

/**
 * POSInterface Component
 *
 * Purpose: Point of Sale interface for pharmacy medication sales
 *
 * Features:
 * - Search and select medications from inventory
 * - Add items to cart with quantity management
 * - Process transactions with patient ID
 * - Real-time stock availability display
 *
 * Usage:
 * ```tsx
 * <POSInterface />
 * ```
 */
export function POSInterface({}: POSInterfaceProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  const { toast } = useToast()

  // Medication inventory state
  const [medications, setMedications] = useState<Medication[]>([])
  const [search, setSearch] = useState("")

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([])
  const [patientId, setPatientId] = useState("")

  // UI state
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS
  // ==========================================================================

  /**
   * Effect: Fetch medications when search changes
   * Runs: On mount and when search value changes
   */
  useEffect(() => {
    fetchMedications()
  }, [search])

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle adding medication to cart
   *
   * @param medication - Medication to add to cart
   */
  const handleAddToCart = (medication: Medication) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === medication.id)
      if (existing) {
        return prev.map((item) => (item.id === medication.id ? { ...item, quantity: item.quantity + 1 } : item))
      }
      return [...prev, { ...medication, quantity: 1 }]
    })
  }

  /**
   * Handle removing item from cart
   *
   * @param id - Medication ID to remove
   */
  const handleRemoveFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id))
  }

  /**
   * Handle updating item quantity in cart
   *
   * @param id - Medication ID
   * @param quantity - New quantity
   */
  const handleUpdateQuantity = (id: string, quantity: number) => {
    if (quantity < 1) return
    setCart((prev) => prev.map((item) => (item.id === id ? { ...item, quantity } : item)))
  }

  /**
   * Handle checkout and process transaction
   */
  const handleCheckout = async () => {
    // Validation
    if (!patientId) {
      toast({
        title: "Patient required",
        description: "Please enter a Patient ID.",
        variant: "destructive",
      })
      return
    }

    if (cart.length === 0) {
      toast({
        title: "Cart empty",
        description: "Please add items to cart before checkout.",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    setError(null)

    try {
      const totalAmount = calculateTotal()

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
          paymentMethod: "cash",
        }),
      })

      if (!res.ok) {
        throw new Error("Transaction failed")
      }

      toast({
        title: "Transaction successful",
        description: "Invoice created and payment recorded.",
      })

      // Reset state
      setCart([])
      setPatientId("")
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to process transaction"
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS
  // ==========================================================================

  /**
   * Fetch medications from API
   */
  const fetchMedications = async () => {
    try {
      let url = "/api/pharmacy/medications?status=in-stock"
      if (search) url += `&search=${search}`

      const res = await fetch(url)
      if (!res.ok) {
        throw new Error("Failed to fetch medications")
      }

      const data = await res.json()
      setMedications(data)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch medications"
      setError(errorMessage)
    }
  }

  /**
   * Calculate total amount for cart
   */
  const calculateTotal = (): number => {
    return cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  }

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  const totalAmount = calculateTotal()

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Medication Selection Card */}
      <Card className="h-[600px] flex flex-col">
        <CardHeader>
          <CardTitle>Select Medications</CardTitle>
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search medications..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
        </CardHeader>
        <CardContent className="flex-1 overflow-auto">
          <div className="space-y-2">
            {medications.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">No medications found</div>
            ) : (
              medications.map((med) => (
                <div
                  key={med.id}
                  className="flex items-center justify-between p-2 border rounded hover:bg-accent cursor-pointer transition-colors"
                  onClick={() => handleAddToCart(med)}
                >
                  <div>
                    <div className="font-medium">{med.name}</div>
                    <div className="text-sm text-muted-foreground">Stock: {med.stockQuantity}</div>
                  </div>
                  <div className="font-bold">${med.unitPrice.toFixed(2)}</div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Cart and Checkout Card */}
      <Card className="h-[600px] flex flex-col">
        <CardHeader>
          <CardTitle>Current Sale</CardTitle>
          <Input
            placeholder="Patient ID"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            disabled={loading}
          />
        </CardHeader>
        <CardContent className="flex-1 overflow-auto">
          {cart.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              Cart is empty. Add medications to start a sale.
            </div>
          ) : (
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
                        onChange={(e) => handleUpdateQuantity(item.id, parseInt(e.target.value) || 1)}
                        className="w-16 h-8"
                        min="1"
                        disabled={loading}
                      />
                    </TableCell>
                    <TableCell>${(item.unitPrice * item.quantity).toFixed(2)}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveFromCart(item.id)}
                        disabled={loading}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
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
            disabled={cart.length === 0 || loading || !patientId}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <ShoppingCart className="mr-2 h-4 w-4" />
            {loading ? "Processing..." : "Complete Sale"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

// ============================================================================
// SECTION 8: EXPORT
// ============================================================================

export default POSInterface
