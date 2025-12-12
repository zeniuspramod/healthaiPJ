'use client'

import { Invoice } from '@/lib/types'
import { PatientBillingService } from '@/lib/services/patient-billing-service'
import { formatDate } from '@/lib/utils/date-utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  Calendar, 
  DollarSign, 
  FileText, 
  AlertTriangle,
  CheckCircle,
  Clock,
  CreditCard
} from 'lucide-react'

// ============================================
// TYPE DEFINITIONS
// ============================================

interface InvoiceCardProps {
  invoice: Invoice
  onViewDetails?: (invoice: Invoice) => void
  onPayNow?: (invoice: Invoice) => void
  showPayButton?: boolean
  compact?: boolean
}

// ============================================
// INVOICE CARD COMPONENT
// ============================================

export function InvoiceCard({ 
  invoice, 
  onViewDetails, 
  onPayNow,
  showPayButton = true,
  compact = false 
}: InvoiceCardProps) {
  const isOverdue = PatientBillingService.isInvoiceOverdue(invoice)
  const daysUntilDue = PatientBillingService.getDaysUntilDue(invoice.dueDate)
  
  const getStatusIcon = () => {
    switch (invoice.status) {
      case 'paid':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'overdue':
        return <AlertTriangle className="h-4 w-4 text-red-600" />
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />
      case 'partially-paid':
        return <CreditCard className="h-4 w-4 text-blue-600" />
      default:
        return <FileText className="h-4 w-4 text-gray-600" />
    }
  }

  const getStatusColor = () => {
    switch (invoice.status) {
      case 'paid':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'overdue':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'partially-paid':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'cancelled':
        return 'bg-gray-100 text-gray-800 border-gray-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getDueDateText = () => {
    if (invoice.status === 'paid') {
      return 'Paid'
    }
    
    if (isOverdue) {
      return `Overdue by ${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) !== 1 ? 's' : ''}`
    }
    
    if (daysUntilDue === 0) {
      return 'Due today'
    }
    
    if (daysUntilDue === 1) {
      return 'Due tomorrow'
    }
    
    if (daysUntilDue > 0) {
      return `Due in ${daysUntilDue} day${daysUntilDue !== 1 ? 's' : ''}`
    }
    
    return formatDate(invoice.dueDate)
  }

  const getDueDateColor = () => {
    if (invoice.status === 'paid') {
      return 'text-green-600'
    }
    
    if (isOverdue) {
      return 'text-red-600'
    }
    
    if (daysUntilDue <= 3) {
      return 'text-yellow-600'
    }
    
    return 'text-gray-600'
  }

  if (compact) {
    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {getStatusIcon()}
              <div>
                <p className="font-medium text-sm">#{invoice.invoiceNumber}</p>
                <p className="text-xs text-gray-500">
                  {formatDate(invoice.invoiceDate)}
                </p>
              </div>
            </div>
            
            <div className="text-right">
              <p className="font-semibold text-sm">
                {PatientBillingService.formatCurrency(invoice.amountDue)}
              </p>
              <Badge variant="outline" className={`text-xs ${getStatusColor()}`}>
                {PatientBillingService.getInvoiceStatusDisplay(invoice.status)}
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
            <span>Invoice #{invoice.invoiceNumber}</span>
          </CardTitle>
          <Badge variant="outline" className={getStatusColor()}>
            {PatientBillingService.getInvoiceStatusDisplay(invoice.status)}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Invoice Details */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center space-x-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <div>
              <p className="text-gray-500">Invoice Date</p>
              <p className="font-medium">{formatDate(invoice.invoiceDate)}</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <div>
              <p className="text-gray-500">Due Date</p>
              <p className={`font-medium ${getDueDateColor()}`}>
                {getDueDateText()}
              </p>
            </div>
          </div>
        </div>

        {/* Amount Details */}
        <div className="bg-gray-50 p-3 rounded-lg">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Total Amount</p>
              <p className="font-semibold text-lg">
                {PatientBillingService.formatCurrency(invoice.total)}
              </p>
            </div>
            
            <div>
              <p className="text-gray-500">Amount Due</p>
              <p className={`font-semibold text-lg ${
                invoice.amountDue > 0 ? 'text-red-600' : 'text-green-600'
              }`}>
                {PatientBillingService.formatCurrency(invoice.amountDue)}
              </p>
            </div>
          </div>
          
          {invoice.amountPaid > 0 && (
            <div className="mt-2 pt-2 border-t border-gray-200">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Amount Paid</span>
                <span className="font-medium text-green-600">
                  {PatientBillingService.formatCurrency(invoice.amountPaid)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Invoice Items Preview */}
        {invoice.items && invoice.items.length > 0 && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Services</p>
            <div className="space-y-1">
              {invoice.items.slice(0, 3).map((item, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <span className="text-gray-600 truncate">
                    {item.description}
                    {item.quantity > 1 && ` (×${item.quantity})`}
                  </span>
                  <span className="font-medium ml-2">
                    {PatientBillingService.formatCurrency(item.total)}
                  </span>
                </div>
              ))}
              {invoice.items.length > 3 && (
                <p className="text-xs text-gray-500">
                  +{invoice.items.length - 3} more item{invoice.items.length - 3 !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex space-x-2 pt-2">
          {onViewDetails && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onViewDetails(invoice)}
              className="flex-1"
            >
              <FileText className="h-4 w-4 mr-2" />
              View Details
            </Button>
          )}
          
          {showPayButton && invoice.amountDue > 0 && invoice.status !== 'cancelled' && onPayNow && (
            <Button
              size="sm"
              onClick={() => onPayNow(invoice)}
              className="flex-1"
              variant={isOverdue ? "destructive" : "default"}
            >
              <DollarSign className="h-4 w-4 mr-2" />
              {isOverdue ? 'Pay Overdue' : 'Pay Now'}
            </Button>
          )}
        </div>

        {/* Notes */}
        {invoice.notes && (
          <div className="pt-2 border-t border-gray-100">
            <p className="text-xs text-gray-500">Notes</p>
            <p className="text-sm text-gray-700 mt-1">{invoice.notes}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================
// INVOICE LIST COMPONENT
// ============================================

interface InvoiceListProps {
  invoices: Invoice[]
  onViewDetails?: (invoice: Invoice) => void
  onPayNow?: (invoice: Invoice) => void
  showPayButton?: boolean
  compact?: boolean
  emptyMessage?: string
}

export function InvoiceList({ 
  invoices, 
  onViewDetails, 
  onPayNow,
  showPayButton = true,
  compact = false,
  emptyMessage = "No invoices found"
}: InvoiceListProps) {
  if (invoices.length === 0) {
    return (
      <div className="text-center py-8">
        <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {invoices.map((invoice) => (
        <InvoiceCard
          key={invoice.id}
          invoice={invoice}
          onViewDetails={onViewDetails}
          onPayNow={onPayNow}
          showPayButton={showPayButton}
          compact={compact}
        />
      ))}
    </div>
  )
}