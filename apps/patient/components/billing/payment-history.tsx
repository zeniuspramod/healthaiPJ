'use client'

import { Payment } from '@/lib/types'
import { PatientBillingService } from '@/lib/services/patient-billing-service'
import { formatDate } from '@/lib/utils/date-utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  CreditCard, 
  DollarSign, 
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw
} from 'lucide-react'

// ============================================
// TYPE DEFINITIONS
// ============================================

interface PaymentHistoryProps {
  payments: Payment[]
  showInvoiceNumber?: boolean
  compact?: boolean
  emptyMessage?: string
}

interface PaymentCardProps {
  payment: Payment
  showInvoiceNumber?: boolean
  compact?: boolean
}

// ============================================
// PAYMENT CARD COMPONENT
// ============================================

export function PaymentCard({ 
  payment, 
  showInvoiceNumber = true,
  compact = false 
}: PaymentCardProps) {
  const getStatusIcon = () => {
    switch (payment.status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-600" />
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />
      case 'refunded':
        return <RefreshCw className="h-4 w-4 text-blue-600" />
      default:
        return <DollarSign className="h-4 w-4 text-gray-600" />
    }
  }

  const getStatusColor = () => {
    switch (payment.status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'refunded':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusDisplay = (status: string) => {
    const statusMap: Record<string, string> = {
      completed: 'Completed',
      failed: 'Failed',
      pending: 'Pending',
      refunded: 'Refunded',
    }
    return statusMap[status] || status
  }

  if (compact) {
    return (
      <Card className="hover:shadow-sm transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {getStatusIcon()}
              <div>
                <p className="font-medium text-sm">
                  {PatientBillingService.formatCurrency(payment.amount)}
                </p>
                <p className="text-xs text-gray-500">
                  {formatDate(payment.paymentDate)}
                </p>
              </div>
            </div>
            
            <div className="text-right">
              <p className="text-xs text-gray-500 mb-1">
                {PatientBillingService.getPaymentMethodDisplay(payment.method)}
              </p>
              <Badge variant="outline" className={`text-xs ${getStatusColor()}`}>
                {getStatusDisplay(payment.status)}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center space-x-2">
            {getStatusIcon()}
            <span>Payment</span>
          </CardTitle>
          <Badge variant="outline" className={getStatusColor()}>
            {getStatusDisplay(payment.status)}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Payment Details */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center space-x-2">
            <DollarSign className="h-4 w-4 text-gray-500" />
            <div>
              <p className="text-gray-500">Amount</p>
              <p className="font-semibold text-lg">
                {PatientBillingService.formatCurrency(payment.amount)}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <div>
              <p className="text-gray-500">Payment Date</p>
              <p className="font-medium">{formatDate(payment.paymentDate)}</p>
            </div>
          </div>
        </div>

        {/* Payment Method */}
        <div className="bg-gray-50 p-3 rounded-lg">
          <div className="flex items-center space-x-2">
            <CreditCard className="h-4 w-4 text-gray-500" />
            <div>
              <p className="text-gray-500 text-sm">Payment Method</p>
              <p className="font-medium">
                {PatientBillingService.getPaymentMethodDisplay(payment.method)}
              </p>
            </div>
          </div>
        </div>

        {/* Invoice Reference */}
        {showInvoiceNumber && payment.invoiceId && (
          <div className="text-sm">
            <p className="text-gray-500">Invoice Reference</p>
            <p className="font-medium">#{payment.invoiceId}</p>
          </div>
        )}

        {/* Transaction ID */}
        {payment.transactionId && (
          <div className="text-sm">
            <p className="text-gray-500">Transaction ID</p>
            <p className="font-mono text-xs bg-gray-100 p-2 rounded">
              {payment.transactionId}
            </p>
          </div>
        )}

        {/* Notes */}
        {payment.notes && (
          <div className="pt-2 border-t border-gray-100">
            <p className="text-xs text-gray-500">Notes</p>
            <p className="text-sm text-gray-700 mt-1">{payment.notes}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================
// PAYMENT HISTORY COMPONENT
// ============================================

export function PaymentHistory({ 
  payments, 
  showInvoiceNumber = true,
  compact = false,
  emptyMessage = "No payment history found"
}: PaymentHistoryProps) {
  if (payments.length === 0) {
    return (
      <div className="text-center py-8">
        <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500">{emptyMessage}</p>
      </div>
    )
  }

  // Group payments by month for better organization
  const groupedPayments = payments.reduce((groups, payment) => {
    const monthYear = new Date(payment.paymentDate).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long'
    })
    
    if (!groups[monthYear]) {
      groups[monthYear] = []
    }
    
    groups[monthYear].push(payment)
    return groups
  }, {} as Record<string, Payment[]>)

  return (
    <div className="space-y-6">
      {Object.entries(groupedPayments).map(([monthYear, monthPayments]) => (
        <div key={monthYear}>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">{monthYear}</h3>
          <div className="space-y-4">
            {monthPayments.map((payment) => (
              <PaymentCard
                key={payment.id}
                payment={payment}
                showInvoiceNumber={showInvoiceNumber}
                compact={compact}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ============================================
// PAYMENT SUMMARY COMPONENT
// ============================================

interface PaymentSummaryProps {
  payments: Payment[]
  totalPaid: number
  lastPaymentDate?: Date
}

export function PaymentSummary({ 
  payments, 
  totalPaid, 
  lastPaymentDate 
}: PaymentSummaryProps) {
  const completedPayments = payments.filter(p => p.status === 'completed')
  const pendingPayments = payments.filter(p => p.status === 'pending')
  const failedPayments = payments.filter(p => p.status === 'failed')

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <p className="text-sm text-gray-500">Total Paid</p>
              <p className="text-xl font-semibold text-green-600">
                {PatientBillingService.formatCurrency(totalPaid)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center space-x-2">
            <CreditCard className="h-5 w-5 text-blue-600" />
            <div>
              <p className="text-sm text-gray-500">Completed Payments</p>
              <p className="text-xl font-semibold text-blue-600">
                {completedPayments.length}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center space-x-2">
            <Calendar className="h-5 w-5 text-gray-600" />
            <div>
              <p className="text-sm text-gray-500">Last Payment</p>
              <p className="text-sm font-medium text-gray-900">
                {lastPaymentDate ? formatDate(lastPaymentDate) : 'No payments'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {pendingPayments.length > 0 && (
        <Card className="md:col-span-3">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-yellow-600" />
              <div>
                <p className="text-sm text-gray-500">Pending Payments</p>
                <p className="text-lg font-semibold text-yellow-600">
                  {pendingPayments.length} payment{pendingPayments.length !== 1 ? 's' : ''} pending
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {failedPayments.length > 0 && (
        <Card className="md:col-span-3">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <XCircle className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-sm text-gray-500">Failed Payments</p>
                <p className="text-lg font-semibold text-red-600">
                  {failedPayments.length} payment{failedPayments.length !== 1 ? 's' : ''} failed
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}