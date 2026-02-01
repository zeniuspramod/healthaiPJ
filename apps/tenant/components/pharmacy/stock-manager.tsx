/**
 * Stock Manager Component
 *
 * Dialog for managing medication inventory stock levels
 * Follows the 8-section component template structure
 */

"use client"

import { useState } from "react"
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  useToast,
} from "@healthai/ui"
import { PackagePlus, Loader2, CheckCircle, XCircle } from "lucide-react"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Stock transaction types
 */
type StockTransactionType = "purchase" | "return" | "dispensed" | "expired" | "adjustment"

/**
 * Component props interface
 */
interface StockManagerProps {
  medicationId: string
  medicationName: string
  currentStock: number
  onUpdate?: () => void
}

/**
 * Stock update form data
 */
interface StockUpdateData {
  type: StockTransactionType
  quantity: string
  notes: string
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

/**
 * StockManager Component
 *
 * Purpose: Manage medication inventory stock levels
 *
 * Features:
 * - Add stock (purchase, return)
 * - Remove stock (dispensed, expired, adjustment)
 * - Track stock transactions with notes
 * - Real-time stock level display
 *
 * Usage:
 * ```tsx
 * <StockManager
 *   medicationId="med-123"
 *   medicationName="Aspirin 100mg"
 *   currentStock={50}
 *   onUpdate={handleStockUpdate}
 * />
 * ```
 */
export function StockManager({ medicationId, medicationName, currentStock, onUpdate }: StockManagerProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  const { toast } = useToast()

  // Dialog state
  const [open, setOpen] = useState(false)

  // Form state
  const [formData, setFormData] = useState<StockUpdateData>({
    type: "purchase",
    quantity: "",
    notes: "",
  })

  // UI state
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS
  // ==========================================================================

  // No side effects needed for this component

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle form submission
   *
   * @param e - Form event
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!formData.quantity || parseInt(formData.quantity) < 1) {
      setError("Please enter a valid quantity")
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      const res = await fetch("/api/pharmacy/inventory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          medicationId,
          type: formData.type,
          quantity: parseInt(formData.quantity),
          notes: formData.notes,
        }),
      })

      if (!res.ok) {
        throw new Error("Failed to update stock")
      }

      toast({
        title: "Stock updated",
        description: `Successfully updated stock for ${medicationName}`,
      })

      setSuccess(true)

      // Reset form and close dialog
      handleReset()
      setOpen(false)

      // Notify parent component
      if (onUpdate) onUpdate()
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to update stock"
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

  /**
   * Handle form field change
   *
   * @param field - Field name
   * @param value - New value
   */
  const handleFieldChange = (field: keyof StockUpdateData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setError(null)
  }

  /**
   * Handle form reset
   */
  const handleReset = () => {
    setFormData({
      type: "purchase",
      quantity: "",
      notes: "",
    })
    setError(null)
    setSuccess(false)
  }

  /**
   * Handle dialog open change
   *
   * @param isOpen - New open state
   */
  const handleOpenChange = (isOpen: boolean) => {
    if (!loading) {
      setOpen(isOpen)
      if (!isOpen) {
        handleReset()
      }
    }
  }

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS
  // ==========================================================================

  /**
   * Get transaction type label
   *
   * @param type - Transaction type
   */
  const getTransactionTypeLabel = (type: StockTransactionType): string => {
    const labels: Record<StockTransactionType, string> = {
      purchase: "Purchase (Add)",
      return: "Return (Add)",
      dispensed: "Dispensed (Remove)",
      expired: "Expired (Remove)",
      adjustment: "Adjustment (Remove)",
    }
    return labels[type]
  }

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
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

        {/* Error Display */}
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-md">
            <XCircle className="h-4 w-4 text-red-500" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Success Display */}
        {success && (
          <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-md">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <p className="text-sm text-green-700 dark:text-green-300">Stock updated successfully</p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {/* Transaction Type */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="type" className="text-right">
                Type
              </Label>
              <Select
                value={formData.type}
                onValueChange={(value) => handleFieldChange("type", value)}
                disabled={loading}
              >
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

            {/* Quantity */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="quantity" className="text-right">
                Quantity
              </Label>
              <Input
                id="quantity"
                type="number"
                value={formData.quantity}
                onChange={(e) => handleFieldChange("quantity", e.target.value)}
                className="col-span-3"
                min="1"
                required
                disabled={loading}
                placeholder="Enter quantity"
              />
            </div>

            {/* Notes */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="notes" className="text-right">
                Notes
              </Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleFieldChange("notes", e.target.value)}
                className="col-span-3"
                disabled={loading}
                placeholder="Optional notes about this transaction"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {loading ? "Updating..." : "Update Stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ============================================================================
// SECTION 8: EXPORT
// ============================================================================

export default StockManager
