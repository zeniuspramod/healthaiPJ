'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/auth-context'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { InvoiceList } from '@/components/billing/invoice-card'
import { PaymentHistory, PaymentSummary } from '@/components/billing/payment-history'
import {
  getBillingSummaryAction,
  getPatientInvoicesAction,
  getPaymentHistoryAction,
  payInvoiceAction
} from '@/app/actions/patient-billing-actions'
import {
  PatientBillingService,
  formatCurrency,
  type BillingSummary,
  type PaymentHistory as PaymentHistoryType
} from '@/lib/services/patient-billing-service'
import { Invoice, Payment } from '@/lib/types'
import {
  DollarSign,
  FileText,
  CreditCard,
  AlertTriangle,
  TrendingUp,
  Calendar,
  Download,
  RefreshCw
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'

// ============================================
// BILLING PAGE COMPONENT
// ============================================

export default function BillingPage() {
  const { user } = useAuth()
  const { toast } = useToast()

  const [billingSummary, setBillingSummary] = useState<BillingSummary | null>(null)
  const [allInvoices, setAllInvoices] = useState<Invoice[]>([])
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryType | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')

  const patientId = user?.patientId
  const tenantId = user?.tenantId

  // Load billing data
  const loadBillingData = async () => {
    if (!patientId || !tenantId) return

    try {
      setRefreshing(true)

      const [summary, invoices, payments] = await Promise.all([
        getBillingSummaryAction(patientId, tenantId),
        getPatientInvoicesAction(patientId, tenantId, { limit: 50 }),
        getPaymentHistoryAction(patientId, tenantId, { limit: 50 })
      ])

      setBillingSummary(summary)
      setAllInvoices(invoices)
      setPaymentHistory(payments)
    } catch (error) {
      console.error('Failed to load billing data:', error)
      toast({
        title: 'Error',
        description: 'Failed to load billing information. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    if (user?.patientId && user?.tenantId) {
      loadBillingData()
    }
  }, [user?.patientId, user?.tenantId])

  const handleViewInvoiceDetails = (invoice: Invoice) => {
    // TODO: Implement invoice details modal or navigation
    toast({
      title: 'Invoice Details',
      description: `Viewing details for invoice #${invoice.invoiceNumber}`,
    })
  }

  const handlePayNow = async (invoice: Invoice) => {
    if (!patientId || !tenantId) return

    try {
      toast({
        title: 'Processing Payment',
        description: `Initiating payment for invoice #${invoice.invoiceNumber}...`,
      })

      const success = await payInvoiceAction(
        invoice.id,
        patientId,
        tenantId,
        invoice.amountDue,
        'card' // Default to card for now
      )

      if (success) {
        toast({
          title: 'Payment Successful',
          description: `Payment for invoice #${invoice.invoiceNumber} processed successfully.`,
          variant: 'default', // success variant? use default for now
        })
        loadBillingData() // Refresh data
      } else {
        toast({
          title: 'Payment Failed',
          description: `Payment for invoice #${invoice.invoiceNumber} failed.`,
          variant: 'destructive',
        })
      }

    } catch (error) {
      console.error('Payment failed', error)
      toast({
        title: 'Payment Error',
        description: 'An error occurred while processing payment.',
        variant: 'destructive',
      })
    }
  }

  const handleRefresh = () => {
    loadBillingData()
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <p className="text-gray-500">Please log in to view your billing information.</p>
        </div>
      </div>
    )
  }

  const outstandingInvoices = allInvoices.filter(
    invoice => invoice.amountDue > 0 && invoice.status !== 'cancelled'
  )

  const overdueInvoices = allInvoices.filter(
    invoice => PatientBillingService.isInvoiceOverdue(invoice)
  )

  const paidInvoices = allInvoices.filter(
    invoice => invoice.status === 'paid'
  )

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Billing & Payments</h1>
          <p className="text-gray-600 mt-1">
            Manage your medical bills and payment history
          </p>
        </div>

        <div className="flex space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Billing Summary Cards */}
      {billingSummary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <div>
                  <p className="text-sm text-gray-500">Outstanding Balance</p>
                  {formatCurrency(billingSummary.totalOutstanding)}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                <div>
                  <p className="text-sm text-gray-500">Total Paid</p>
                  {formatCurrency(billingSummary.totalPaid)}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
                <div>
                  <p className="text-sm text-gray-500">Overdue Amount</p>
                  {formatCurrency(billingSummary.overdueAmount)}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Calendar className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-sm text-gray-500">Upcoming Dues</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {billingSummary.upcomingDues.length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Overdue Alert */}
      {overdueInvoices.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <div>
                <p className="font-medium text-red-800">
                  You have {overdueInvoices.length} overdue invoice{overdueInvoices.length !== 1 ? 's' : ''}
                </p>
                <p className="text-sm text-red-600">
                  Please make payment as soon as possible to avoid late fees.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="invoices">
            All Invoices
            {outstandingInvoices.length > 0 && (
              <Badge variant="destructive" className="ml-2">
                {outstandingInvoices.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="outstanding">
            Outstanding
            {outstandingInvoices.length > 0 && (
              <Badge variant="destructive" className="ml-2">
                {outstandingInvoices.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="payments">Payment History</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Invoices */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FileText className="h-5 w-5" />
                  <span>Recent Invoices</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <InvoiceList
                  invoices={allInvoices.slice(0, 3)}
                  onViewDetails={handleViewInvoiceDetails}
                  onPayNow={handlePayNow}
                  compact={true}
                  emptyMessage="No recent invoices"
                />
                {allInvoices.length > 3 && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-4"
                    onClick={() => setActiveTab('invoices')}
                  >
                    View All Invoices
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Recent Payments */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <CreditCard className="h-5 w-5" />
                  <span>Recent Payments</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {paymentHistory && (
                  <PaymentHistory
                    payments={paymentHistory.payments.slice(0, 3)}
                    compact={true}
                    emptyMessage="No recent payments"
                  />
                )}
                {paymentHistory && paymentHistory.payments.length > 3 && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-4"
                    onClick={() => setActiveTab('payments')}
                  >
                    View All Payments
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Upcoming Dues */}
          {billingSummary && billingSummary.upcomingDues.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Calendar className="h-5 w-5" />
                  <span>Upcoming Due Dates</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <InvoiceList
                  invoices={billingSummary.upcomingDues}
                  onViewDetails={handleViewInvoiceDetails}
                  onPayNow={handlePayNow}
                  compact={true}
                />
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* All Invoices Tab */}
        <TabsContent value="invoices">
          <Card>
            <CardHeader>
              <CardTitle>All Invoices</CardTitle>
            </CardHeader>
            <CardContent>
              <InvoiceList
                invoices={allInvoices}
                onViewDetails={handleViewInvoiceDetails}
                onPayNow={handlePayNow}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Outstanding Tab */}
        <TabsContent value="outstanding">
          <Card>
            <CardHeader>
              <CardTitle>Outstanding Invoices</CardTitle>
            </CardHeader>
            <CardContent>
              <InvoiceList
                invoices={outstandingInvoices}
                onViewDetails={handleViewInvoiceDetails}
                onPayNow={handlePayNow}
                emptyMessage="No outstanding invoices. All bills are paid!"
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payment History Tab */}
        <TabsContent value="payments" className="space-y-6">
          {paymentHistory && (
            <>
              <PaymentSummary
                payments={paymentHistory.payments}
                totalPaid={paymentHistory.totalPaid}
                lastPaymentDate={paymentHistory.lastPaymentDate}
              />

              <Card>
                <CardHeader>
                  <CardTitle>Payment History</CardTitle>
                </CardHeader>
                <CardContent>
                  <PaymentHistory
                    payments={paymentHistory.payments}
                    showInvoiceNumber={true}
                  />
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}