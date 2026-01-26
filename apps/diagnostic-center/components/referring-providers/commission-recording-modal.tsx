"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import { Loader2, CheckCircle, XCircle, DollarSign } from "lucide-react";
import { toast } from "sonner";

interface CommissionEntry {
  id: string;
  month: string;
  orderAmount: number;
  commissionAmount: number;
  tdsAmount: number;
  netPayable: number;
  status: string;
}

interface CommissionRecordingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commission: CommissionEntry;
  providerId: string;
  onSuccess?: () => void;
}

export function CommissionRecordingModal({
  open,
  onOpenChange,
  commission,
  providerId,
  onSuccess,
}: CommissionRecordingModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    paidAt: new Date().toISOString().split("T")[0],
    paymentMode: "bank_transfer",
    transactionRef: "",
    notes: "",
  });

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch(
        `/api/referring-providers/${providerId}/commissions/${commission.id}/record-payment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        },
      );

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to record payment");
      }

      toast.success("Commission payment recorded successfully");
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      console.error("Error recording payment:", error);
      toast.error(error.message || "Failed to record payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Commission Recording Modal</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Commission Summary */}
          <div className="bg-muted/50 p-4 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Month:</span>
              <span className="font-medium">{commission.month}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Gross Commission:</span>
              <span className="font-medium">
                ₹{commission.commissionAmount.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">TDS Deducted:</span>
              <span className="font-medium text-orange-600">
                -₹{commission.tdsAmount.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold pt-2 border-t">
              <span>Net Payable:</span>
              <span className="text-green-600">
                ₹{commission.netPayable.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Payment Details Form */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="paidAt">Payment Date *</Label>
              <Input
                id="paidAt"
                type="date"
                value={formData.paidAt}
                onChange={(e) =>
                  setFormData({ ...formData, paidAt: e.target.value })
                }
                max={new Date().toISOString().split("T")[0]}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="paymentMode">Payment Mode *</Label>
              <Select
                value={formData.paymentMode}
                onValueChange={(value) =>
                  setFormData({ ...formData, paymentMode: value })
                }
              >
                <SelectTrigger id="paymentMode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="neft_rtgs">NEFT/RTGS</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="transactionRef">
                Transaction Reference
                {formData.paymentMode !== "cash" && " *"}
              </Label>
              <Input
                id="transactionRef"
                value={formData.transactionRef}
                onChange={(e) =>
                  setFormData({ ...formData, transactionRef: e.target.value })
                }
                placeholder={
                  formData.paymentMode === "cheque"
                    ? "Cheque Number"
                    : formData.paymentMode === "upi"
                      ? "UPI Transaction ID"
                      : formData.paymentMode === "cash"
                        ? "Receipt Number (optional)"
                        : "Transaction ID"
                }
                required={formData.paymentMode !== "cash"}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Input
                id="notes"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                placeholder="Additional notes"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              isSubmitting ||
              !formData.paidAt ||
              (formData.paymentMode !== "cash" && !formData.transactionRef)
            }
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Recording...
              </>
            ) : (
              <>
                <DollarSign className="mr-2 h-4 w-4" />
                Record Payment
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
