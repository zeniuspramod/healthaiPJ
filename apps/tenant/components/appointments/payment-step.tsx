"use client"

import { useState, useEffect } from "react"
import { CreditCard, Wallet, Building, DollarSign } from "lucide-react"
import { Button } from "@healthai/ui"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { RadioGroup, RadioGroupItem } from "@healthai/ui"
import { Separator } from "@healthai/ui"

interface FeeBreakdown {
  consultationFee: number
  registrationFee: number
  additionalCharges: number
  discount: number
  subtotal: number
  total: number
}

interface PaymentStepProps {
  fees: FeeBreakdown
  onPaymentDataChange: (data: PaymentData) => void
  onBack: () => void
  onSubmit: () => void
  isSubmitting: boolean
}

export interface PaymentData {
  method: string
  paidAmount: number
  transactionId?: string
  notes?: string
}

export function PaymentStep({
  fees,
  onPaymentDataChange,
  onBack,
  onSubmit,
  isSubmitting,
}: PaymentStepProps) {
  const [paymentMethod, setPaymentMethod] = useState<string>("cash")
  const [paidAmount, setPaidAmount] = useState<number>(fees.total)
  const [transactionId, setTransactionId] = useState<string>("")
  const [notes, setNotes] = useState<string>("")

  useEffect(() => {
    onPaymentDataChange({
      method: paymentMethod,
      paidAmount,
      transactionId: transactionId || undefined,
      notes: notes || undefined,
    })
  }, [paymentMethod, paidAmount, transactionId, notes, onPaymentDataChange])

  const balanceAmount = fees.total - paidAmount

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Payment Details</h3>
        <p className="text-sm text-muted-foreground">
          Complete the payment to confirm your appointment
        </p>
      </div>

      {/* Fee Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Fee Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Consultation Fee</span>
            <span>₹{fees.consultationFee.toFixed(2)}</span>
          </div>
          {fees.registrationFee > 0 && (
            <div className="flex justify-between text-sm">
              <span>Registration Fee</span>
              <span>₹{fees.registrationFee.toFixed(2)}</span>
            </div>
          )}
          {fees.additionalCharges > 0 && (
            <div className="flex justify-between text-sm">
              <span>Additional Charges</span>
              <span>₹{fees.additionalCharges.toFixed(2)}</span>
            </div>
          )}
          {fees.discount > 0 && (
            <div className="flex justify-between text-sm text-green-600">
              <span>Discount</span>
              <span>-₹{fees.discount.toFixed(2)}</span>
            </div>
          )}
          <Separator />
          <div className="flex justify-between font-semibold">
            <span>Total Amount</span>
            <span>₹{fees.total.toFixed(2)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Payment Method */}
      <div className="space-y-3">
        <Label>Payment Method</Label>
        <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
          <div className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:bg-gray-50">
            <RadioGroupItem value="cash" id="cash" />
            <Label htmlFor="cash" className="flex items-center gap-2 cursor-pointer flex-1">
              <DollarSign className="h-4 w-4" />
              Cash
            </Label>
          </div>
          <div className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:bg-gray-50">
            <RadioGroupItem value="card" id="card" />
            <Label htmlFor="card" className="flex items-center gap-2 cursor-pointer flex-1">
              <CreditCard className="h-4 w-4" />
              Card (Credit/Debit)
            </Label>
          </div>
          <div className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:bg-gray-50">
            <RadioGroupItem value="upi" id="upi" />
            <Label htmlFor="upi" className="flex items-center gap-2 cursor-pointer flex-1">
              <Wallet className="h-4 w-4" />
              UPI
            </Label>
          </div>
          <div className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:bg-gray-50">
            <RadioGroupItem value="insurance" id="insurance" />
            <Label htmlFor="insurance" className="flex items-center gap-2 cursor-pointer flex-1">
              <Building className="h-4 w-4" />
              Insurance
            </Label>
          </div>
        </RadioGroup>
      </div>

      {/* Payment Amount */}
      <div className="space-y-2">
        <Label htmlFor="paidAmount">Amount Paying</Label>
        <Input
          id="paidAmount"
          type="number"
          min="0"
          max={fees.total}
          step="0.01"
          value={paidAmount}
          onChange={(e) => setPaidAmount(parseFloat(e.target.value) || 0)}
        />
        {balanceAmount > 0 && (
          <p className="text-sm text-amber-600">
            Balance Due: ₹{balanceAmount.toFixed(2)}
          </p>
        )}
      </div>

      {/* Transaction ID (for card/UPI) */}
      {(paymentMethod === "card" || paymentMethod === "upi") && (
        <div className="space-y-2">
          <Label htmlFor="transactionId">Transaction ID (Optional)</Label>
          <Input
            id="transactionId"
            placeholder="Enter transaction ID"
            value={transactionId}
            onChange={(e) => setTransactionId(e.target.value)}
          />
        </div>
      )}

      {/* Notes */}
      <div className="space-y-2">
        <Label htmlFor="notes">Notes (Optional)</Label>
        <Input
          id="notes"
          placeholder="Any additional notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      {/* Summary */}
      <Card className="bg-green-50 border-green-200">
        <CardContent className="pt-6">
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="font-semibold">Total Amount:</span>
              <span className="font-semibold">₹{fees.total.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Paying Now:</span>
              <span className="text-green-600 font-semibold">₹{paidAmount.toFixed(2)}</span>
            </div>
            {balanceAmount > 0 && (
              <div className="flex justify-between">
                <span>Balance Due:</span>
                <span className="text-amber-600 font-semibold">₹{balanceAmount.toFixed(2)}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack} disabled={isSubmitting}>
          Back
        </Button>
        <Button
          onClick={onSubmit}
          disabled={isSubmitting || paidAmount < 0}
          className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
        >
          {isSubmitting ? "Booking..." : "Confirm & Book Appointment"}
        </Button>
      </div>
    </div>
  )
}
