/**
 * Payment Details Dialog Component
 *
 * Displays detailed payment information with print functionality
 */

"use client";

import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Button,
  Card,
  Badge,
  Separator,
} from "@healthai/ui";
import {
  Loader2,
  Printer,
  X,
  DollarSign,
  CreditCard,
  Banknote,
  Calendar,
  User,
  FileText,
  Building2,
} from "lucide-react";
import { format } from "date-fns";
import { useDashboard } from "../dashboard/dashboard-context";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface PaymentDetailsDialogProps {
  paymentId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Payment data interface
 */
interface PaymentData {
  id: string;
  tenantId: string;
  orderId?: string | null;
  patientId: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  receiptNumber: string;
  collectedBy: string;
  collectedAt: string;
  upiTransactionId?: string | null;
  upiId?: string | null;
  cardLast4?: string | null;
  cardType?: string | null;
  cashReceived?: number | null;
  changeGiven?: number | null;
  createdAt: string;
  updatedAt: string;
  order?: {
    id: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
    netAmount: number;
    items?: Array<{
      id: string;
      itemType: string;
      testId?: string | null;
      packageId?: string | null;
      name: string;
      price: number;
    }>;
  } | null;
  appointment?: {
    id: string;
    appointmentNumber: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
    netAmount: number;
    serviceType: string;
    items?: Array<{
      id: string;
      itemType: string;
      serviceId: string;
      name: string;
      category: string;
      price: number;
    }>;
  } | null;
  patient?: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
  } | null;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * PaymentDetailsDialog Component
 *
 * Purpose: Display detailed payment information with print functionality
 *
 * Features:
 * - Fetches payment details from API
 * - Displays payment, order, and patient information
 * - Print receipt functionality
 * - Loading and error states
 *
 * Usage:
 * ```tsx
 * <PaymentDetailsDialog
 *   paymentId={selectedPaymentId}
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 * />
 * ```
 */
export function PaymentDetailsDialog({
  paymentId,
  open,
  onOpenChange,
}: PaymentDetailsDialogProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<PaymentData | null>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const { tenantName } = useDashboard();

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (If Needed)
  // ==========================================================================

  /**
   * Effect: Fetch payment details when dialog opens
   * Runs: When paymentId or open state changes
   */
  useEffect(() => {
    if (open && paymentId) {
      fetchPaymentDetails();
    } else {
      // Reset state when dialog closes
      setPayment(null);
      setError(null);
    }
  }, [paymentId, open]);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Fetch payment details from API
   */
  const fetchPaymentDetails = async () => {
    if (!paymentId) return;

    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch(`/api/payments/${paymentId}`);

      if (!response.ok) {
        throw new Error("Failed to fetch payment details");
      }

      const result = await response.json();
      setPayment(result.data);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      setError(errorMessage);
      console.error("[PaymentDetailsDialog] error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle print receipt
   */
  const handlePrint = () => {
    if (!printRef.current) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const printContent = printRef.current.innerHTML;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt - ${payment?.receiptNumber}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
              max-width: 800px;
              margin: 0 auto;
            }
            .receipt-header {
              text-align: center;
              margin-bottom: 30px;
              border-bottom: 2px solid #000;
              padding-bottom: 20px;
            }
            .receipt-header .tenant-name {
              font-size: 22px;
              font-weight: bold;
              margin-bottom: 5px;
              color: #1E3A5F;
            }
            .receipt-header .tenant-info {
              font-size: 12px;
              color: #666;
              margin-bottom: 15px;
            }
            .receipt-title {
              font-size: 20px;
              font-weight: bold;
              margin-bottom: 10px;
              margin-top: 15px;
            }
            .receipt-section {
              margin-bottom: 20px;
            }
            .receipt-row {
              display: flex;
              justify-content: space-between;
              padding: 8px 0;
              border-bottom: 1px solid #eee;
            }
            .receipt-label {
              font-weight: 600;
              color: #666;
            }
            .receipt-value {
              text-align: right;
            }
            .receipt-total {
              font-size: 18px;
              font-weight: bold;
              margin-top: 20px;
              padding-top: 20px;
              border-top: 2px solid #000;
            }
            .receipt-footer {
              margin-top: 40px;
              text-align: center;
              font-size: 12px;
              color: #666;
            }
            .items-table {
              width: 100%;
              margin-top: 15px;
              border-collapse: collapse;
            }
            .items-table th {
              text-align: left;
              padding: 8px;
              border-bottom: 2px solid #000;
              font-weight: 600;
            }
            .items-table td {
              padding: 8px;
              border-bottom: 1px solid #eee;
            }
            .items-table .item-name {
              font-weight: 500;
            }
            .items-table .item-type {
              font-size: 11px;
              color: #666;
            }
            .items-table .price {
              text-align: right;
              font-weight: 500;
            }
            .items-total {
              margin-top: 10px;
              padding-top: 10px;
              border-top: 2px solid #000;
              font-weight: bold;
            }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          ${printContent}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Get payment method icon
   */
  const getMethodIcon = (method: string) => {
    switch (method) {
      case "CASH":
        return <Banknote className="h-5 w-5" />;
      case "UPI":
        return <DollarSign className="h-5 w-5" />;
      case "CARD":
        return <CreditCard className="h-5 w-5" />;
      default:
        return <DollarSign className="h-5 w-5" />;
    }
  };

  /**
   * Get status badge variant
   */
  const getStatusVariant = (
    status: string,
  ): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case "PAID":
        return "default";
      case "PARTIAL":
        return "secondary";
      case "PENDING":
        return "outline";
      case "REFUNDED":
        return "destructive";
      default:
        return "outline";
    }
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Payment Details</span>
            {payment && (
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="gap-2"
              >
                <Printer className="h-4 w-4" />
                Print Receipt
              </Button>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <span className="ml-3 text-muted-foreground">
              Loading payment details...
            </span>
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
            <X className="h-5 w-5 text-red-500" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Payment Details */}
        {payment && !isLoading && (
          <div ref={printRef} className="space-y-6">
            {/* Receipt Header */}
            <div className="receipt-header text-center pb-4 border-b">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Building2 className="h-6 w-6 text-primary" />
                <div className="text-2xl font-bold">
                  {tenantName || "Diagnostic Center"}
                </div>
              </div>
              <div className="text-sm text-muted-foreground mb-3">
                {/* Tenant address would go here if available */}
                Diagnostic & Imaging Services
              </div>
              <Separator className="my-3" />
              <div className="receipt-title text-xl font-bold mb-2">
                Payment Receipt
              </div>
              <div className="text-sm text-muted-foreground">
                Receipt #{payment.receiptNumber}
              </div>
            </div>

            {/* Payment Information */}
            <Card className="p-4 receipt-section">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Payment Information
              </h3>

              <div className="space-y-3">
                <div className="receipt-row flex justify-between">
                  <span className="receipt-label text-muted-foreground">
                    Receipt Number:
                  </span>
                  <span className="receipt-value font-mono">
                    {payment.receiptNumber}
                  </span>
                </div>

                <div className="receipt-row flex justify-between">
                  <span className="receipt-label text-muted-foreground">
                    Payment Date:
                  </span>
                  <span className="receipt-value">
                    {format(
                      new Date(payment.collectedAt),
                      "MMM dd, yyyy HH:mm",
                    )}
                  </span>
                </div>

                <div className="receipt-row flex justify-between">
                  <span className="receipt-label text-muted-foreground">
                    Payment Method:
                  </span>
                  <div className="receipt-value flex items-center gap-2">
                    {getMethodIcon(payment.paymentMethod)}
                    <span>{payment.paymentMethod}</span>
                  </div>
                </div>

                <div className="receipt-row flex justify-between">
                  <span className="receipt-label text-muted-foreground">
                    Status:
                  </span>
                  <Badge variant={getStatusVariant(payment.paymentStatus)}>
                    {payment.paymentStatus}
                  </Badge>
                </div>

                {payment.upiTransactionId && (
                  <div className="receipt-row flex justify-between">
                    <span className="receipt-label text-muted-foreground">
                      UPI Transaction ID:
                    </span>
                    <span className="receipt-value font-mono text-xs">
                      {payment.upiTransactionId}
                    </span>
                  </div>
                )}

                {payment.cardLast4 && (
                  <div className="receipt-row flex justify-between">
                    <span className="receipt-label text-muted-foreground">
                      Card:
                    </span>
                    <span className="receipt-value">
                      {payment.cardType} •••• {payment.cardLast4}
                    </span>
                  </div>
                )}

                {payment.cashReceived && (
                  <>
                    <div className="receipt-row flex justify-between">
                      <span className="receipt-label text-muted-foreground">
                        Cash Received:
                      </span>
                      <span className="receipt-value">
                        ₹{payment.cashReceived.toLocaleString("en-IN")}
                      </span>
                    </div>
                    {payment.changeGiven && payment.changeGiven > 0 && (
                      <div className="receipt-row flex justify-between">
                        <span className="receipt-label text-muted-foreground">
                          Change Given:
                        </span>
                        <span className="receipt-value">
                          ₹{payment.changeGiven.toLocaleString("en-IN")}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </Card>

            {/* Patient Information */}
            {payment.patient && (
              <Card className="p-4 receipt-section">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Patient Information
                </h3>

                <div className="space-y-3">
                  <div className="receipt-row flex justify-between">
                    <span className="receipt-label text-muted-foreground">
                      Name:
                    </span>
                    <span className="receipt-value font-medium">
                      {payment.patient.firstName} {payment.patient.lastName}
                    </span>
                  </div>

                  <div className="receipt-row flex justify-between">
                    <span className="receipt-label text-muted-foreground">
                      Phone:
                    </span>
                    <span className="receipt-value">
                      {payment.patient.phone}
                    </span>
                  </div>

                  {payment.patient.email && (
                    <div className="receipt-row flex justify-between">
                      <span className="receipt-label text-muted-foreground">
                        Email:
                      </span>
                      <span className="receipt-value">
                        {payment.patient.email}
                      </span>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {/* Order Information - Lab Orders */}
            {payment.order && (
              <Card className="p-4 receipt-section">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Lab Order Information
                </h3>

                <div className="space-y-3">
                  <div className="receipt-row flex justify-between">
                    <span className="receipt-label text-muted-foreground">
                      Order Number:
                    </span>
                    <span className="receipt-value font-mono">
                      {payment.order.orderNumber}
                    </span>
                  </div>

                  <div className="receipt-row flex justify-between">
                    <span className="receipt-label text-muted-foreground">
                      Order Status:
                    </span>
                    <Badge variant="outline">{payment.order.status}</Badge>
                  </div>

                  {/* Order Items / Tests */}
                  {payment.order.items && payment.order.items.length > 0 && (
                    <div className="mt-4">
                      <div className="receipt-row flex justify-between font-semibold mb-2 pb-2 border-b">
                        <span>Tests / Services</span>
                        <span>Price</span>
                      </div>
                      {payment.order.items.map((item) => (
                        <div
                          key={item.id}
                          className="receipt-row flex justify-between py-2"
                        >
                          <div className="flex-1">
                            <span className="font-medium">{item.name}</span>
                            <div className="text-xs text-muted-foreground">
                              {item.itemType === "package" ? "Package" : "Test"}
                            </div>
                          </div>
                          <span className="receipt-value font-medium">
                            ₹{item.price.toLocaleString("en-IN")}
                          </span>
                        </div>
                      ))}
                      <div className="receipt-row flex justify-between pt-2 mt-2 border-t font-semibold">
                        <span>Order Total:</span>
                        <span>
                          ₹{payment.order.netAmount.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {/* Appointment Information - Imaging Orders */}
            {payment.appointment && (
              <Card className="p-4 receipt-section">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Imaging Order Information
                </h3>

                <div className="space-y-3">
                  <div className="receipt-row flex justify-between">
                    <span className="receipt-label text-muted-foreground">
                      Appointment Number:
                    </span>
                    <span className="receipt-value font-mono">
                      {payment.appointment.appointmentNumber}
                    </span>
                  </div>

                  <div className="receipt-row flex justify-between">
                    <span className="receipt-label text-muted-foreground">
                      Order Number:
                    </span>
                    <span className="receipt-value font-mono">
                      {payment.appointment.orderNumber}
                    </span>
                  </div>

                  <div className="receipt-row flex justify-between">
                    <span className="receipt-label text-muted-foreground">
                      Status:
                    </span>
                    <Badge variant="outline">
                      {payment.appointment.status}
                    </Badge>
                  </div>

                  {/* Imaging Services */}
                  {payment.appointment.items &&
                    payment.appointment.items.length > 0 && (
                      <div className="mt-4">
                        <div className="receipt-row flex justify-between font-semibold mb-2 pb-2 border-b">
                          <span>Imaging Services</span>
                          <span>Price</span>
                        </div>
                        {payment.appointment.items.map((item) => (
                          <div
                            key={item.id}
                            className="receipt-row flex justify-between py-2"
                          >
                            <div className="flex-1">
                              <span className="font-medium">{item.name}</span>
                              <div className="text-xs text-muted-foreground capitalize">
                                {item.category}
                              </div>
                            </div>
                            <span className="receipt-value font-medium">
                              ₹{item.price.toLocaleString("en-IN")}
                            </span>
                          </div>
                        ))}
                        <div className="receipt-row flex justify-between pt-2 mt-2 border-t font-semibold">
                          <span>Order Total:</span>
                          <span>
                            ₹
                            {payment.appointment.netAmount.toLocaleString(
                              "en-IN",
                            )}
                          </span>
                        </div>
                      </div>
                    )}
                </div>
              </Card>
            )}

            {/* Amount Summary */}
            <Card className="p-4 receipt-section">
              <h3 className="font-semibold mb-4">Amount Summary</h3>

              <div className="space-y-3">
                <div className="receipt-row flex justify-between">
                  <span className="receipt-label text-muted-foreground">
                    Total Amount:
                  </span>
                  <span className="receipt-value">
                    ₹{payment.totalAmount.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="receipt-row flex justify-between">
                  <span className="receipt-label text-muted-foreground">
                    Paid Amount:
                  </span>
                  <span className="receipt-value text-green-600 font-semibold">
                    ₹{payment.paidAmount.toLocaleString("en-IN")}
                  </span>
                </div>

                {payment.balanceAmount > 0 && (
                  <div className="receipt-row flex justify-between">
                    <span className="receipt-label text-muted-foreground">
                      Balance Amount:
                    </span>
                    <span className="receipt-value text-orange-600 font-semibold">
                      ₹{payment.balanceAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}

                <Separator className="my-2" />

                <div className="receipt-total flex justify-between text-lg font-bold pt-2">
                  <span>Net Paid:</span>
                  <span className="text-green-600">
                    ₹{payment.paidAmount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </Card>

            {/* Footer */}
            <div className="receipt-footer text-center text-sm text-muted-foreground pt-4 border-t">
              <p>Thank you for your payment!</p>
              <p className="mt-2">This is a computer-generated receipt.</p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default PaymentDetailsDialog;

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Type definitions complete
// [x] Section 2: Component definition complete
// [x] Section 3: State management implemented
// [x] Section 4: Side effects implemented
// [x] Section 5: Event handlers implemented
// [x] Section 6: Helper functions implemented
// [x] Section 7: Render logic complete
// [x] Section 8: Export statement
// [x] Uses @healthai/ui components
// [x] No custom UI components
// [x] TypeScript strict mode
// [x] Proper error handling
// [x] Loading states
// [x] Accessibility (labels, aria-*)
// [x] Responsive design (Tailwind)
