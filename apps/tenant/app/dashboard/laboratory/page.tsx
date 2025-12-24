"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { FlaskConical, Search, AlertCircle, CheckCircle, Clock, FileText, ImageIcon, Plus, Package } from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import Link from "next/link"
import type { CriticalFlag } from "@/lib/types"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui"
import { LabTestForm } from "@/components/laboratory/lab-test-form"
import { LabPackageForm } from "@/components/laboratory/lab-package-form"
import { CheckInWizard } from "@/components/diagnostic/check-in-wizard"
import { formatCurrency } from "@/lib/utils/format-utils"
import { useTenantConfig } from "@/lib/hooks/use-tenant-config"

export default function LaboratoryPage() {
  const { config, formatCurrency: dynamicFormatCurrency } = useTenantConfig();
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedStatus, setSelectedStatus] = useState<string>("all")
  const [loading, setLoading] = useState(true)
  const [isOrderDialogOpen, setIsOrderDialogOpen] = useState(false)
  const [patients, setPatients] = useState<any[]>([])
  const [testSearchQuery, setTestSearchQuery] = useState("")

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
    fetchPatients()
  }, [])

  const fetchPatients = async () => {
    try {
      const response = await fetch("/api/patients")
      if (response.ok) {
        const data = await response.json()
        setPatients(data)
      }
    } catch (error) {
      console.error("Error fetching patients:", error)
    }
  }

  const fetchLabOrders = async () => {
    try {
      const params = new URLSearchParams()
      if (selectedStatus !== "all") {
        params.append("status", selectedStatus)
      }
      if (searchQuery) {
        params.append("search", searchQuery)
      }

      const response = await fetch(`/api/laboratory/orders?${params}`)
      if (response.ok) {
        const data = await response.json()
        setLabOrders(data)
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
        setLabTests(data)
      }
    } catch (error) {
      console.error("Error fetching lab tests:", error)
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

  const handleCreateOrder = async () => {
    try {
      const response = await fetch("/api/laboratory/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newOrder),
      })

      if (response.ok) {
        setIsOrderDialogOpen(false)
        setNewOrder({ patientId: "", tests: [], priority: "routine", clinicalNotes: "" })
        fetchLabOrders() // Refresh orders list
      } else {
        const error = await response.json()
        alert(`Error creating order: ${error.error}`)
      }
    } catch (error) {
      console.error("Error creating order:", error)
      alert("Failed to create lab order")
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

  const filteredLabOrders = labOrders.filter((order) => {
    const patient = order.patient
    const matchesSearch =
      patient?.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient?.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.orderNumber?.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesStatus = selectedStatus === "all" || order.status === selectedStatus

    return matchesSearch && matchesStatus
  })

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
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Laboratory & Diagnostics</h1>
              <p className="text-muted-foreground">Manage lab tests, results, and diagnostic imaging</p>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <LabTestForm onSuccess={() => {
            fetchLabTests()
            fetchLabOrders()
          }} />
          <Button variant="outline" className="gap-2 bg-transparent">
            <ImageIcon className="h-4 w-4" />
            Order Imaging
          </Button>
          <Button className="gap-2" onClick={() => setIsOrderDialogOpen(true)}>
            <FlaskConical className="h-4 w-4" />
            Order Lab Test
          </Button>
          <LabPackageForm onSuccess={fetchLabPackages} />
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
            <TabsTrigger value="imaging">Imaging</TabsTrigger>
            <TabsTrigger value="tests">Test Catalog</TabsTrigger>
            <TabsTrigger value="packages">Packages</TabsTrigger>
          </TabsList>

          {/* Check-in Tab */}
          <TabsContent value="checkin" className="space-y-4">
            <CheckInWizard onComplete={() => {
              fetchLabOrders()
            }} />
          </TabsContent>

          {/* Lab Orders Tab */}
          <TabsContent value="orders" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Laboratory Orders</CardTitle>
                    <CardDescription>Track and manage lab test orders</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <div className="relative">
                      <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search orders..."
                        className="pl-8 w-[250px]"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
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
                  </div>
                </div>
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
                          {order.tests.map((test: any, idx: number) => (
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

                        {order.sampleCollectionDate && (
                          <div className="text-xs text-muted-foreground mb-3">
                            Sample collected by {order.sampleCollectedBy} on {formatDate(order.sampleCollectionDate)}
                          </div>
                        )}

                        <div className="flex gap-2">
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                          {order.status === "ordered" && (
                            <Button size="sm">
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Collect Sample
                            </Button>
                          )}
                          {order.status === "completed" && (
                            <Button size="sm">
                              <FileText className="h-4 w-4 mr-2" />
                              View Results
                            </Button>
                          )}
                        </div>
                      </div>
                    )
                  })}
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
                  {labResults.map((result) => {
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
                                {result.results.map((item: any, idx: number) => (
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
                  {imagingOrders.map((order) => {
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
                  {labTests.map((test) => (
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
        </Tabs>
      </DashboardLayout>
    </ProtectedRoute>
  )
}

