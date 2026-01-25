"use client";

import { useState, useEffect } from "react";
import { Banknote, CreditCard, Smartphone, Calculator } from "lucide-react";
import {
  Button,
  Input,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Label,
} from "@healthai/ui";

interface PaymentCollectionProps {
  amount: number;
  testIds?: string[];
  onPaymentComplete: (paymentDetails: any) => void;
  showGstBreakdown?: boolean;
  subtotal?: number;
  gstAmount?: number;
}

export function PaymentCollection({
  amount,
  testIds = [],
  onPaymentComplete,
  showGstBreakdown = false,
  subtotal,
  gstAmount,
}: PaymentCollectionProps) {
  const [method, setMethod] = useState("CASH");
  const [cashGiven, setCashGiven] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [notes, setNotes] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<any>(null);
  const [discountLoading, setDiscountLoading] = useState(false);
  const [discountError, setDiscountError] = useState("");

  const discountAmount = appliedDiscount?.discountAmount || 0;
  const finalAmount = amount - discountAmount;
  const changeAmount = Math.max(0, (parseFloat(cashGiven) || 0) - finalAmount);
  const isAmountValid =
    method === "CASH"
      ? (parseFloat(cashGiven) || 0) >= finalAmount
      : !!transactionId;

  const applyDiscount = async () => {
    if (!discountCode.trim()) return;

    setDiscountLoading(true);
    setDiscountError("");
    try {
      const res = await fetch("/api/discounts?action=validate", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: discountCode,
          orderAmount: amount,
          testIds,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.valid) {
          setAppliedDiscount(data);
        } else {
          setDiscountError(data.message || "Invalid discount code");
        }
      } else {
        setDiscountError("Failed to validate discount");
      }
    } catch (error) {
      setDiscountError("Error applying discount");
    } finally {
      setDiscountLoading(false);
    }
  };

  const removeDiscount = () => {
    setAppliedDiscount(null);
    setDiscountCode("");
    setDiscountError("");
  };

  useEffect(() => {
    // Automatically notify parent when payment becomes valid
    if (isAmountValid) {
      onPaymentComplete(getPaymentDetails());
    } else {
      onPaymentComplete(null); // Clear payment when invalid
    }
  }, [method, cashGiven, transactionId, finalAmount, isAmountValid]);

  const getPaymentDetails = () => ({
    method,
    amount: finalAmount,
    originalAmount: amount,
    discountAmount,
    discountCode: appliedDiscount?.code,
    cashGiven: method === "CASH" ? parseFloat(cashGiven) : undefined,
    changeReturned: method === "CASH" ? changeAmount : undefined,
    transactionId: method !== "CASH" ? transactionId : undefined,
    notes,
  });

  return (
    <div className="space-y-6">
      <div className="bg-primary/5 p-6 rounded-lg text-center">
        {showGstBreakdown && subtotal && gstAmount ? (
          <>
            <p className="text-sm text-muted-foreground uppercase tracking-wider mb-2">
              Amount Breakdown
            </p>
            <div className="space-y-1 mb-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal:</span>
                <span className="font-medium">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">GST (5%):</span>
                <span className="font-medium">₹{gstAmount.toFixed(2)}</span>
              </div>
            </div>
            <div className="border-t pt-2">
              <p className="text-sm text-muted-foreground uppercase tracking-wider mb-1">
                Total Payable
              </p>
              {discountAmount > 0 ? (
                <>
                  <div className="text-2xl font-semibold text-muted-foreground line-through">
                    ₹{amount}
                  </div>
                  <div className="text-4xl font-bold text-primary">
                    ₹{finalAmount}
                  </div>
                  <div className="text-sm text-green-600 font-medium mt-1">
                    You saved ₹{discountAmount}!
                  </div>
                </>
              ) : (
                <div className="text-4xl font-bold text-primary">
                  ₹{amount.toFixed(2)}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground uppercase tracking-wider mb-1">
              Total Payable
            </p>
            {discountAmount > 0 ? (
              <>
                <div className="text-2xl font-semibold text-muted-foreground line-through">
                  ₹{amount}
                </div>
                <div className="text-4xl font-bold text-primary">
                  ₹{finalAmount}
                </div>
                <div className="text-sm text-green-600 font-medium mt-1">
                  You saved ₹{discountAmount}!
                </div>
              </>
            ) : (
              <div className="text-4xl font-bold text-primary">₹{amount}</div>
            )}
          </>
        )}
      </div>

      {/* Discount Code Section */}
      <div className="space-y-2">
        <Label>Have a discount code?</Label>
        {appliedDiscount ? (
          <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
            <div>
              <p className="font-medium text-green-700">
                {appliedDiscount.name}
              </p>
              <p className="text-sm text-green-600">
                {appliedDiscount.type === "PERCENTAGE"
                  ? `${appliedDiscount.value}% off`
                  : `₹${appliedDiscount.value} off`}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={removeDiscount}>
              Remove
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Input
              placeholder="Enter discount code"
              value={discountCode}
              onChange={(e) => {
                setDiscountCode(e.target.value.toUpperCase());
                setDiscountError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && applyDiscount()}
            />
            <Button
              onClick={applyDiscount}
              disabled={!discountCode.trim() || discountLoading}
              variant="outline"
            >
              {discountLoading ? "Checking..." : "Apply"}
            </Button>
          </div>
        )}
        {discountError && (
          <p className="text-sm text-destructive">{discountError}</p>
        )}
      </div>

      <Tabs defaultValue="CASH" onValueChange={setMethod} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="CASH">
            <Banknote className="mr-2 h-4 w-4" />
            Cash
          </TabsTrigger>
          <TabsTrigger value="UPI">
            <Smartphone className="mr-2 h-4 w-4" />
            UPI / QR
          </TabsTrigger>
          <TabsTrigger value="CARD">
            <CreditCard className="mr-2 h-4 w-4" />
            Card
          </TabsTrigger>
        </TabsList>

        <div className="mt-6 p-1">
          <TabsContent value="CASH" className="space-y-4">
            <div className="space-y-2">
              <Label>Cash Received</Label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-muted-foreground font-bold">
                  ₹
                </span>
                <Input
                  className="pl-8 text-lg"
                  placeholder="0"
                  value={cashGiven}
                  onChange={(e) => setCashGiven(e.target.value)}
                  type="number"
                  autoFocus
                />
              </div>
            </div>

            {changeAmount > 0 && (
              <div className="flex items-center justify-between p-4 bg-green-50 text-green-700 rounded-lg border border-green-200 animate-in slide-in-from-top-2">
                <span className="font-medium flex items-center">
                  <Calculator className="mr-2 h-4 w-4" />
                  Change to Return
                </span>
                <span className="text-xl font-bold">
                  ₹{changeAmount.toFixed(2)}
                </span>
              </div>
            )}

            {(parseFloat(cashGiven) || 0) < finalAmount && cashGiven !== "" && (
              <div className="text-destructive text-sm font-medium">
                Insufficient amount. Need ₹
                {(finalAmount - (parseFloat(cashGiven) || 0)).toFixed(2)} more.
              </div>
            )}
          </TabsContent>

          <TabsContent value="UPI" className="space-y-4">
            <div className="flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-lg bg-muted/10 mb-4">
              <div className="w-48 h-48 bg-white p-2 rounded shadow-sm mb-2 flex items-center justify-center">
                {/* Placeholder for QR Code */}
                <div className="text-center">
                  <Smartphone className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">
                    Scan Tenant QR Code
                  </p>
                </div>
              </div>
              <p className="text-sm font-medium text-center">
                Scan to Pay ₹{finalAmount}
              </p>
            </div>

            <div className="space-y-2">
              <Label>UPI Transaction ID / Ref No.</Label>
              <Input
                placeholder="Enter last 4-6 digits"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
              />
            </div>
          </TabsContent>

          <TabsContent value="CARD" className="space-y-4">
            <div className="space-y-2">
              <Label>Card Transaction ID / Approval Code</Label>
              <Input
                placeholder="Enter approval code"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Last 4 Digits (Optional)</Label>
              <Input placeholder="XXXX" maxLength={4} />
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
