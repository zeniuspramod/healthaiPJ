"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DollarSign, FileText, Search, CreditCard, AlertCircle, Clock, Receipt, Shield } from "lucide-react"
import { mockInvoices, mockPayments, mockInsuranceClaims, getPatientById } from "@/lib/mock-data"
import { formatDate } from "@/lib/utils/date-utils"
import Link from "next/link"

export default function BillingPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedStatus, setSelectedStatus] = useState<string>("all")

  const filteredInvoices = mockInvoices.filter((invoice) => {
    const patient = getPatientById(invoice.patientId)
    const matchesSearch =
      patient?.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient?.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      invoice.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesStatus = selectedStatus === "all" || invoice.status === selectedStatus

    return matchesSearch && matchesStatus
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-500"
      case "pending":
        return "bg-yellow-500"
      case "partially-paid":
        return "bg-blue-500"
      case "overdue":
        return "bg-red-500"
      case "cancelled":
        return "bg-gray-500"
      default:
        return "bg-gray-500"
    }
  }

  const getClaimStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-500"
      case "approved":
        return "bg-blue-500"
      case "under-review":
        return "bg-yellow-500"
      case "submitted":
        return "bg-purple-500"
      case "rejected":
        return "bg-red-500"
      default:
        return "bg-gray-500"
    }
  }

  const totalRevenue = mockInvoices.filter((inv) => inv.status === "paid").reduce((sum, inv) => sum + inv.total, 0)
  const pendingAmount = mockInvoices
    .filter((inv) => inv.status === "pending" || inv.status === "partially-paid")
    .reduce((sum, inv) => sum + inv.amountDue, 0)
  const overdueAmount = mockInvoices
    .filter((inv) => inv.status === "overdue")
    .reduce((sum, inv) => sum + inv.amountDue, 0)
  const totalClaims = mockInsuranceClaims.length
  const approvedClaims = mockInsuranceClaims.filter((c) => c.status === "approved" || c.status === "paid").length

  return (
    <ProtectedRoute allowedRoles={["admin", "receptionist"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Billing & Revenue Management</h1>
              <p className="text-muted-foreground">Manage invoices, payments, and insurance claims</p>
            </div>
            <Button className="gap-2">
              <FileText className="h-4 w-4" />
              Create Invoice
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">From paid invoices</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Payments</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${pendingAmount.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">Awaiting payment</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Overdue Amount</CardTitle>
                <AlertCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">${overdueAmount.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">Requires follow-up</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Insurance Claims</CardTitle>
                <Shield className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {approvedClaims}/{totalClaims}
                </div>
                <p className="text-xs text-muted-foreground">Approved claims</p>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <Tabs defaultValue="invoices" className="space-y-4">
            <TabsList>
              <TabsTrigger value="invoices">Invoices</TabsTrigger>
              <TabsTrigger value="payments">Payments</TabsTrigger>
              <TabsTrigger value="claims">Insurance Claims</TabsTrigger>
            </TabsList>

            {/* Invoices Tab */}
            <TabsContent value="invoices" className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>All Invoices</CardTitle>
                      <CardDescription>Manage patient invoices and billing</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <div className="relative">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search invoices..."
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
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                        <option value="partially-paid">Partially Paid</option>
                        <option value="overdue">Overdue</option>
                      </select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {filteredInvoices.map((invoice) => {
                      const patient = getPatientById(invoice.patientId)

                      return (
                        <div key={invoice.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-lg">{invoice.invoiceNumber}</span>
                                <Badge className={`${getStatusColor(invoice.status)} text-white`}>
                                  {invoice.status}
                                </Badge>
                              </div>
                              <div className="text-sm text-muted-foreground">
                                <Link href={`/dashboard/patients/${patient?.id}`} className="hover:underline">
                                  {patient?.firstName} {patient?.lastName}
                                </Link>
                                {" • "}
                                <span>MRN: {patient?.mrn}</span>
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Invoice Date: {formatDate(invoice.invoiceDate)} • Due: {formatDate(invoice.dueDate)}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-2xl font-bold">${invoice.total.toLocaleString()}</div>
                              {invoice.amountDue > 0 && (
                                <div className="text-sm text-red-600 font-medium">
                                  Due: ${invoice.amountDue.toLocaleString()}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2 mb-3">
                            <div className="text-sm font-medium">Invoice Items:</div>
                            {(invoice.items as unknown as any[]).map((item) => (
                              <div key={item.id} className="flex justify-between text-sm pl-4">
                                <span className="text-muted-foreground">
                                  {item.description} (x{item.quantity})
                                </span>
                                <span className="font-medium">${item.total.toLocaleString()}</span>
                              </div>
                            ))}
                            <div className="border-t pt-2 flex justify-between text-sm">
                              <span>Subtotal:</span>
                              <span>${invoice.subtotal.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span>Tax:</span>
                              <span>${invoice.tax.toLocaleString()}</span>
                            </div>
                            {invoice.discount > 0 && (
                              <div className="flex justify-between text-sm text-green-600">
                                <span>Discount:</span>
                                <span>-${invoice.discount.toLocaleString()}</span>
                              </div>
                            )}
                          </div>

                          <div className="flex gap-2">
                            <Button variant="outline" size="sm">
                              <Receipt className="h-4 w-4 mr-2" />
                              View Details
                            </Button>
                            {invoice.status !== "paid" && (
                              <Button size="sm">
                                <CreditCard className="h-4 w-4 mr-2" />
                                Record Payment
                              </Button>
                            )}
                            <Button variant="outline" size="sm">
                              Download PDF
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Payments Tab */}
            <TabsContent value="payments" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Payment History</CardTitle>
                  <CardDescription>All recorded payments and transactions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {mockPayments.map((payment) => {
                      const patient = getPatientById(payment.patientId)
                      const invoice = mockInvoices.find((inv) => inv.id === payment.invoiceId)

                      return (
                        <div key={payment.id} className="flex items-center justify-between border-b pb-4 last:border-0">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">
                                {patient?.firstName} {patient?.lastName}
                              </span>
                              <Badge variant="outline">{invoice?.invoiceNumber}</Badge>
                              <Badge
                                className={
                                  payment.status === "completed"
                                    ? "bg-green-500 text-white"
                                    : "bg-yellow-500 text-white"
                                }
                              >
                                {payment.status}
                              </Badge>
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Payment Method: <span className="capitalize font-medium">{payment.method}</span>
                              {payment.transactionId && <span> • Transaction ID: {payment.transactionId}</span>}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Payment Date: {formatDate(payment.paymentDate)}
                            </div>
                            {payment.notes && (
                              <div className="text-xs text-muted-foreground italic">{payment.notes}</div>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="text-xl font-bold text-green-600">${payment.amount.toLocaleString()}</div>
                            <Button variant="outline" size="sm" className="mt-2 bg-transparent">
                              View Receipt
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Insurance Claims Tab */}
            <TabsContent value="claims" className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Insurance Claims</CardTitle>
                      <CardDescription>Track and manage insurance claim submissions</CardDescription>
                    </div>
                    <Button className="gap-2">
                      <Shield className="h-4 w-4" />
                      Submit New Claim
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {mockInsuranceClaims.map((claim) => {
                      const patient = getPatientById(claim.patientId)
                      const invoice = mockInvoices.find((inv) => inv.id === claim.invoiceId)

                      return (
                        <div key={claim.id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">{claim.claimNumber}</span>
                                <Badge className={`${getClaimStatusColor(claim.status)} text-white`}>
                                  {claim.status}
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
                                <span className="text-muted-foreground">Insurance:</span>{" "}
                                <span className="font-medium">{claim.insuranceProvider}</span>
                              </div>
                              <div className="text-sm">
                                <span className="text-muted-foreground">Policy:</span> {claim.policyNumber}
                              </div>
                              <div className="text-sm">
                                <span className="text-muted-foreground">Invoice:</span> {invoice?.invoiceNumber}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm text-muted-foreground">Claim Amount</div>
                              <div className="text-xl font-bold">${claim.claimAmount.toLocaleString()}</div>
                              {claim.approvedAmount && (
                                <div className="text-sm text-green-600 font-medium">
                                  Approved: ${claim.approvedAmount.toLocaleString()}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="space-y-1 text-xs text-muted-foreground mb-3">
                            <div>Submitted: {formatDate(claim.submittedDate)}</div>
                            {claim.reviewedDate && <div>Reviewed: {formatDate(claim.reviewedDate)}</div>}
                            {claim.paidDate && <div>Paid: {formatDate(claim.paidDate)}</div>}
                            {claim.rejectionReason && (
                              <div className="text-red-600">Rejection Reason: {claim.rejectionReason}</div>
                            )}
                            {claim.notes && <div className="italic">{claim.notes}</div>}
                          </div>

                          <div className="flex gap-2">
                            <Button variant="outline" size="sm">
                              View Details
                            </Button>
                            {claim.status === "draft" && <Button size="sm">Submit Claim</Button>}
                            {claim.status === "rejected" && <Button size="sm">Resubmit</Button>}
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
