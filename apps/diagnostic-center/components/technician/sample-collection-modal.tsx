"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@healthai/ui";
import { Button, Input, Label } from "@healthai/ui";
import {
  QrCode,
  CheckCircle2,
  Loader2,
  TestTube,
  Edit2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { TestSelection } from "../front-desk/test-selection";

interface TestItem {
  id: string;
  type: "TEST" | "PACKAGE" | "IMAGING";
  testId?: string;
  name: string;
  code: string;
  price: number;
  tat: string;
  category?: string;
  requiresFasting?: boolean;
  morningOnly?: boolean;
}

interface SampleCollectionModalProps {
  trigger: React.ReactNode;
  orderId: string;
  orderNumber: string;
  patientName: string;
  onSuccess?: () => void;
}

export function SampleCollectionModal({
  trigger,
  orderId,
  orderNumber,
  patientName,
  onSuccess,
}: SampleCollectionModalProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1); // 1: Details, 2: Success
  const [sampleType, setSampleType] = useState("blood");
  const [containerType, setContainerType] = useState("EDTA");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [barcode, setBarcode] = useState("");
  const [editingTests, setEditingTests] = useState(false);
  const [tests, setTests] = useState<TestItem[]>([]);
  const [originalTests, setOriginalTests] = useState<TestItem[]>([]);
  const [testsModified, setTestsModified] = useState(false);

  // Fetch order details when modal opens
  useEffect(() => {
    if (open && orderId) {
      fetchOrderDetails();
    }
  }, [open, orderId]);

  const fetchOrderDetails = async () => {
    try {
      const res = await fetch(`/api/lab-orders?status=pending,collecting`);
      if (res.ok) {
        const orders = await res.json();
        const order = orders.find((o: any) => o.id === orderId);
        if (order) {
          const orderTests =
            order.items?.map((item: any) => ({
              testId: item.test?.id || item.id,
              name: item.test?.name || item.package?.name || item.name,
              price: item.price || 0,
            })) || [];
          setTests(orderTests);
          setOriginalTests(orderTests);
        }
      }
    } catch (error) {
      console.error("Error fetching order details:", error);
    }
  };

  const handleCollect = async () => {
    setLoading(true);
    try {
      // If tests were modified, update the order first
      if (
        testsModified &&
        JSON.stringify(tests) !== JSON.stringify(originalTests)
      ) {
        const updateRes = await fetch(
          `/api/lab-orders/${orderId}/update-tests`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tests }),
          },
        );

        if (!updateRes.ok) {
          const errorText = await updateRes.text();
          console.error("Failed to update tests:", errorText);
          throw new Error("Failed to update tests: " + errorText);
        }

        toast.success("Tests updated");
      }

      const res = await fetch(`/api/lab-orders/${orderId}/collect-sample`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sampleType,
          containerType,
          notes,
        }),
      });

      if (!res.ok) {
        const error = await res.text();
        throw new Error(error);
      }

      const data = await res.json();
      setBarcode(data.sample.barcodeNumber);
      setStep(2);
      toast.success("Sample collected successfully");
      onSuccess?.();
    } catch (error: any) {
      console.error("Error collecting sample:", error);
      toast.error("Failed to collect sample: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setTimeout(() => {
      setStep(1);
      setSampleType("blood");
      setContainerType("EDTA");
      setNotes("");
      setBarcode("");
      setEditingTests(false);
      setTests([]);
      setOriginalTests([]);
      setTestsModified(false);
    }, 300);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Sample Collection</DialogTitle>
        </DialogHeader>

        <div className="py-4">
          {step === 1 && (
            <div className="space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium">Order: {orderNumber}</p>
                <p className="text-sm text-muted-foreground">
                  Patient: {patientName}
                </p>
              </div>

              {/* Tests Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    Tests
                    {testsModified && (
                      <span className="text-xs text-orange-600 font-normal">
                        (Modified - will be saved)
                      </span>
                    )}
                  </Label>
                  {!editingTests && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingTests(true)}
                      className="gap-2"
                    >
                      <Edit2 className="h-3 w-3" />
                      Modify Tests
                    </Button>
                  )}
                </div>

                {editingTests ? (
                  <div className="space-y-2">
                    <TestSelection
                      selectedItems={tests}
                      onSelectionChange={setTests}
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setTests(originalTests);
                          setEditingTests(false);
                          setTestsModified(false);
                        }}
                        className="gap-2"
                      >
                        <X className="h-3 w-3" />
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setEditingTests(false);
                          setTestsModified(true);
                        }}
                        className="gap-2"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Done
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-muted/50 rounded-lg">
                    {tests.length > 0 ? (
                      <ul className="space-y-1">
                        {tests.map((test, idx) => (
                          <li
                            key={idx}
                            className="text-sm flex justify-between"
                          >
                            <span>{test.name}</span>
                            <span className="text-muted-foreground">
                              ₹{test.price}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No tests selected
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>Sample Type</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={sampleType}
                  onChange={(e) => setSampleType(e.target.value)}
                >
                  <option value="blood">Blood</option>
                  <option value="urine">Urine</option>
                  <option value="serum">Serum</option>
                  <option value="plasma">Plasma</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label>Container Type</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={containerType === "EDTA" ? "default" : "outline"}
                    className="justify-start gap-2 h-auto py-3"
                    onClick={() => setContainerType("EDTA")}
                  >
                    <div className="w-3 h-8 bg-purple-500 rounded-sm" /> EDTA
                  </Button>
                  <Button
                    type="button"
                    variant={containerType === "Serum" ? "default" : "outline"}
                    className="justify-start gap-2 h-auto py-3"
                    onClick={() => setContainerType("Serum")}
                  >
                    <div className="w-3 h-8 bg-yellow-500 rounded-sm" /> Serum
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any special observations..."
                />
              </div>

              <Button
                className="w-full"
                onClick={handleCollect}
                disabled={loading}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirm Collection
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="text-center space-y-4 py-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <TestTube className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="font-semibold text-lg">Sample Collected</h3>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium">Barcode</p>
                <p className="text-lg font-mono font-bold">{barcode}</p>
              </div>
              <p className="text-muted-foreground text-sm">
                Sample ready for processing
              </p>
              <Button onClick={handleClose} className="w-full">
                Done
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
