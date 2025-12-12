"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { FlaskConical, Plus, Search, AlertCircle, CheckCircle, Lock } from "lucide-react"
import { useLicenseValidation } from "@/lib/hooks/use-license-validation"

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

export function LabOrderManager() {
    const [tests, setTests] = useState<LabTest[]>([])
    const [orders, setOrders] = useState<LabOrder[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedCategory, setSelectedCategory] = useState("all")
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    
    // License validation for laboratory feature
    const { hasFeature: hasLaboratory, isLoading: licenseLoading, warningMessage } = useLicenseValidation('laboratory')

    // New order form state
    const [newOrder, setNewOrder] = useState({
        patientId: "",
        tests: [] as string[],
        priority: "routine",
        clinicalNotes: "",
    })

    useEffect(() => {
        fetchTests()
        fetchOrders()
    }, [selectedCategory])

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
        } catch (error) {
            console.error("Error fetching tests:", error)
        } finally {
            setLoading(false)
        }
    }

    const fetchOrders = async () => {
        try {
            const response = await fetch("/api/laboratory/orders")
            if (response.ok) {
                const data = await response.json()
                setOrders(data)
            }
        } catch (error) {
            console.error("Error fetching orders:", error)
        }
    }

    const handleCreateOrder = async () => {
        try {
            const response = await fetch("/api/laboratory/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newOrder),
            })

            if (response.ok) {
                setIsDialogOpen(false)
                setNewOrder({ patientId: "", tests: [], priority: "routine", clinicalNotes: "" })
                fetchOrders()
            }
        } catch (error) {
            console.error("Error creating order:", error)
        }
    }

    const toggleTestSelection = (testId: string) => {
        setNewOrder((prev) => ({
            ...prev,
            tests: prev.tests.includes(testId)
                ? prev.tests.filter((id) => id !== testId)
                : [...prev.tests, testId],
        }))
    }

    const getStatusColor = (status: string) => {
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

    // Show license error if laboratory feature is not available
    if (!hasLaboratory && !licenseLoading) {
        return (
            <Card className="w-full">
                <CardContent className="flex flex-col items-center justify-center py-12">
                    <div className="bg-destructive/10 p-4 rounded-full w-20 h-20 mb-6 flex items-center justify-center">
                        <Lock className="h-10 w-10 text-destructive" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Laboratory Features Not Available</h3>
                    <p className="text-muted-foreground text-center max-w-md">
                        Your current subscription does not include laboratory management features. Please contact your administrator to upgrade your plan.
                    </p>
                </CardContent>
            </Card>
        )
    }

    return (
        <div className="space-y-6">
            {/* License warning banner */}
            {warningMessage && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-yellow-800">
                        <AlertCircle className="h-4 w-4" />
                        <span className="text-sm">{warningMessage}</span>
                    </div>
                </div>
            )}
            
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold">Laboratory Orders</h2>
                    <p className="text-muted-foreground">Manage lab test orders and results</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button disabled={licenseLoading}>
                            <Plus className="mr-2 h-4 w-4" />
                            {licenseLoading ? 'Loading...' : 'New Lab Order'}
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>Create Lab Order</DialogTitle>
                            <DialogDescription>Select tests and patient information</DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label>Patient ID</Label>
                                <Input
                                    placeholder="Enter patient ID"
                                    value={newOrder.patientId}
                                    onChange={(e) => setNewOrder({ ...newOrder, patientId: e.target.value })}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Priority</Label>
                                <Select value={newOrder.priority} onValueChange={(value) => setNewOrder({ ...newOrder, priority: value })}>
                                    <SelectTrigger>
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
                                <Label>Clinical Notes</Label>
                                <Textarea
                                    placeholder="Enter clinical indication..."
                                    value={newOrder.clinicalNotes}
                                    onChange={(e) => setNewOrder({ ...newOrder, clinicalNotes: e.target.value })}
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

                                <div className="max-h-64 overflow-y-auto space-y-2 border rounded-lg p-4">
                                    {tests.map((test) => (
                                        <div
                                            key={test.id}
                                            className={`p-3 border rounded cursor-pointer transition-colors ${newOrder.tests.includes(test.id) ? "border-primary bg-primary/5" : "hover:bg-muted"
                                                }`}
                                            onClick={() => toggleTestSelection(test.id)}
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
                </CardContent>
            </Card>
        </div>
    )
}
