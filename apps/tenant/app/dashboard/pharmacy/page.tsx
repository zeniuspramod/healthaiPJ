"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Alert, AlertDescription } from "@healthai/ui"
import { Pill, Search, Package, AlertTriangle, CheckCircle, TrendingDown, FileText, Activity, Shield, Loader2 } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import { getInitials } from "@/lib/utils/format-utils" // Renamed to avoid conflict
import { useLicenseValidation } from "@/lib/hooks/use-license-validation"
import Link from "next/link"

import { useTenantConfig } from "@/lib/hooks/use-tenant-config"

export default function PharmacyPage() {
  const { formatCurrency } = useTenantConfig()
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("dispense")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedStatus, setSelectedStatus] = useState<string>("all")

  // License validation for pharmacy feature
  const {
    hasFeature: hasPharmacyLicense,
    isLoading: licenseLoading,
    error: licenseError,
    warningMessage
  } = useLicenseValidation('pharmacy')

  interface Medication {
    id: string
    name: string
    genericName: string
    batchNumber: string
    category: string
    status: string
    strength: string
    dosageForm: string
    manufacturer: string
    expiryDate: Date
    stockQuantity: number
    reorderLevel: number
    unitPrice: number
  }

  interface PrescriptionOrder {
    id: string
    status: string
    prescriptionDate: Date
    dispensedDate?: Date
    dispensedBy?: string
    notes?: string
    patient: {
      id: string
      firstName: string
      lastName: string
      mrn: string
    }
    doctor: {
      firstName: string
      lastName: string
    }
    medications: {
      medicationName: string
      quantity: number
      dosage: string
      frequency: string
      duration: string
      instructions: string
      dispensedQuantity?: number
    }[]
  }

  interface PharmacyTransaction {
    id: string
    transactionDate: Date
    paymentStatus: string
    paymentMethod: string
    subtotal: number
    tax: number
    total: number
    patient: {
      firstName: string
      lastName: string
      mrn: string
    }
    items: {
      medicationName: string
      quantity: number
      total: number
    }[]
  }

  // Placeholder empty arrays since mock data doesn't exist
  const mockMedications: Medication[] = []
  const mockPrescriptionOrders: PrescriptionOrder[] = []
  const mockPharmacyTransactions: PharmacyTransaction[] = []

  const filteredMedications = mockMedications.filter((med) => {
    const matchesSearch =
      med.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      med.genericName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      med.batchNumber?.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesCategory = selectedCategory === "all" || med.category === selectedCategory
    const matchesStatus = selectedStatus === "all" || med.status === selectedStatus

    return matchesSearch && matchesCategory && matchesStatus
  })

  const getStockStatusColor = (status: string) => {
    switch (status) {
      case "in-stock":
        return "bg-green-500"
      case "low-stock":
        return "bg-yellow-500"
      case "out-of-stock":
        return "bg-red-500"
      case "expired":
        return "bg-gray-500"
      default:
        return "bg-gray-500"
    }
  }

  const getPrescriptionStatusColor = (status: string) => {
    switch (status) {
      case "dispensed":
        return "bg-green-500"
      case "pending":
        return "bg-yellow-500"
      case "partially-dispensed":
        return "bg-blue-500"
      case "cancelled":
        return "bg-red-500"
      default:
        return "bg-gray-500"
    }
  }

  const totalMedications = mockMedications.length
  const lowStockCount = mockMedications.filter((m) => m.status === "low-stock").length
  const outOfStockCount = mockMedications.filter((m) => m.status === "out-of-stock").length
  const pendingPrescriptions = mockPrescriptionOrders.filter((p) => p.status === "pending").length
  const totalInventoryValue = mockMedications.reduce((sum, med) => sum + (med.stockQuantity || 0) * (med.unitPrice || 0), 0)

  // Show license loading state
  if (licenseLoading) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
        <DashboardLayout>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-[#FF6B35]" />
            <span className="ml-2 text-muted-foreground">Validating pharmacy license...</span>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  // Show license error or no access
  if (licenseError || !hasPharmacyLicense) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
        <DashboardLayout>
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Pharmacy Management</h1>
              <p className="text-muted-foreground">Manage medications, prescriptions, and inventory</p>
            </div>

            <Alert className="border-red-200 bg-red-50">
              <Shield className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                {licenseError
                  ? `License validation failed: ${licenseError}`
                  : "Your organization does not have access to the Pharmacy Management feature. Please contact your administrator to upgrade your subscription."
                }
              </AlertDescription>
            </Alert>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* License Warning */}
          {warningMessage && (
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                {warningMessage}
              </AlertDescription>
            </Alert>
          )}

          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Pharmacy Management</h1>
              <p className="text-muted-foreground">Manage medications, prescriptions, and inventory</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="gap-2 bg-transparent">
                <Package className="h-4 w-4" />
                Add Stock
              </Button>
              <Button className="gap-2">
                <Pill className="h-4 w-4" />
                Add Medication
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-5">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Medications</CardTitle>
                <Pill className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalMedications}</div>
                <p className="text-xs text-muted-foreground">In inventory</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-600">{lowStockCount}</div>
                <p className="text-xs text-muted-foreground">Need reorder</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
                <TrendingDown className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{outOfStockCount}</div>
                <p className="text-xs text-muted-foreground">Urgent action</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{pendingPrescriptions}</div>
                <p className="text-xs text-muted-foreground">To be dispensed</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${totalInventoryValue.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">Total stock value</p>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <Tabs defaultValue="inventory" className="space-y-4">
            <TabsList>
              <TabsTrigger value="inventory">Medication Inventory</TabsTrigger>
              <TabsTrigger value="prescriptions">Prescriptions</TabsTrigger>
              <TabsTrigger value="transactions">Transactions</TabsTrigger>
            </TabsList>

            {/* Inventory Tab */}
            <TabsContent value="inventory" className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Medication Inventory</CardTitle>
                      <CardDescription>Manage stock levels and medication details</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <div className="relative">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search medications..."
                          className="pl-8 w-[250px]"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                        />
                      </div>
                      <select
                        className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                      >
                        <option value="all">All Categories</option>
                        <option value="antibiotic">Antibiotic</option>
                        <option value="analgesic">Analgesic</option>
                        <option value="antihypertensive">Antihypertensive</option>
                        <option value="antidiabetic">Antidiabetic</option>
                        <option value="antihistamine">Antihistamine</option>
                      </select>
                      <select
                        className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value)}
                      >
                        <option value="all">All Status</option>
                        <option value="in-stock">In Stock</option>
                        <option value="low-stock">Low Stock</option>
                        <option value="out-of-stock">Out of Stock</option>
                      </select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {filteredMedications.map((medication) => (
                      <div key={medication.id} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-lg">{medication.name}</span>
                              <Badge variant="outline" className="text-xs">
                                {medication.strength}
                              </Badge>
                              <Badge className={`${getStockStatusColor(medication.status)} text-white text-xs`}>
                                {medication.status}
                              </Badge>
                              <Badge variant="outline" className="text-xs capitalize">
                                {medication.category}
                              </Badge>
                            </div>
                            <div className="text-sm text-muted-foreground">
                              <span className="font-medium">Generic:</span> {medication.genericName}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              <span className="font-medium">Form:</span> {medication.dosageForm} â€¢{" "}
                              <span className="font-medium">Manufacturer:</span> {medication.manufacturer}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Batch: {medication.batchNumber} â€¢ Expiry: {formatDate(medication.expiryDate)}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm text-muted-foreground">Stock Level</div>
                            <div className="text-2xl font-bold">{medication.stockQuantity}</div>
                            <div className="text-xs text-muted-foreground">Reorder at: {medication.reorderLevel}</div>
                            <div className="text-sm font-medium mt-1">{formatCurrency(medication.unitPrice)}/unit</div>
                          </div>
                        </div>

                        {medication.status === "low-stock" && (
                          <div className="bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded p-2 mb-3">
                            <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-200 text-sm">
                              <AlertTriangle className="h-4 w-4" />
                              <span className="font-medium">Low Stock Alert:</span>
                              <span>
                                Current stock ({medication.stockQuantity}) is below reorder level (
                                {medication.reorderLevel})
                              </span>
                            </div>
                          </div>
                        )}

                        {medication.status === "out-of-stock" && (
                          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded p-2 mb-3">
                            <div className="flex items-center gap-2 text-red-800 dark:text-red-200 text-sm">
                              <AlertTriangle className="h-4 w-4" />
                              <span className="font-medium">Out of Stock:</span>
                              <span>Immediate reorder required</span>
                            </div>
                          </div>
                        )}

                        <div className="flex gap-2">
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                          <Button variant="outline" size="sm">
                            <Package className="h-4 w-4 mr-2" />
                            Update Stock
                          </Button>
                          <Button variant="outline" size="sm">
                            Edit
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Prescriptions Tab */}
            <TabsContent value="prescriptions" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Prescription Orders</CardTitle>
                  <CardDescription>Manage and dispense prescription orders</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {mockPrescriptionOrders.map((prescription) => {
                      const patient = prescription.patient
                      const doctor = prescription.doctor

                      return (
                        <div key={prescription.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <Link
                                  href={`/dashboard/patients/${patient?.id}`}
                                  className="font-semibold hover:underline"
                                >
                                  {patient?.firstName} {patient?.lastName}
                                </Link>
                                <Badge variant="outline">{patient?.mrn}</Badge>
                                <Badge className={`${getPrescriptionStatusColor(prescription.status)} text-white`}>
                                  {prescription.status}
                                </Badge>
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Prescribed by: Dr. {doctor?.firstName} {doctor?.lastName}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Date: {formatDate(prescription.prescriptionDate)}
                              </div>
                            </div>
                            {prescription.status === "dispensed" && prescription.dispensedDate && (
                              <div className="text-right text-sm">
                                <div className="text-muted-foreground">Dispensed by:</div>
                                <div className="font-medium">{prescription.dispensedBy}</div>
                                <div className="text-xs text-muted-foreground">
                                  {formatDate(prescription.dispensedDate)}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="space-y-2 mb-3">
                            <div className="text-sm font-medium">Medications:</div>
                            {prescription.medications.map((med, idx) => (
                              <div key={idx} className="bg-muted/50 rounded p-3 space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-medium">{med.medicationName}</span>
                                  <span className="text-sm">Qty: {med.quantity}</span>
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  {med.dosage} â€¢ {med.frequency} â€¢ {med.duration}
                                </div>
                                <div className="text-xs text-muted-foreground italic">{med.instructions}</div>
                                {med.dispensedQuantity && (
                                  <div className="text-xs text-green-600 font-medium">
                                    Dispensed: {med.dispensedQuantity} units
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>

                          {prescription.notes && (
                            <div className="text-sm text-muted-foreground italic mb-3">Note: {prescription.notes}</div>
                          )}

                          <div className="flex gap-2">
                            {prescription.status === "pending" && (
                              <Button size="sm">
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Dispense Prescription
                              </Button>
                            )}
                            <Button variant="outline" size="sm">
                              View Details
                            </Button>
                            <Button variant="outline" size="sm">
                              Print
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Transactions Tab */}
            <TabsContent value="transactions" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Pharmacy Transactions</CardTitle>
                  <CardDescription>Sales and dispensing history</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {mockPharmacyTransactions.map((transaction) => {
                      const patient = transaction.patient

                      return (
                        <div key={transaction.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">
                                  {patient?.firstName} {patient?.lastName}
                                </span>
                                <Badge variant="outline">{patient?.mrn}</Badge>
                                <Badge
                                  className={
                                    transaction.paymentStatus === "completed"
                                      ? "bg-green-500 text-white"
                                      : "bg-yellow-500 text-white"
                                  }
                                >
                                  {transaction.paymentStatus}
                                </Badge>
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Transaction Date: {formatDate(transaction.transactionDate)}
                              </div>
                              <div className="text-sm text-muted-foreground capitalize">
                                Payment Method: {transaction.paymentMethod}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-2xl font-bold">{formatCurrency(transaction.total)}</div>
                            </div>
                          </div>

                          <div className="space-y-2 mb-3">
                            <div className="text-sm font-medium">Items:</div>
                            {transaction.items.map((item, idx) => (
                              <div key={idx} className="flex justify-between text-sm pl-4">
                                <span className="text-muted-foreground">
                                  {item.medicationName} (x{item.quantity})
                                </span>
                                <span className="font-medium">{formatCurrency(item.total)}</span>
                              </div>
                            ))}
                            <div className="border-t pt-2 space-y-1">
                              <div className="flex justify-between text-sm">
                                <span>Subtotal:</span>
                                <span>{formatCurrency(transaction.subtotal)}</span>
                              </div>
                              <div className="flex justify-between text-sm">
                                <span>Tax:</span>
                                <span>{formatCurrency(transaction.tax)}</span>
                              </div>
                              <div className="flex justify-between font-medium">
                                <span>Total:</span>
                                <span>{formatCurrency(transaction.total)}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <Button variant="outline" size="sm">
                              View Receipt
                            </Button>
                            <Button variant="outline" size="sm">
                              Print
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}

