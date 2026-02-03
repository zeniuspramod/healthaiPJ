/**
 * Lab Order Details Dialog Component
 *
 * Purpose: Display detailed information about a lab order
 *
 * Features:
 * - Shows order information (order number, date, status, priority)
 * - Displays patient information
 * - Lists ordered tests/items
 * - Shows clinical notes if available
 */

"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@healthai/ui"
import { FileText, Loader2, Calendar, User, TestTube, AlertCircle } from "lucide-react"
import { formatDateTime } from "@/lib/utils/date-utils"
import { LabOrder } from "@/lib/types"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

interface LabOrderDetailsDialogProps {
  orderId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface LabOrderDetails extends LabOrder {
  items?: Array<{
    id: string
    test?: {
      id: string
      name: string
      code: string
    }
    package?: {
      id: string
      name: string
      code: string
    }
  }>
  clinicalNotes?: string
  doctor?: {
    id: string
    firstName: string
    lastName: string
  }
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

/**
 * LabOrderDetailsDialog Component
 *
 * Displays detailed information about a lab order in a dialog
 */
export function LabOrderDetailsDialog({ orderId, open, onOpenChange }: LabOrderDetailsDialogProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  const [order, setOrder] = useState<LabOrderDetails | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS
  // ==========================================================================

  /**
   * Effect: Fetch order details when dialog opens
   */
  useEffect(() => {
    if (open && orderId) {
      fetchOrderDetails()
    }
  }, [open, orderId])

  // ==========================================================================
  // SECTION 5: HELPER FUNCTIONS
  // ==========================================================================

  /**
   * Fetch order details from API
   */
  const fetchOrderDetails = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/laboratory/orders/${orderId}`)

      if (!response.ok) {
        throw new Error("Failed to fetch order details")
      }

      const data = await response.json()
      setOrder(data)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An error occurred"
      setError(errorMessage)
      console.error("Error fetching order details:", err)
    } finally {
      setLoading(false)
    }
  }

  /**
   * Get status badge variant
   */
  const getStatusVariant = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
      case "verified":
        return "default"
      case "pending":
      case "ordered":
        return "secondary"
      case "in-progress":
      case "processing":
        return "outline"
      case "cancelled":
        return "destructive"
      default:
        return "outline"
    }
  }

  /**
   * Get priority badge variant
   */
  const getPriorityVariant = (priority: string) => {
    switch (priority.toLowerCase()) {
      case "urgent":
      case "stat":
        return "destructive"
      case "routine":
        return "secondary"
      default:
        return "outline"
    }
  }

  // ==========================================================================
  // SECTION 6: RENDER LOGIC
  // ==========================================================================

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Lab Order Details
          </DialogTitle>
          <DialogDescription>View detailed information about this lab order</DialogDescription>
        </DialogHeader>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-3 text-muted-foreground">Loading order details...</span>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-700">Failed to load order details</p>
              <p className="text-sm text-red-600">{error}</p>
            </div>
            <Button variant="outline" size="sm" onClick={fetchOrderDetails}>
              Retry
            </Button>
          </div>
        )}

        {/* Order Details */}
        {order && !loading && !error && (
          <div className="space-y-4">
            {/* Order Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Order Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Order Number</p>
                    <p className="font-medium">{order.orderNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Order Date</p>
                    <p className="font-medium">
                      <Calendar className="inline h-4 w-4 mr-1" />
                      {formatDateTime(new Date(order.orderDate))}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <Badge variant={getStatusVariant(order.status)} className="capitalize mt-1">
                      {order.status}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Priority</p>
                    <Badge variant={getPriorityVariant(order.priority)} className="capitalize mt-1">
                      {order.priority}
                    </Badge>
                  </div>
                </div>

                {order.doctor && (
                  <div>
                    <p className="text-sm text-muted-foreground">Ordered By</p>
                    <p className="font-medium">
                      <User className="inline h-4 w-4 mr-1" />
                      Dr. {order.doctor.firstName} {order.doctor.lastName}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Tests/Items */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <TestTube className="h-4 w-4" />
                  Ordered Tests
                </CardTitle>
              </CardHeader>
              <CardContent>
                {order.items && order.items.length > 0 ? (
                  <div className="space-y-2">
                    {order.items.map((item, index) => (
                      <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{item.test?.name || item.package?.name || "Unknown Test"}</p>
                          <p className="text-sm text-muted-foreground">
                            {item.test?.code || item.package?.code || "N/A"}
                          </p>
                        </div>
                        <Badge variant="outline">{index + 1}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No test information available</p>
                )}
              </CardContent>
            </Card>

            {/* Clinical Notes */}
            {order.clinicalNotes && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Clinical Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm whitespace-pre-wrap">{order.clinicalNotes}</p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default LabOrderDetailsDialog
