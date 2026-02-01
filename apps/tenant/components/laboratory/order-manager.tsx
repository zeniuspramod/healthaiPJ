/**
 * Lab Order Manager Component
 *
 * Purpose: Manage laboratory test orders and display recent orders
 *
 * Features:
 * - Create new lab orders with test selection
 * - View recent orders with status
 * - Search and filter available tests
 * - Priority selection (routine, urgent, STAT)
 */

"use client"

import { useEffect, useState } from "react"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
} from "@healthai/ui"
import { Plus, Search, CheckCircle, Loader2 } from "lucide-react"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Lab test interface
 */
interface LabTest {
  id: string
  code: string
  name: string
  category: string
  sampleType: string
  description: string
  price: number
  turnaroundTime: number
  requiresFasting: boolean
}

/**
 * Lab order interface
 */
interface LabOrder {
  id: string
  orderNumber: string
  patient: {
    id: string
    firstName: string
    lastName: string
    mrn: string
  }
  doctor: {
    id: string
    firstName: string
    lastName: string
  }
  orderDate: string
  status: string
  priority: string
  clinicalNotes?: string
}

/**
 * New order form data
 */
interface NewOrderFormData {
  patientId: string
  tests: string[]
  priority: string
  clinicalNotes: string
}

/**
 * Component props interface
 */
interface LabOrderManagerProps {
  // Props can be added here if needed
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

/**
 * LabOrderManager Component
 *
 * Manages laboratory test orders and displays recent orders
 */
export function LabOrderManager({}: LabOrderManagerProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  // UI state
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Data state
  const [tests, setTests] = useState<LabTest[]>([])
  const [orders, setOrders] = useState<LabOrder[]>([])

  // Filter state
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")

  // Form state
  const [newOrder, setNewOrder] = useState<NewOrderFormData>({
    patientId: "",
    tests: [],
    priority: "routine",
    clinicalNotes: "",
  })

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS
  // ==========================================================================

  /**
   * Effect: Fetch tests and orders on mount and when category changes
   * Runs: On mount and when selectedCategory changes
   */
  useEffect(() => {
    fetchTests()
    fetchOrders()
  }, [selectedCategory])

  /**
   * Effect: Debounced search
   * Runs: When searchQuery changes
   */
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchQuery) {
        fetchTests()
      }
    }, 500)

    return () => clearTimeout(timeout)
  }, [searchQuery])

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle creating a new lab order
   */
  const handleCreateOrder = async () => {
    try {
      setError(null)

      // Validation
      if (!newOrder.patientId) {
        setError("Patient ID is required")
        return
      }

      if (newOrder.tests.length === 0) {
        setError("Please select at least one test")
        return
      }

      const response = await fetch("/api/laboratory/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newOrder),
      })

      if (!response.ok) {
        throw new Error("Failed to create order")
      }

      // Success - reset form and close dialog
      setIsDialogOpen(false)
      setNewOrder({
        patientId: "",
        tests: [],
        priority: "routine",
        clinicalNotes: "",
      })

      // Refresh orders list
      await fetchOrders()
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An error occurred"
      setError(errorMessage)
      console.error("LabOrderManager error:", err)
    }
  }

  /**
   * Handle toggling test selection
   */
  const handleToggleTestSelection = (testId: string) => {
    setNewOrder((prev) => ({
      ...prev,
      tests: prev.tests.includes(testId) ? prev.tests.filter((id) => id !== testId) : [...prev.tests, testId],
    }))
  }

  /**
   * Handle form field changes
   */
  const handleFieldChange = (field: keyof NewOrderFormData, value: string | string[]) => {
    setNewOrder((prev) => ({ ...prev, [field]: value }))
  }

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS
  // ==========================================================================

  /**
   * Fetch available lab tests
   */
  const fetchTests = async () => {
    try {
      const params = new URLSearchParams()
      if (selectedCategory !== "all") {
        params.append("category", selectedCategory)
      }
      if (searchQuery) {
        params.append("search", searchQuery)
      }

      const response = await fetch(`/api/laboratory/tests?${params}`)
      if (response.ok) {
        const data = await response.json()
        setTests(data)
      }
    } catch (err) {
      console.error("Error fetching tests:", err)
    } finally {
      setLoading(false)
    }
  }

  /**
   * Fetch lab orders
   */
  const fetchOrders = async () => {
    try {
      const response = await fetch("/api/laboratory/orders")
      if (response.ok) {
        const data = await response.json()
        setOrders(data)
      }
    } catch (err) {
      console.error("Error fetching orders:", err)
    }
  }

  /**
   * Get status badge color
   */
  const getStatusColor = (status: string): string => {
    switch (status) {
      case "completed":
        return "bg-green-500"
      case "in-progress":
        return "bg-blue-500"
      case "sample-collected":
        return "bg-purple-500"
      case "ordered":
        return "bg-yellow-500"
      default:
        return "bg-gray-500"
    }
  }

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Laboratory Orders</h2>
          <p className="text-muted-foreground">Manage lab test orders and results</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Lab Order
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Lab Order</DialogTitle>
              <DialogDescription>Select tests and patient information</DialogDescription>
            </DialogHeader>

            {/* Error Display */}
            {error && (
              <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="patientId">Patient ID</Label>
                <Input
                  id="patientId"
                  placeholder="Enter patient ID"
                  value={newOrder.patientId}
                  onChange={(e) => handleFieldChange("patientId", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <Select value={newOrder.priority} onValueChange={(value) => handleFieldChange("priority", value)}>
                  <SelectTrigger id="priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="routine">Routine</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                    <SelectItem value="stat">STAT</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="clinicalNotes">Clinical Notes</Label>
                <Textarea
                  id="clinicalNotes"
                  placeholder="Enter clinical indication..."
                  value={newOrder.clinicalNotes}
                  onChange={(e) => handleFieldChange("clinicalNotes", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Select Tests ({newOrder.tests.length} selected)</Label>
                <div className="relative mb-4">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search tests..."
                    className="pl-8"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                {loading ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span className="ml-2">Loading tests...</span>
                  </div>
                ) : (
                  <div className="max-h-64 overflow-y-auto space-y-2 border rounded-lg p-4">
                    {tests.map((test) => (
                      <div
                        key={test.id}
                        className={`p-3 border rounded cursor-pointer transition-colors ${
                          newOrder.tests.includes(test.id) ? "border-primary bg-primary/5" : "hover:bg-muted"
                        }`}
                        onClick={() => handleToggleTestSelection(test.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{test.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {test.code} • {test.category} • ${test.price}
                            </div>
                          </div>
                          {newOrder.tests.includes(test.id) && <CheckCircle className="h-5 w-5 text-primary" />}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateOrder} disabled={!newOrder.patientId || newOrder.tests.length === 0}>
                Create Order
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Recent Orders */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Orders</CardTitle>
          <CardDescription>Latest laboratory test orders</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="ml-2">Loading orders...</span>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.slice(0, 10).map((order) => (
                <div key={order.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{order.orderNumber}</span>
                        <Badge className={`${getStatusColor(order.status)} text-white`}>{order.status}</Badge>
                        <Badge variant="outline">{order.priority}</Badge>
                      </div>
                      <div className="text-sm">
                        <span className="text-muted-foreground">Patient:</span> {order.patient.firstName}{" "}
                        {order.patient.lastName} ({order.patient.mrn})
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Ordered by: Dr. {order.doctor.firstName} {order.doctor.lastName}
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      View Details
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================================
// SECTION 8: EXPORT
// ============================================================================

export default LabOrderManager
