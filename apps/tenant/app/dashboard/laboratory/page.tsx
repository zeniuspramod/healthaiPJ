"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Pagination } from "@healthai/ui"
import { FlaskConical, Search, AlertCircle, CheckCircle, Clock, FileText, ImageIcon, Plus, Package } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import Link from "next/link"
import type { CriticalFlag } from "@/lib/types"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { LabTestForm } from "@/components/laboratory/lab-test-form"
import { LabPackageForm } from "@/components/laboratory/lab-package-form"
import { CheckInWizard } from "@/components/diagnostic/check-in-wizard"
import { formatCurrency } from "@/lib/utils/format-utils"
import { useTenantConfig } from "@/lib/hooks/use-tenant-config"
import { usePatients } from "@/lib/hooks/use-patients"

export default function LaboratoryPage() {
  const { config, formatCurrency: dynamicFormatCurrency } = useTenantConfig()
  const { patients, isLoading: patientsLoading } = usePatients()

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedStatus, setSelectedStatus] = useState<string>("all")
  const [loading, setLoading] = useState(true)
  const [isOrderDialogOpen, setIsOrderDialogOpen] = useState(false)
  const [testSearchQuery, setTestSearchQuery] = useState("")
  const [orderError, setOrderError] = useState<string>("")

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)

  // Order details dialog state
  const [selectedOrder, setSelectedOrder] = useState<any>(null)
  const [isOrderDetailsOpen, setIsOrderDetailsOpen] = useState(false)

  // Sample collection dialog state
  const [isSampleDialogOpen, setIsSampleDialogOpen] = useState(false)
  const [sampleCollectionData, setSampleCollectionData] = useState({
    collectedBy: "",
    collectionNotes: "",
  })

  // Result update dialog state
  const [isResultDialogOpen, setIsResultDialogOpen] = useState(false)
  const [resultData, setResultData] = useState({
    reportedBy: "",
    interpretation: "",
    criticalValues: false,
    results: [] as Array<{ parameter: string; value: string; unit: string; normalRange: string; flag: string }>,
  })
  const [resultError, setResultError] = useState<string>("")

  // View results dialog state
  const [isViewResultsOpen, setIsViewResultsOpen] = useState(false)
  const [viewResultsData, setViewResultsData] = useState<any>(null)

  // Delete package dialog state
  const [isDeletePackageOpen, setIsDeletePackageOpen] = useState(false)
  const [packageToDelete, setPackageToDelete] = useState<any>(null)
  const [deleteError, setDeleteError] = useState<string>("")

  // Order package dialog state
  const [isOrderPackageOpen, setIsOrderPackageOpen] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<any>(null)
  const [packageOrderData, setPackageOrderData] = useState({
    patientId: "",
    priority: "routine",
    clinicalNotes: "",
  })
  const [packageOrderError, setPackageOrderError] = useState<string>("")

  // State for API data
  const [labOrders, setLabOrders] = useState<any[]>([])
  const [labResults, setLabResults] = useState<any[]>([])
  const [imagingOrders, setImagingOrders] = useState<any[]>([])
  const [labTests, setLabTests] = useState<any[]>([])
  const [labPackages, setLabPackages] = useState<any[]>([])

  // New order form state
  const [newOrder, setNewOrder] = useState({
    patientId: "",
    tests: [] as string[],
    priority: "routine",
    clinicalNotes: "",
  })

  useEffect(() => {
    fetchLabOrders()
    fetchLabResults()
    fetchImagingOrders()
    fetchLabTests()
    fetchLabPackages()
  }, [currentPage, pageSize, searchQuery, selectedStatus])

  // Reset to page 1 when search or status changes
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, selectedStatus])

  const fetchLabOrders = async () => {
    try {
      const params = new URLSearchParams()
      if (selectedStatus !== "all") {
        params.append("status", selectedStatus)
      }
      if (searchQuery) {
        params.append("search", searchQuery)
      }
      // Add pagination parameters
      params.append("page", currentPage.toString())
      params.append("limit", pageSize.toString())

      const response = await fetch(`/api/laboratory/orders?${params}`)
      if (response.ok) {
        const data = await response.json()
        // Check if response has pagination metadata
        if (data.data && data.meta) {
          setLabOrders(data.data)
          setTotal(data.meta.total || 0)
        } else {
          // Fallback for non-paginated response
          setLabOrders(Array.isArray(data) ? data : [])
          setTotal(Array.isArray(data) ? data.length : 0)
        }
      }
    } catch (error) {
      console.error("Error fetching lab orders:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchLabResults = async () => {
    try {
      const response = await fetch("/api/laboratory/results")
      if (response.ok) {
        const data = await response.json()
        setLabResults(data)
      }
    } catch (error) {
      console.error("Error fetching lab results:", error)
    }
  }

  const fetchImagingOrders = async () => {
    try {
      const response = await fetch("/api/laboratory/imaging")
      if (response.ok) {
        const data = await response.json()
        setImagingOrders(data)
      }
    } catch (error) {
      console.error("Error fetching imaging orders:", error)
    }
  }

  const fetchLabTests = async () => {
    try {
      const response = await fetch("/api/laboratory/tests")
      if (response.ok) {
        const data = await response.json()
        setLabTests(Array.isArray(data) ? data : [])
      } else {
        setLabTests([])
      }
    } catch (error) {
      console.error("Error fetching lab tests:", error)
      setLabTests([])
    }
  }

  const fetchLabPackages = async () => {
    try {
      const response = await fetch("/api/laboratory/packages")
      if (response.ok) {
        const data = await response.json()
        setLabPackages(data)
      }
    } catch (error) {
      console.error("Error fetching lab packages:", error)
    }
  }

  const resetForm = () => {
    setNewOrder({ patientId: "", tests: [], priority: "routine", clinicalNotes: "" })
    setTestSearchQuery("")
  }

  const handleCreateOrder = async () => {
    try {
      setOrderError("") // Clear any previous errors
      const response = await fetch("/api/laboratory/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newOrder),
      })

      if (response.ok) {
        setIsOrderDialogOpen(false)
        resetForm()
        fetchLabOrders() // Refresh orders list
      } else {
        const error = await response.json()
        setOrderError(error.error || "Failed to create lab order. Please try again.")
      }
    } catch (error) {
      console.error("Error creating order:", error)
      setOrderError("Network error. Please check your connection and try again.")
    }
  }

  const handleCancelOrder = () => {
    setIsOrderDialogOpen(false)
    resetForm()
    setOrderError("") // Clear error on cancel
  }

  const toggleTestSelection = (testId: string) => {
    setOrderError("") // Clear error on form change
    setNewOrder((prev) => ({
      ...prev,
      tests: prev.tests.includes(testId) ? prev.tests.filter((id) => id !== testId) : [...prev.tests, testId],
    }))
  }

  const handleViewDetails = (order: any) => {
    setSelectedOrder(order)
    setIsOrderDetailsOpen(true)
  }

  const handleCollectSample = (order: any) => {
    setSelectedOrder(order)
    setIsSampleDialogOpen(true)
    setSampleCollectionData({
      collectedBy: "",
      collectionNotes: "",
    })
  }

  const handleSampleCollection = async () => {
    if (!selectedOrder || !sampleCollectionData.collectedBy) {
      return
    }

    try {
      const response = await fetch(`/api/laboratory/orders/${selectedOrder.id}/collect-sample`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collectedBy: sampleCollectionData.collectedBy,
          notes: sampleCollectionData.collectionNotes,
        }),
      })

      if (response.ok) {
        setIsSampleDialogOpen(false)
        fetchLabOrders() // Refresh orders list
      } else {
        console.error("Failed to collect sample")
      }
    } catch (error) {
      console.error("Error collecting sample:", error)
    }
  }

  const handleUpdateResults = (order: any) => {
    setSelectedOrder(order)
    setIsResultDialogOpen(true)
    setResultData({
      reportedBy: "",
      interpretation: "",
      criticalValues: false,
      results: [{ parameter: "", value: "", unit: "", normalRange: "", flag: "normal" }],
    })
    setResultError("")
  }

  const handleAddResultParameter = () => {
    setResultData((prev) => ({
      ...prev,
      results: [...prev.results, { parameter: "", value: "", unit: "", normalRange: "", flag: "normal" }],
    }))
  }

  const handleRemoveResultParameter = (index: number) => {
    setResultData((prev) => ({
      ...prev,
      results: prev.results.filter((_, i) => i !== index),
    }))
  }

  const handleResultParameterChange = (index: number, field: string, value: string) => {
    setResultData((prev) => ({
      ...prev,
      results: prev.results.map((result, i) => (i === index ? { ...result, [field]: value } : result)),
    }))
  }

  const handleSubmitResults = async () => {
    if (!selectedOrder || !resultData.reportedBy) {
      setResultError("Reported by is required")
      return
    }

    // Validate that at least one result parameter is filled
    const hasValidResults = resultData.results.some((r) => r.parameter && r.value)

    if (!hasValidResults) {
      setResultError("At least one result parameter with value is required")
      return
    }

    try {
      setResultError("")
      const response = await fetch(`/api/laboratory/orders/${selectedOrder.id}/update-results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          results: resultData.results.filter((r) => r.parameter && r.value),
          interpretation: resultData.interpretation,
          reportedBy: resultData.reportedBy,
          criticalValues: resultData.criticalValues,
        }),
      })

      if (response.ok) {
        setIsResultDialogOpen(false)
        fetchLabOrders() // Refresh orders list
        fetchLabResults() // Refresh results list
      } else {
        const error = await response.json()
        setResultError(error.error || "Failed to update results")
      }
    } catch (error) {
      console.error("Error updating results:", error)
      setResultError("Network error. Please check your connection and try again.")
    }
  }

  const handleViewResults = async (order: any) => {
    try {
      // Fetch the order with results
      const response = await fetch(`/api/laboratory/orders/${order.id}`)
      if (response.ok) {
        const orderData = await response.json()
        setViewResultsData(orderData)
        setIsViewResultsOpen(true)
      } else {
        console.error("Failed to fetch order results")
      }
    } catch (error) {
      console.error("Error fetching results:", error)
    }
  }

  const handleDownloadResults = async (order: any) => {
    try {
      // Open the PDF generation endpoint in a new window
      // The browser's print dialog will allow saving as PDF
      const url = `/api/laboratory/orders/${order.id}/download-pdf`
      window.open(url, "_blank")
    } catch (error) {
      console.error("Error downloading results:", error)
    }
  }

  const handleDeletePackage = (pkg: any) => {
    setPackageToDelete(pkg)
    setIsDeletePackageOpen(true)
    setDeleteError("")
  }

  const confirmDeletePackage = async () => {
    if (!packageToDelete) return

    try {
      setDeleteError("")
      const response = await fetch(`/api/laboratory/packages/${packageToDelete.id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setIsDeletePackageOpen(false)
        setPackageToDelete(null)
        fetchLabPackages() // Refresh packages list
      } else {
        const error = await response.json()
        console.error("Delete package error response:", error)
        // Show more detailed error if available
        const errorMessage = error.details
          ? `${error.error}: ${error.details}`
          : error.error || "Failed to delete package"
        setDeleteError(errorMessage)
      }
    } catch (error) {
      console.error("Error deleting package:", error)
      setDeleteError("Network error. Please check your connection and try again.")
    }
  }

  const handleOrderPackage = (pkg: any) => {
    setSelectedPackage(pkg)
    setIsOrderPackageOpen(true)
    setPackageOrderData({
      patientId: "",
      priority: "routine",
      clinicalNotes: "",
    })
    setPackageOrderError("")
  }

  const handleCreatePackageOrder = async () => {
    if (!selectedPackage || !packageOrderData.patientId) {
      setPackageOrderError("Please select a patient")
      return
    }

    try {
      setPackageOrderError("")
      // Extract test IDs from the package
      const testIds = selectedPackage.tests.map((test: any) => test.id)

      const response = await fetch("/api/laboratory/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: packageOrderData.patientId,
          tests: testIds,
          priority: packageOrderData.priority,
          clinicalNotes: packageOrderData.clinicalNotes || `Package: ${selectedPackage.name}`,
        }),
      })

      if (response.ok) {
        setIsOrderPackageOpen(false)
        setSelectedPackage(null)
        fetchLabOrders() // Refresh orders list
      } else {
        const error = await response.json()
        setPackageOrderError(error.error || "Failed to create package order")
      }
    } catch (error) {
      console.error("Error creating package order:", error)
      setPackageOrderError("Network error. Please check your connection and try again.")
    }
  }

  // Form validation function
  const isFormValid = () => {
    return newOrder.patientId !== "" && newOrder.tests.length > 0
  }

  // Since we're doing server-side filtering and pagination, use labOrders directly
  const filteredLabOrders = labOrders || []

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
      case "cancelled":
        return "bg-gray-500"
      default:
        return "bg-gray-500"
    }
  }

  const getFlagColor = (flag: CriticalFlag) => {
    switch (flag) {
      case "normal":
        return "text-green-600"
      case "abnormal":
        return "text-yellow-600"
      case "critical-low":
      case "critical-high":
        return "text-red-600"
      default:
        return "text-gray-600"
    }
  }

  const getFlagIcon = (flag: CriticalFlag) => {
    switch (flag) {
      case "normal":
        return <CheckCircle className="h-4 w-4" />
      case "abnormal":
      case "critical-low":
      case "critical-high":
        return <AlertCircle className="h-4 w-4" />
      default:
        return null
    }
  }

  const totalOrders = labOrders.length
  const pendingOrders = labOrders.filter((o) => o.status !== "completed" && o.status !== "cancelled").length
  const completedToday = labOrders.filter((o) => {
    const today = new Date()
    const orderDate = new Date(o.orderDate)
    return o.status === "completed" && orderDate.toDateString() === today.toDateString()
  }).length
  const criticalResults = labResults.filter((r) => r.criticalValues).length

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6 p-8">
          {/* Header Section - Standardized */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Laboratory & Diagnostics</h1>
              <p className="text-muted-foreground">Manage lab tests, results, and diagnostic imaging</p>
            </div>
            <div className="flex gap-2">
              <LabTestForm
                onSuccess={() => {
                  fetchLabTests()
                  fetchLabOrders()
                }}
              />
              <Button onClick={() => setIsOrderDialogOpen(true)}>
                <FlaskConical className="mr-2 h-4 w-4" />
                Order Lab Test
              </Button>
              <LabPackageForm onSuccess={fetchLabPackages} />
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalOrders}</div>
                <p className="text-xs text-muted-foreground">All time</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{pendingOrders}</div>
                <p className="text-xs text-muted-foreground">In progress</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed Today</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{completedToday}</div>
                <p className="text-xs text-muted-foreground">Results available</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Critical Results</CardTitle>
                <AlertCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{criticalResults}</div>
                <p className="text-xs text-muted-foreground">Require attention</p>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <Tabs defaultValue="orders" className="space-y-4">
            <TabsList>
              <TabsTrigger value="checkin">Front Desk Check-in</TabsTrigger>
              <TabsTrigger value="orders">Lab Orders</TabsTrigger>
              <TabsTrigger value="results">Test Results</TabsTrigger>
              {/* <TabsTrigger value="imaging">Imaging</TabsTrigger> */}
              <TabsTrigger value="tests">Test Catalog</TabsTrigger>
              <TabsTrigger value="packages">Packages</TabsTrigger>
            </TabsList>

            {/* Check-in Tab */}
            <TabsContent value="checkin" className="space-y-4">
              <CheckInWizard
                onComplete={() => {
                  fetchLabOrders()
                }}
              />
            </TabsContent>

            {/* Lab Orders Tab */}
            <TabsContent value="orders" className="space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center gap-4 space-y-0">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search orders..."
                        className="pl-8 max-w-sm"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>
                  <select
                    className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                  >
                    <option value="all">All Status</option>
                    <option value="ordered">Ordered</option>
                    <option value="sample-collected">Sample Collected</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {filteredLabOrders.map((order) => {
                      const patient = order.patient
                      const doctor = order.doctor

                      return (
                        <div key={order.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">{order.orderNumber}</span>
                                <Badge className={`${getStatusColor(order.status)} text-white`}>{order.status}</Badge>
                                <Badge
                                  variant="outline"
                                  className={
                                    order.priority === "stat"
                                      ? "border-red-500 text-red-500"
                                      : order.priority === "urgent"
                                        ? "border-orange-500 text-orange-500"
                                        : ""
                                  }
                                >
                                  {order.priority}
                                </Badge>
                              </div>
                              <div className="text-sm">
                                <span className="text-muted-foreground">Patient:</span>{" "}
                                <Link
                                  href={`/dashboard/patients/${patient?.id}`}
                                  className="hover:underline font-medium"
                                >
                                  {patient?.firstName} {patient?.lastName}
                                </Link>
                                {" â€¢ "}
                                <span className="text-muted-foreground">MRN:</span> {patient?.mrn}
                              </div>
                              <div className="text-sm">
                                <span className="text-muted-foreground">Ordered by:</span> Dr. {doctor?.firstName}{" "}
                                {doctor?.lastName}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Order Date: {formatDate(order.orderDate)}
                                {order.expectedCompletionDate && (
                                  <span> â€¢ Expected: {formatDate(order.expectedCompletionDate)}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2 mb-3">
                            <div className="text-sm font-medium">Tests Ordered:</div>
                            {(order.tests || []).map((test: any, idx: number) => (
                              <div key={idx} className="flex items-center justify-between bg-muted/50 rounded p-2">
                                <div>
                                  <span className="font-medium text-sm">{test.testName}</span>
                                  <span className="text-xs text-muted-foreground ml-2">({test.testCode})</span>
                                </div>
                                <Badge variant="outline" className="text-xs">
                                  {test.status}
                                </Badge>
                              </div>
                            ))}
                          </div>

                          {order.clinicalNotes && (
                            <div className="text-sm text-muted-foreground italic mb-3">
                              Clinical Notes: {order.clinicalNotes}
                            </div>
                          )}

                          {order.collectionDate && (
                            <div className="text-xs text-muted-foreground mb-3">
                              Sample collected on {formatDate(order.collectionDate)}
                            </div>
                          )}

                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleViewDetails(order)}>
                              View Details
                            </Button>
                            {order.status === "ordered" && (
                              <Button size="sm" onClick={() => handleCollectSample(order)}>
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Collect Sample
                              </Button>
                            )}
                            {(order.status === "sample-collected" || order.status === "in-progress") && (
                              <Button size="sm" onClick={() => handleUpdateResults(order)}>
                                <FileText className="h-4 w-4 mr-2" />
                                Update Results
                              </Button>
                            )}
                            {order.status === "completed" && (
                              <>
                                <Button size="sm" onClick={() => handleViewResults(order)}>
                                  <FileText className="h-4 w-4 mr-2" />
                                  View Results
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => handleDownloadResults(order)}>
                                  Download
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Pagination */}
                  <div className="mt-6">
                    <Pagination
                      currentPage={currentPage}
                      totalPages={Math.max(1, Math.ceil(total / pageSize))}
                      pageSize={pageSize}
                      pageSizeOptions={[10, 25, 50, 100]}
                      total={total}
                      itemName="orders"
                      onPageChange={(page) => setCurrentPage(page)}
                      onPageSizeChange={(newPageSize) => {
                        setPageSize(newPageSize)
                        setCurrentPage(1)
                      }}
                      isLoading={loading}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Test Results Tab */}
            <TabsContent value="results" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Laboratory Results</CardTitle>
                  <CardDescription>View and review test results</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {(labResults || []).map((result) => {
                      const patient = result.labOrder?.patient

                      return (
                        <div key={result.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-lg">{result.testName}</span>
                                <Badge variant="outline">{result.status}</Badge>
                                {result.criticalValues && (
                                  <Badge className="bg-red-500 text-white">
                                    <AlertCircle className="h-3 w-3 mr-1" />
                                    Critical
                                  </Badge>
                                )}
                              </div>
                              <div className="text-sm">
                                <span className="text-muted-foreground">Patient:</span>{" "}
                                <Link
                                  href={`/dashboard/patients/${patient?.id}`}
                                  className="hover:underline font-medium"
                                >
                                  {patient?.firstName} {patient?.lastName}
                                </Link>
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Result Date: {formatDate(result.resultDate)} â€¢ Reported by: {result.reportedBy}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2 mb-3">
                            <div className="text-sm font-medium">Test Results:</div>
                            <div className="border rounded overflow-hidden">
                              <table className="w-full text-sm">
                                <thead className="bg-muted">
                                  <tr>
                                    <th className="text-left p-2">Parameter</th>
                                    <th className="text-left p-2">Value</th>
                                    <th className="text-left p-2">Unit</th>
                                    <th className="text-left p-2">Normal Range</th>
                                    <th className="text-left p-2">Flag</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {(result.results || []).map((item: any, idx: number) => (
                                    <tr key={idx} className="border-t">
                                      <td className="p-2 font-medium">{item.parameter}</td>
                                      <td className="p-2">{item.value}</td>
                                      <td className="p-2 text-muted-foreground">{item.unit}</td>
                                      <td className="p-2 text-muted-foreground">{item.normalRange}</td>
                                      <td className="p-2">
                                        <div className={`flex items-center gap-1 ${getFlagColor(item.flag)}`}>
                                          {getFlagIcon(item.flag)}
                                          <span className="capitalize">{item.flag}</span>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>

                          {result.interpretation && (
                            <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded p-3 mb-3">
                              <div className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
                                Interpretation:
                              </div>
                              <div className="text-sm text-blue-800 dark:text-blue-200">{result.interpretation}</div>
                            </div>
                          )}

                          {result.reviewedBy && (
                            <div className="text-xs text-muted-foreground mb-3">
                              Reviewed by {result.reviewedBy} on {formatDate(result.reviewedDate!)}
                            </div>
                          )}

                          <div className="flex gap-2">
                            <Button variant="outline" size="sm">
                              <FileText className="h-4 w-4 mr-2" />
                              Download Report
                            </Button>
                            <Button variant="outline" size="sm">
                              Share with Patient
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Imaging Tab */}
            <TabsContent value="imaging" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Diagnostic Imaging</CardTitle>
                  <CardDescription>Manage imaging orders and reports</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {(imagingOrders || []).map((order) => {
                      const patient = order.patient
                      const doctor = order.doctor

                      return (
                        <div key={order.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">{order.orderNumber}</span>
                                <Badge className={`${getStatusColor(order.status)} text-white`}>{order.status}</Badge>
                                <Badge variant="outline" className="capitalize">
                                  {order.imagingType}
                                </Badge>
                              </div>
                              <div className="text-sm">
                                <span className="text-muted-foreground">Patient:</span>{" "}
                                <Link
                                  href={`/dashboard/patients/${patient?.id}`}
                                  className="hover:underline font-medium"
                                >
                                  {patient?.firstName} {patient?.lastName}
                                </Link>
                              </div>
                              <div className="text-sm">
                                <span className="text-muted-foreground">Ordered by:</span> Dr. {doctor?.firstName}{" "}
                                {doctor?.lastName}
                              </div>
                              <div className="text-sm">
                                <span className="text-muted-foreground">Body Part:</span> {order.bodyPart}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Order Date: {formatDate(order.orderDate)}
                                {order.scheduledDate && <span> â€¢ Scheduled: {formatDate(order.scheduledDate)}</span>}
                              </div>
                            </div>
                          </div>

                          <div className="bg-muted/50 rounded p-3 mb-3">
                            <div className="text-sm font-medium mb-1">Clinical Indication:</div>
                            <div className="text-sm text-muted-foreground">{order.clinicalIndication}</div>
                          </div>

                          {order.findings && (
                            <div className="space-y-2 mb-3">
                              <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded p-3">
                                <div className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
                                  Findings:
                                </div>
                                <div className="text-sm text-blue-800 dark:text-blue-200">{order.findings}</div>
                              </div>
                              {order.impression && (
                                <div className="bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800 rounded p-3">
                                  <div className="text-sm font-medium text-purple-900 dark:text-purple-100 mb-1">
                                    Impression:
                                  </div>
                                  <div className="text-sm text-purple-800 dark:text-purple-200">{order.impression}</div>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex gap-2">
                            <Button variant="outline" size="sm">
                              View Details
                            </Button>
                            {order.status === "completed" && (
                              <>
                                <Button variant="outline" size="sm">
                                  <ImageIcon className="h-4 w-4 mr-2" />
                                  View Images
                                </Button>
                                <Button variant="outline" size="sm">
                                  <FileText className="h-4 w-4 mr-2" />
                                  Download Report
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Test Catalog Tab */}
            <TabsContent value="tests" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Test Catalog</CardTitle>
                  <CardDescription>Available laboratory tests and their details</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {(labTests || []).map((test) => (
                      <div key={test.id} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-lg">{test.name}</span>
                              <Badge variant="outline">{test.code}</Badge>
                              <Badge variant="outline" className="capitalize">
                                {test.category}
                              </Badge>
                            </div>
                            <div className="text-sm text-muted-foreground">{test.description}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold">{dynamicFormatCurrency(test.price)}</div>
                            <div className="text-xs text-muted-foreground">{test.turnaroundTime}h TAT</div>
                            {test.durationMinutes > 0 && (
                              <div className="text-xs text-muted-foreground">{test.durationMinutes} min</div>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                          <div>
                            <span className="text-muted-foreground">Sample Type:</span>{" "}
                            <span className="font-medium capitalize">{test.sampleType}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Fasting Required:</span>{" "}
                            <span className="font-medium">{test.requiresFasting ? "Yes" : "No"}</span>
                          </div>
                          {test.normalRange && (
                            <div>
                              <span className="text-muted-foreground">Normal Range:</span>{" "}
                              <span className="font-medium">{test.normalRange}</span>
                            </div>
                          )}
                          {test.unit && (
                            <div>
                              <span className="text-muted-foreground">Unit:</span>{" "}
                              <span className="font-medium">{test.unit}</span>
                            </div>
                          )}
                        </div>

                        {test.instructions && (
                          <div className="text-xs text-muted-foreground italic mb-3">
                            Instructions: {test.instructions}
                          </div>
                        )}

                        <div className="flex gap-2 mt-4">
                          <Button variant="default" size="sm" onClick={() => setIsOrderDialogOpen(true)}>
                            Order Test
                          </Button>
                          <LabTestForm
                            initialData={test}
                            onSuccess={fetchLabTests}
                            trigger={
                              <Button variant="outline" size="sm">
                                Edit
                              </Button>
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Packages Tab */}
            <TabsContent value="packages" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Test Packages</CardTitle>
                  <CardDescription>Bundled test packages for comprehensive health screening</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {(labPackages || []).map((pkg) => (
                      <div key={pkg.id} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-lg">{pkg.name}</span>
                              <Badge variant={pkg.isActive ? "default" : "secondary"}>
                                {pkg.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </div>
                            <div className="text-sm text-muted-foreground">{pkg.description}</div>
                          </div>
                          <div className="text-right ml-4">
                            <div className="text-lg font-bold">{dynamicFormatCurrency(pkg.price)}</div>
                            {pkg.durationMinutes > 0 && (
                              <div className="text-xs text-muted-foreground">{pkg.durationMinutes} min</div>
                            )}
                          </div>
                        </div>

                        {/* Tests in Package */}
                        <div className="mb-3">
                          <div className="text-sm font-medium mb-2">Included Tests ({pkg.tests?.length || 0}):</div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {(pkg.tests || []).map((test: any) => (
                              <div key={test.id} className="flex items-center justify-between bg-muted/50 rounded p-2">
                                <div>
                                  <span className="font-medium text-sm">{test.name}</span>
                                  <span className="text-xs text-muted-foreground ml-2">({test.code})</span>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  {dynamicFormatCurrency(test.price)}
                                </span>
                              </div>
                            ))}
                          </div>
                          {(!pkg.tests || pkg.tests.length === 0) && (
                            <div className="text-sm text-muted-foreground italic">No tests in this package</div>
                          )}
                        </div>

                        {/* Package Value */}
                        {pkg.tests && pkg.tests.length > 0 && (
                          <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded p-3 mb-3">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-green-900 dark:text-green-100 font-medium">
                                Total Individual Price:
                              </span>
                              <span className="text-green-900 dark:text-green-100 font-bold">
                                {dynamicFormatCurrency(
                                  pkg.tests.reduce((sum: number, test: any) => sum + (test.price || 0), 0)
                                )}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm mt-1">
                              <span className="text-green-900 dark:text-green-100 font-medium">Package Price:</span>
                              <span className="text-green-900 dark:text-green-100 font-bold">
                                {dynamicFormatCurrency(pkg.price)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm mt-1 pt-1 border-t border-green-300 dark:border-green-700">
                              <span className="text-green-900 dark:text-green-100 font-bold">You Save:</span>
                              <span className="text-green-600 dark:text-green-400 font-bold">
                                {dynamicFormatCurrency(
                                  pkg.tests.reduce((sum: number, test: any) => sum + (test.price || 0), 0) - pkg.price
                                )}
                              </span>
                            </div>
                          </div>
                        )}

                        <div className="flex gap-2">
                          <Button variant="default" size="sm" onClick={() => handleOrderPackage(pkg)}>
                            <Package className="h-4 w-4 mr-2" />
                            Order Package
                          </Button>
                          <LabPackageForm
                            initialData={pkg}
                            onSuccess={fetchLabPackages}
                            trigger={
                              <Button variant="outline" size="sm">
                                Edit
                              </Button>
                            }
                          />
                          <Button variant="destructive" size="sm" onClick={() => handleDeletePackage(pkg)}>
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                    {(!labPackages || labPackages.length === 0) && (
                      <div className="text-center py-8 text-muted-foreground">
                        No packages available. Create a package to get started.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Order Lab Test Dialog */}
          <Dialog open={isOrderDialogOpen} onOpenChange={setIsOrderDialogOpen}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Order Lab Test</DialogTitle>
                <DialogDescription>Select patient and tests to create a new lab order</DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {/* Patient Selection */}
                <div className="space-y-2">
                  <Label htmlFor="patient">Patient *</Label>
                  <Select
                    value={newOrder.patientId}
                    onValueChange={(value) => {
                      setOrderError("") // Clear error on form change
                      setNewOrder((prev) => ({ ...prev, patientId: value }))
                    }}
                  >
                    <SelectTrigger
                      id="patient"
                      className={newOrder.patientId === "" ? "border-muted-foreground/50" : ""}
                    >
                      <SelectValue placeholder="Select patient" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients && patients.length > 0 ? (
                        patients.map((patient) => (
                          <SelectItem key={patient.id} value={patient.id}>
                            {patient.firstName} {patient.lastName} - MRN: {patient.mrn}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-patients" disabled>
                          No patients available
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  {newOrder.patientId === "" && (
                    <p className="text-xs text-muted-foreground">Please select a patient</p>
                  )}
                </div>

                {/* Priority Selection */}
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority *</Label>
                  <Select
                    value={newOrder.priority}
                    onValueChange={(value) => {
                      setOrderError("") // Clear error on form change
                      setNewOrder((prev) => ({ ...prev, priority: value }))
                    }}
                  >
                    <SelectTrigger id="priority">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="routine">Routine</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                      <SelectItem value="stat">Stat</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Clinical Notes */}
                <div className="space-y-2">
                  <Label htmlFor="clinicalNotes">Clinical Notes</Label>
                  <Textarea
                    id="clinicalNotes"
                    placeholder="Enter clinical indication..."
                    value={newOrder.clinicalNotes}
                    onChange={(e) => {
                      setOrderError("") // Clear error on form change
                      setNewOrder((prev) => ({ ...prev, clinicalNotes: e.target.value }))
                    }}
                  />
                </div>

                {/* Test Selection */}
                <div className="space-y-2">
                  <Label htmlFor="testSearch">Select Tests ({newOrder.tests.length} selected) *</Label>
                  <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="testSearch"
                      placeholder="Search tests..."
                      className="pl-8"
                      value={testSearchQuery}
                      onChange={(e) => {
                        setOrderError("") // Clear error on form change
                        setTestSearchQuery(e.target.value)
                      }}
                    />
                  </div>
                  <div
                    className={`border rounded-md max-h-[300px] overflow-y-auto ${newOrder.tests.length === 0 ? "border-muted-foreground/50" : ""}`}
                  >
                    {labTests && labTests.length > 0 ? (
                      labTests
                        .filter((test) => {
                          const searchLower = testSearchQuery.toLowerCase()
                          return (
                            test.name.toLowerCase().includes(searchLower) ||
                            test.code.toLowerCase().includes(searchLower)
                          )
                        })
                        .map((test) => {
                          const isSelected = newOrder.tests.includes(test.id)
                          return (
                            <div
                              key={test.id}
                              className={`p-3 border-b last:border-b-0 cursor-pointer hover:bg-muted/50 transition-colors ${
                                isSelected ? "bg-primary/10 border-l-4 border-l-primary" : ""
                              }`}
                              onClick={() => toggleTestSelection(test.id)}
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="font-medium">{test.name}</div>
                                  <div className="text-sm text-muted-foreground">
                                    {test.code} • {test.category} • {dynamicFormatCurrency(test.price)}
                                  </div>
                                </div>
                                {isSelected && <CheckCircle className="h-5 w-5 text-primary flex-shrink-0 ml-2" />}
                              </div>
                            </div>
                          )
                        })
                    ) : (
                      <div className="p-4 text-center text-muted-foreground">No lab tests available</div>
                    )}
                  </div>
                  {newOrder.tests.length === 0 && (
                    <p className="text-xs text-muted-foreground">Please select at least one test</p>
                  )}
                </div>
              </div>

              {/* Error Message */}
              {orderError && (
                <div className="bg-destructive/10 border border-destructive/50 rounded-md p-3 flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-destructive">Error creating order</p>
                    <p className="text-sm text-destructive/90">{orderError}</p>
                  </div>
                </div>
              )}

              <DialogFooter>
                <Button variant="outline" onClick={handleCancelOrder}>
                  Cancel
                </Button>
                <Button onClick={handleCreateOrder} disabled={!isFormValid()}>
                  Create Order
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Order Details Dialog */}
          <Dialog open={isOrderDetailsOpen} onOpenChange={setIsOrderDetailsOpen}>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Order Details</DialogTitle>
                <DialogDescription>Order #{selectedOrder?.orderNumber}</DialogDescription>
              </DialogHeader>

              {selectedOrder && (
                <div className="space-y-4">
                  {/* Patient Information */}
                  <div className="border rounded-lg p-4">
                    <h3 className="font-semibold mb-2">Patient Information</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Name:</span> {selectedOrder.patient?.firstName}{" "}
                        {selectedOrder.patient?.lastName}
                      </div>
                      <div>
                        <span className="text-muted-foreground">MRN:</span> {selectedOrder.patient?.mrn}
                      </div>
                    </div>
                  </div>

                  {/* Order Information */}
                  <div className="border rounded-lg p-4">
                    <h3 className="font-semibold mb-2">Order Information</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Order Number:</span> {selectedOrder.orderNumber}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Status:</span>{" "}
                        <Badge className={`${getStatusColor(selectedOrder.status)} text-white`}>
                          {selectedOrder.status}
                        </Badge>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Priority:</span>{" "}
                        <Badge variant="outline">{selectedOrder.priority}</Badge>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Order Date:</span> {formatDate(selectedOrder.orderDate)}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Ordered By:</span> Dr. {selectedOrder.doctor?.firstName}{" "}
                        {selectedOrder.doctor?.lastName}
                      </div>
                      {selectedOrder.expectedCompletionDate && (
                        <div>
                          <span className="text-muted-foreground">Expected Completion:</span>{" "}
                          {formatDate(selectedOrder.expectedCompletionDate)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tests Ordered */}
                  <div className="border rounded-lg p-4">
                    <h3 className="font-semibold mb-2">Tests Ordered</h3>
                    <div className="space-y-2">
                      {selectedOrder.testName && selectedOrder.testCode ? (
                        selectedOrder.testName.split(",").map((testName: string, idx: number) => {
                          const testCode = selectedOrder.testCode.split(",")[idx]
                          return (
                            <div key={idx} className="flex items-center justify-between bg-muted/50 rounded p-2">
                              <div>
                                <span className="font-medium text-sm">{testName.trim()}</span>
                                <span className="text-xs text-muted-foreground ml-2">({testCode?.trim()})</span>
                              </div>
                              <Badge variant="outline" className="text-xs">
                                {selectedOrder.status}
                              </Badge>
                            </div>
                          )
                        })
                      ) : (
                        <div className="text-sm text-muted-foreground">No tests specified</div>
                      )}
                    </div>
                  </div>

                  {/* Clinical Notes */}
                  {selectedOrder.clinicalNotes && (
                    <div className="border rounded-lg p-4">
                      <h3 className="font-semibold mb-2">Clinical Notes</h3>
                      <p className="text-sm text-muted-foreground">{selectedOrder.clinicalNotes}</p>
                    </div>
                  )}

                  {/* Sample Collection Info */}
                  {selectedOrder.collectionDate && (
                    <div className="border rounded-lg p-4">
                      <h3 className="font-semibold mb-2">Sample Collection</h3>
                      <div className="text-sm">
                        <div>
                          <span className="text-muted-foreground">Collection Date:</span>{" "}
                          {formatDate(selectedOrder.collectionDate)}
                        </div>
                        {selectedOrder.notes && (
                          <div className="mt-2">
                            <span className="text-muted-foreground">Notes:</span> {selectedOrder.notes}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsOrderDetailsOpen(false)}>
                  Close
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Sample Collection Dialog */}
          <Dialog open={isSampleDialogOpen} onOpenChange={setIsSampleDialogOpen}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Collect Sample</DialogTitle>
                <DialogDescription>
                  Order #{selectedOrder?.orderNumber}
                  <br />
                  Patient: {selectedOrder?.patient?.firstName} {selectedOrder?.patient?.lastName}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="collectedBy">Collected By *</Label>
                  <Input
                    id="collectedBy"
                    placeholder="Enter name of person collecting sample"
                    value={sampleCollectionData.collectedBy}
                    onChange={(e) => setSampleCollectionData({ ...sampleCollectionData, collectedBy: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="collectionNotes">Collection Notes</Label>
                  <Textarea
                    id="collectionNotes"
                    placeholder="Any notes about the sample collection..."
                    value={sampleCollectionData.collectionNotes}
                    onChange={(e) =>
                      setSampleCollectionData({ ...sampleCollectionData, collectionNotes: e.target.value })
                    }
                    rows={3}
                  />
                </div>

                {/* Tests in this order */}
                <div className="border rounded-lg p-3">
                  <h4 className="text-sm font-medium mb-2">Tests in this order:</h4>
                  <div className="space-y-1">
                    {selectedOrder?.testName && selectedOrder?.testCode ? (
                      selectedOrder.testName.split(",").map((testName: string, idx: number) => {
                        const testCode = selectedOrder.testCode.split(",")[idx]
                        return (
                          <div key={idx} className="text-sm text-muted-foreground">
                            • {testName.trim()} ({testCode?.trim()})
                          </div>
                        )
                      })
                    ) : (
                      <div className="text-sm text-muted-foreground">No tests specified</div>
                    )}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsSampleDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSampleCollection} disabled={!sampleCollectionData.collectedBy}>
                  Confirm Collection
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Update Results Dialog */}
          <Dialog open={isResultDialogOpen} onOpenChange={setIsResultDialogOpen}>
            <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Update Test Results</DialogTitle>
                <DialogDescription>
                  Order #{selectedOrder?.orderNumber} - Patient: {selectedOrder?.patient?.firstName}{" "}
                  {selectedOrder?.patient?.lastName}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {/* Reported By */}
                <div className="space-y-2">
                  <Label htmlFor="reportedBy">Reported By *</Label>
                  <Input
                    id="reportedBy"
                    placeholder="Enter name of person reporting results"
                    value={resultData.reportedBy}
                    onChange={(e) => {
                      setResultError("")
                      setResultData({ ...resultData, reportedBy: e.target.value })
                    }}
                  />
                </div>

                {/* Test Results Parameters */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Test Results *</Label>
                    <Button type="button" variant="outline" size="sm" onClick={handleAddResultParameter}>
                      <Plus className="h-4 w-4 mr-1" />
                      Add Parameter
                    </Button>
                  </div>

                  <div className="border rounded-lg p-4 space-y-3 max-h-[300px] overflow-y-auto">
                    {resultData.results.map((result, index) => (
                      <div key={index} className="border rounded-lg p-3 space-y-2 bg-muted/30">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">Parameter {index + 1}</span>
                          {resultData.results.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveResultParameter(index)}
                            >
                              Remove
                            </Button>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label className="text-xs">Parameter Name *</Label>
                            <Input
                              placeholder="e.g., Hemoglobin"
                              value={result.parameter}
                              onChange={(e) => handleResultParameterChange(index, "parameter", e.target.value)}
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-xs">Value *</Label>
                            <Input
                              placeholder="e.g., 14.5"
                              value={result.value}
                              onChange={(e) => handleResultParameterChange(index, "value", e.target.value)}
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-xs">Unit</Label>
                            <Input
                              placeholder="e.g., g/dL"
                              value={result.unit}
                              onChange={(e) => handleResultParameterChange(index, "unit", e.target.value)}
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-xs">Normal Range</Label>
                            <Input
                              placeholder="e.g., 12-16"
                              value={result.normalRange}
                              onChange={(e) => handleResultParameterChange(index, "normalRange", e.target.value)}
                            />
                          </div>

                          <div className="space-y-1 col-span-2">
                            <Label className="text-xs">Flag</Label>
                            <Select
                              value={result.flag}
                              onValueChange={(value) => handleResultParameterChange(index, "flag", value)}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="normal">Normal</SelectItem>
                                <SelectItem value="abnormal">Abnormal</SelectItem>
                                <SelectItem value="critical-low">Critical Low</SelectItem>
                                <SelectItem value="critical-high">Critical High</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Interpretation */}
                <div className="space-y-2">
                  <Label htmlFor="interpretation">Interpretation</Label>
                  <Textarea
                    id="interpretation"
                    placeholder="Enter clinical interpretation of results..."
                    value={resultData.interpretation}
                    onChange={(e) => {
                      setResultError("")
                      setResultData({ ...resultData, interpretation: e.target.value })
                    }}
                    rows={3}
                  />
                </div>

                {/* Critical Values Checkbox */}
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="criticalValues"
                    checked={resultData.criticalValues}
                    onChange={(e) => setResultData({ ...resultData, criticalValues: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <Label htmlFor="criticalValues" className="text-sm font-medium cursor-pointer">
                    Mark as Critical Values (requires immediate attention)
                  </Label>
                </div>

                {/* Tests in this order */}
                <div className="border rounded-lg p-3 bg-muted/50">
                  <h4 className="text-sm font-medium mb-2">Tests in this order:</h4>
                  <div className="space-y-1">
                    {selectedOrder?.testName && selectedOrder?.testCode ? (
                      selectedOrder.testName.split(",").map((testName: string, idx: number) => {
                        const testCode = selectedOrder.testCode.split(",")[idx]
                        return (
                          <div key={idx} className="text-sm text-muted-foreground">
                            • {testName.trim()} ({testCode?.trim()})
                          </div>
                        )
                      })
                    ) : (
                      <div className="text-sm text-muted-foreground">No tests specified</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Error Message */}
              {resultError && (
                <div className="bg-destructive/10 border border-destructive/50 rounded-md p-3 flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-destructive">Error updating results</p>
                    <p className="text-sm text-destructive/90">{resultError}</p>
                  </div>
                </div>
              )}

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsResultDialogOpen(false)
                    setResultError("")
                  }}
                >
                  Cancel
                </Button>
                <Button onClick={handleSubmitResults} disabled={!resultData.reportedBy}>
                  Complete Order
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* View Results Dialog */}
          <Dialog open={isViewResultsOpen} onOpenChange={setIsViewResultsOpen}>
            <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Test Results</DialogTitle>
                <DialogDescription>Order #{viewResultsData?.orderNumber}</DialogDescription>
              </DialogHeader>

              {viewResultsData && (
                <div className="space-y-4">
                  {/* Patient Information */}
                  <div className="border rounded-lg p-4 bg-muted/30">
                    <h3 className="font-semibold mb-2">Patient Information</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Name:</span> {viewResultsData.patient?.firstName}{" "}
                        {viewResultsData.patient?.lastName}
                      </div>
                      <div>
                        <span className="text-muted-foreground">MRN:</span> {viewResultsData.patient?.mrn}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Test:</span> {viewResultsData.testName}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Result Date:</span>{" "}
                        {viewResultsData.resultDate ? formatDate(viewResultsData.resultDate) : "N/A"}
                      </div>
                    </div>
                  </div>

                  {/* Results */}
                  {viewResultsData.results && viewResultsData.results.length > 0 ? (
                    viewResultsData.results.map((result: any, idx: number) => (
                      <div key={idx} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-semibold">{result.testName}</h3>
                          {result.criticalValues && (
                            <Badge className="bg-red-500 text-white">
                              <AlertCircle className="h-3 w-3 mr-1" />
                              Critical
                            </Badge>
                          )}
                        </div>

                        <div className="text-sm text-muted-foreground mb-3">
                          Reported by: {result.reportedBy} on {formatDate(result.reportedDate)}
                        </div>

                        {/* Result Items Table */}
                        {result.resultItems && result.resultItems.length > 0 && (
                          <div className="border rounded overflow-hidden mb-3">
                            <table className="w-full text-sm">
                              <thead className="bg-muted">
                                <tr>
                                  <th className="text-left p-2">Parameter</th>
                                  <th className="text-left p-2">Value</th>
                                  <th className="text-left p-2">Unit</th>
                                  <th className="text-left p-2">Normal Range</th>
                                  <th className="text-left p-2">Flag</th>
                                </tr>
                              </thead>
                              <tbody>
                                {result.resultItems.map((item: any, itemIdx: number) => (
                                  <tr key={itemIdx} className="border-t">
                                    <td className="p-2 font-medium">{item.parameter}</td>
                                    <td className="p-2">{item.value}</td>
                                    <td className="p-2 text-muted-foreground">{item.unit || "-"}</td>
                                    <td className="p-2 text-muted-foreground">{item.normalRange || "-"}</td>
                                    <td className="p-2">
                                      <div
                                        className={`flex items-center gap-1 ${getFlagColor(item.flag as CriticalFlag)}`}
                                      >
                                        {getFlagIcon(item.flag as CriticalFlag)}
                                        <span className="capitalize">{item.flag || "normal"}</span>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {/* Interpretation */}
                        {result.interpretation && (
                          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded p-3">
                            <div className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
                              Interpretation:
                            </div>
                            <div className="text-sm text-blue-800 dark:text-blue-200">{result.interpretation}</div>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">No results available</div>
                  )}
                </div>
              )}

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsViewResultsOpen(false)}>
                  Close
                </Button>
                <Button onClick={() => handleDownloadResults(viewResultsData)}>Download Results</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Delete Package Confirmation Dialog */}
          <Dialog open={isDeletePackageOpen} onOpenChange={setIsDeletePackageOpen}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Delete Package</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete this package? This action cannot be undone.
                </DialogDescription>
              </DialogHeader>

              {packageToDelete && (
                <div className="border rounded-lg p-4 bg-muted/30">
                  <div className="font-semibold mb-1">{packageToDelete.name}</div>
                  <div className="text-sm text-muted-foreground mb-2">{packageToDelete.description}</div>
                  <div className="text-sm">
                    <span className="text-muted-foreground">Price:</span>{" "}
                    <span className="font-medium">{dynamicFormatCurrency(packageToDelete.price)}</span>
                  </div>
                  <div className="text-sm">
                    <span className="text-muted-foreground">Tests:</span>{" "}
                    <span className="font-medium">{packageToDelete.tests?.length || 0}</span>
                  </div>
                </div>
              )}

              {deleteError && (
                <div className="bg-destructive/10 border border-destructive/50 rounded-md p-3 flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-destructive">Error deleting package</p>
                    <p className="text-sm text-destructive/90">{deleteError}</p>
                  </div>
                </div>
              )}

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsDeletePackageOpen(false)
                    setPackageToDelete(null)
                    setDeleteError("")
                  }}
                >
                  Cancel
                </Button>
                <Button variant="destructive" onClick={confirmDeletePackage}>
                  Delete Package
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Order Package Dialog */}
          <Dialog open={isOrderPackageOpen} onOpenChange={setIsOrderPackageOpen}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Order Package</DialogTitle>
                <DialogDescription>Create a lab order with all tests from this package</DialogDescription>
              </DialogHeader>

              {selectedPackage && (
                <div className="space-y-4">
                  {/* Package Information */}
                  <div className="border rounded-lg p-4 bg-muted/30">
                    <div className="font-semibold text-lg mb-1">{selectedPackage.name}</div>
                    <div className="text-sm text-muted-foreground mb-2">{selectedPackage.description}</div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Package Price:</span>
                      <span className="text-lg font-bold">{dynamicFormatCurrency(selectedPackage.price)}</span>
                    </div>
                  </div>

                  {/* Tests in Package */}
                  <div className="border rounded-lg p-4">
                    <div className="text-sm font-medium mb-2">
                      Included Tests ({selectedPackage.tests?.length || 0}):
                    </div>
                    <div className="space-y-2 max-h-[200px] overflow-y-auto">
                      {(selectedPackage.tests || []).map((test: any) => (
                        <div key={test.id} className="flex items-center justify-between bg-muted/50 rounded p-2">
                          <div>
                            <span className="font-medium text-sm">{test.name}</span>
                            <span className="text-xs text-muted-foreground ml-2">({test.code})</span>
                          </div>
                          <span className="text-xs text-muted-foreground">{dynamicFormatCurrency(test.price)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Patient Selection */}
                  <div className="space-y-2">
                    <Label htmlFor="packagePatient">Patient *</Label>
                    <Select
                      value={packageOrderData.patientId}
                      onValueChange={(value) => {
                        setPackageOrderError("")
                        setPackageOrderData((prev) => ({ ...prev, patientId: value }))
                      }}
                    >
                      <SelectTrigger
                        id="packagePatient"
                        className={packageOrderData.patientId === "" ? "border-muted-foreground/50" : ""}
                      >
                        <SelectValue placeholder="Select patient" />
                      </SelectTrigger>
                      <SelectContent>
                        {patients && patients.length > 0 ? (
                          patients.map((patient) => (
                            <SelectItem key={patient.id} value={patient.id}>
                              {patient.firstName} {patient.lastName} - MRN: {patient.mrn}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="no-patients" disabled>
                            No patients available
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    {packageOrderData.patientId === "" && (
                      <p className="text-xs text-muted-foreground">Please select a patient</p>
                    )}
                  </div>

                  {/* Priority Selection */}
                  <div className="space-y-2">
                    <Label htmlFor="packagePriority">Priority *</Label>
                    <Select
                      value={packageOrderData.priority}
                      onValueChange={(value) => {
                        setPackageOrderError("")
                        setPackageOrderData((prev) => ({ ...prev, priority: value }))
                      }}
                    >
                      <SelectTrigger id="packagePriority">
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="routine">Routine</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                        <SelectItem value="stat">Stat</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Clinical Notes */}
                  <div className="space-y-2">
                    <Label htmlFor="packageClinicalNotes">Clinical Notes</Label>
                    <Textarea
                      id="packageClinicalNotes"
                      placeholder="Enter clinical indication..."
                      value={packageOrderData.clinicalNotes}
                      onChange={(e) => {
                        setPackageOrderError("")
                        setPackageOrderData((prev) => ({ ...prev, clinicalNotes: e.target.value }))
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Error Message */}
              {packageOrderError && (
                <div className="bg-destructive/10 border border-destructive/50 rounded-md p-3 flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-destructive">Error creating order</p>
                    <p className="text-sm text-destructive/90">{packageOrderError}</p>
                  </div>
                </div>
              )}

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsOrderPackageOpen(false)
                    setSelectedPackage(null)
                    setPackageOrderError("")
                  }}
                >
                  Cancel
                </Button>
                <Button onClick={handleCreatePackageOrder} disabled={!packageOrderData.patientId}>
                  Create Order
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
