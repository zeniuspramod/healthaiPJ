"use client";

import { useState, useRef } from "react";
import useSWR from "swr";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@healthai/ui";
import {
  Button,
  Input,
  Label,
  Badge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import {
  Save,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { toast } from "sonner";

interface TestParameter {
  id: string;
  code: string;
  name: string;
  dataType: string;
  unit: string | null;
  minValue: number | null;
  maxValue: number | null;
  allowedValues: string[] | null;
  groupName: string | null;
  isMandatory: boolean;
  isCritical: boolean;
  referenceRanges: ReferenceRange[];
}

interface ReferenceRange {
  id: string;
  ageMin: number | null;
  ageMax: number | null;
  gender: string | null;
  minValue: number | null;
  maxValue: number | null;
  textValue: string | null;
}

interface ResultValue {
  parameterId: string;
  value: string;
  flag: "normal" | "high" | "low" | "critical_high" | "critical_low" | null;
}

interface EnhancedResultEntryModalProps {
  trigger: React.ReactNode;
  orderId: string;
  orderNumber: string;
  patientName: string;
  patientAge: number;
  patientGender: "male" | "female" | "other";
  testIds: string[];
  onSuccess?: () => void;
}

export function EnhancedResultEntryModal({
  trigger,
  orderId,
  orderNumber,
  patientName,
  patientAge,
  patientGender,
  testIds,
  onSuccess,
}: EnhancedResultEntryModalProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1); // 1: Entry, 2: Review, 3: Success
  const [results, setResults] = useState<Record<string, ResultValue>>({});
  const [loading, setLoading] = useState(false);

  // Pagination state
  const [currentTestIndex, setCurrentTestIndex] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Track if we've initialized results for this order
  const hasInitializedRef = useRef(false);
  const currentOrderIdRef = useRef<string | null>(null);

  // ==========================================================================
  // DATA FETCHING (SWR)
  // ==========================================================================

  /**
   * Fetcher function for lab order details
   */
  const fetcher = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error("Failed to fetch order details");
    }
    return res.json();
  };

  /**
   * SWR hook for lab order details
   * Only fetches when dialog is open
   */
  const {
    data: order,
    error: fetchError,
    isLoading: fetchingParams,
  } = useSWR(
    open && testIds.length > 0 ? `/api/lab-orders/${orderId}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    },
  );

  // ==========================================================================
  // DERIVED STATE - Process order data into parameters
  // ==========================================================================

  const parameters: TestParameter[] = (() => {
    if (!order) return [];

    const allParameters: TestParameter[] = [];

    // Extract parameters from order items (tests and packages)
    for (const item of order.items || []) {
      if (item.test) {
        // Handle test items
        const testParams = item.test.parameters || [];

        // If test has no parameters defined, create a synthetic parameter
        // This handles "simple tests" where the test itself is the parameter
        if (testParams.length === 0) {
          allParameters.push({
            id: item.testId || item.test.id,
            code: item.test.code || item.test.id,
            name: item.test.name,
            dataType: "text",
            unit: item.test.unit || null,
            minValue: null,
            maxValue: null,
            allowedValues: null,
            groupName: item.test.name,
            isMandatory: true,
            isCritical: false,
            referenceRanges: [],
          });
        } else {
          // Test has parameters defined, use them
          testParams.forEach((param: any) => {
            allParameters.push({
              id: param.id,
              code: param.code || param.id,
              name: param.name,
              dataType: "numeric", // Default to numeric
              unit: param.unit,
              minValue: param.minValue,
              maxValue: param.maxValue,
              allowedValues: null,
              groupName: item.test.name,
              isMandatory: true,
              isCritical: false,
              referenceRanges: [
                {
                  id: `${param.id}-ref`,
                  ageMin: null,
                  ageMax: null,
                  gender: null,
                  minValue: param.minValue,
                  maxValue: param.maxValue,
                  textValue: null,
                },
              ],
            });
          });
        }
      } else if (item.package) {
        // Handle package items - flatten all tests in the package
        const packageTests = item.package.tests || [];
        packageTests.forEach((pt: any) => {
          const testParams = pt.test?.parameters || [];

          // If test has no parameters defined, create a synthetic parameter
          if (testParams.length === 0 && pt.test) {
            allParameters.push({
              id: pt.testId || pt.test.id,
              code: pt.test.code || pt.test.id,
              name: pt.test.name,
              dataType: "text",
              unit: pt.test.unit || null,
              minValue: null,
              maxValue: null,
              allowedValues: null,
              groupName: pt.test.name,
              isMandatory: true,
              isCritical: false,
              referenceRanges: [],
            });
          } else {
            // Test has parameters defined, use them
            testParams.forEach((param: any) => {
              allParameters.push({
                id: param.id,
                code: param.code || param.id,
                name: param.name,
                dataType: "numeric",
                unit: param.unit,
                minValue: param.minValue,
                maxValue: param.maxValue,
                allowedValues: null,
                groupName: pt.test.name,
                isMandatory: true,
                isCritical: false,
                referenceRanges: [
                  {
                    id: `${param.id}-ref`,
                    ageMin: null,
                    ageMax: null,
                    gender: null,
                    minValue: param.minValue,
                    maxValue: param.maxValue,
                    textValue: null,
                  },
                ],
              });
            });
          }
        });
      }
    }

    return allParameters;
  })();

  // Initialize results when parameters are loaded
  if (order && parameters.length > 0) {
    // Reset if this is a different order
    if (currentOrderIdRef.current !== orderId) {
      hasInitializedRef.current = false;
      currentOrderIdRef.current = orderId;
    }

    // Only initialize once per order
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      const initialResults: Record<string, ResultValue> = {};
      parameters.forEach((param) => {
        initialResults[param.id] = {
          parameterId: param.id,
          value: "",
          flag: null,
        };
      });
      setResults(initialResults);
    }
  }

  // Show error toast if fetch fails
  if (fetchError) {
    toast.error("Failed to load test parameters");
  }

  // ==========================================================================
  // EVENT HANDLERS
  // ==========================================================================

  const getApplicableRange = (param: TestParameter): ReferenceRange | null => {
    if (!param.referenceRanges || param.referenceRanges.length === 0)
      return null;

    // Find the most specific matching range
    const matches = param.referenceRanges.filter((range) => {
      const ageMatch =
        (range.ageMin === null || patientAge >= range.ageMin) &&
        (range.ageMax === null || patientAge <= range.ageMax);
      const genderMatch =
        range.gender === null || range.gender === patientGender;
      return ageMatch && genderMatch;
    });

    // Prefer gender-specific ranges
    const genderSpecific = matches.find((r) => r.gender !== null);
    return genderSpecific || matches[0] || null;
  };

  const calculateFlag = (
    param: TestParameter,
    value: string,
  ): ResultValue["flag"] => {
    if (!value || value.trim() === "") return null;

    // For text/select data types, no flagging
    if (param.dataType === "text" || param.dataType === "select")
      return "normal";

    const numValue = parseFloat(value);
    if (isNaN(numValue)) return null;

    const range = getApplicableRange(param);
    if (!range) return "normal";

    // Check critical thresholds first
    if (param.isCritical) {
      if (param.minValue !== null && numValue < param.minValue)
        return "critical_low";
      if (param.maxValue !== null && numValue > param.maxValue)
        return "critical_high";
    }

    // Check reference range
    if (range.minValue !== null && numValue < range.minValue) return "low";
    if (range.maxValue !== null && numValue > range.maxValue) return "high";

    return "normal";
  };

  const handleValueChange = (parameterId: string, value: string) => {
    const param = parameters.find((p) => p.id === parameterId);
    if (!param) return;

    const flag = calculateFlag(param, value);
    setResults((prev) => ({
      ...prev,
      [parameterId]: {
        parameterId,
        value,
        flag,
      },
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const resultsArray = parameters.map((param) => ({
        parameterId: param.id,
        testName: param.groupName || param.name, // Use groupName (test name) not param name
        parameter: param.name, // This is the actual parameter name
        value: results[param.id]?.value || "",
        unit: param.unit || "",
        flag: results[param.id]?.flag || "normal",
        isCritical: results[param.id]?.flag?.includes("critical") || false,
      }));

      const res = await fetch("/api/results/entry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          labOrderId: orderId,
          results: resultsArray,
        }),
      });

      if (!res.ok) {
        const error = await res.text();
        throw new Error(error);
      }

      setStep(3);
      toast.success("Results submitted for verification");
      onSuccess?.();
    } catch (error: any) {
      console.error("Error submitting results:", error);
      toast.error("Failed to submit results: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setTimeout(() => {
      setStep(1);
      setResults({});
      setCurrentTestIndex(0);
      setValidationError(null);
      hasInitializedRef.current = false;
    }, 300);
  };

  const renderParameterInput = (param: TestParameter) => {
    const result = results[param.id];
    const value = result?.value || "";
    const flag = result?.flag;
    const range = getApplicableRange(param);

    const isCritical = flag?.includes("critical");

    return (
      <div key={param.id} className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="flex items-center gap-2">
            {param.name}
            {param.isMandatory && <span className="text-red-500">*</span>}
            {param.isCritical && (
              <Badge variant="outline" className="text-[10px]">
                Critical
              </Badge>
            )}
          </Label>
          {flag && flag !== "normal" && (
            <Badge
              variant={isCritical ? "destructive" : "secondary"}
              className="text-[10px]"
            >
              {flag === "high" && (
                <>
                  <TrendingUp className="h-3 w-3 mr-1" />
                  High
                </>
              )}
              {flag === "low" && (
                <>
                  <TrendingDown className="h-3 w-3 mr-1" />
                  Low
                </>
              )}
              {flag === "critical_high" && (
                <>
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Critical High
                </>
              )}
              {flag === "critical_low" && (
                <>
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Critical Low
                </>
              )}
            </Badge>
          )}
        </div>

        {range && (
          <p className="text-xs text-muted-foreground">
            Reference:{" "}
            {range.textValue ||
              `${range.minValue || "—"} - ${range.maxValue || "—"}`}{" "}
            {param.unit || ""}
          </p>
        )}

        <div className="relative">
          {param.dataType === "select" && param.allowedValues ? (
            <Select
              value={value}
              onValueChange={(val) => handleValueChange(param.id, val)}
            >
              <SelectTrigger
                className={isCritical ? "border-red-300 bg-red-50" : ""}
              >
                <SelectValue placeholder="Select value" />
              </SelectTrigger>
              <SelectContent>
                {param.allowedValues.map((val) => (
                  <SelectItem key={val} value={val}>
                    {val}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              type={param.dataType === "number" ? "number" : "text"}
              step={param.dataType === "number" ? "any" : undefined}
              value={value}
              onChange={(e) => handleValueChange(param.id, e.target.value)}
              className={isCritical ? "border-red-300 bg-red-50 pr-10" : ""}
              placeholder={`Enter value${param.unit ? ` in ${param.unit}` : ""}`}
            />
          )}
          {isCritical && (
            <AlertTriangle className="h-4 w-4 text-red-500 absolute right-3 top-3" />
          )}
        </div>
      </div>
    );
  };

  // Group parameters by groupName (test name)
  const groupedParams = parameters.reduce(
    (acc, param) => {
      const group = param.groupName || "General";
      if (!acc[group]) acc[group] = [];
      acc[group].push(param);
      return acc;
    },
    {} as Record<string, TestParameter[]>,
  );

  const testNames = Object.keys(groupedParams);
  const currentTestName = testNames[currentTestIndex];
  const currentParameters = groupedParams[currentTestName] || [];

  const isFirstPage = currentTestIndex === 0;
  const isLastPage = currentTestIndex === testNames.length - 1;

  const handleNext = () => {
    setValidationError(null);

    // Validate current page results
    const missingMandatory = currentParameters.filter(
      (p) =>
        p.isMandatory &&
        (!results[p.id]?.value || results[p.id].value.trim() === ""),
    );

    if (missingMandatory.length > 0) {
      const missingNames = missingMandatory
        .map((p) => p.name)
        .slice(0, 3)
        .join(", ");
      const message = `Please enter values for: ${missingNames}${missingMandatory.length > 3 ? "..." : ""}`;
      setValidationError(message);
      toast.error(message);
      return;
    }

    if (isLastPage) {
      setStep(2);
    } else {
      setCurrentTestIndex((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    setValidationError(null);
    if (isFirstPage) return;
    setCurrentTestIndex((prev) => prev - 1);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enter Results</DialogTitle>
          <p className="text-sm text-muted-foreground">
            {orderNumber} - {patientName}
          </p>
        </DialogHeader>

        <div className="py-4">
          {fetchingParams ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : step === 1 ? (
            <div className="space-y-6">
              {/* Progress Indicator */}
              {testNames.length > 1 && (
                <div className="flex items-center justify-between text-xs text-muted-foreground bg-muted px-3 py-2 rounded-md">
                  <span>
                    Test {currentTestIndex + 1} of {testNames.length}
                  </span>
                  <span className="font-semibold text-foreground">
                    {currentTestName}
                  </span>
                </div>
              )}

              {/* Current Test Parameters */}
              <div className="space-y-4">
                {currentParameters.map(renderParameterInput)}
              </div>

              {validationError && (
                <div className="p-3 text-sm text-red-600 bg-red-50 rounded-md border border-red-200 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  {validationError}
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={handlePrevious}
                  disabled={isFirstPage}
                >
                  Previous
                </Button>
                <Button className="flex-1" onClick={handleNext}>
                  {isLastPage ? "Review & Submit" : "Next Test"}
                </Button>
              </div>
            </div>
          ) : step === 2 ? (
            <div className="space-y-4">
              <h3 className="font-semibold">Review Results</h3>

              {/* Review grouped by test */}
              <div className="bg-muted p-4 rounded-lg space-y-4 text-sm max-h-[60vh] overflow-y-auto">
                {testNames.map((testName) => (
                  <div key={testName} className="space-y-2">
                    <h4 className="font-semibold text-purple-700 border-b border-purple-200 pb-1">
                      {testName}
                    </h4>
                    <div className="space-y-2 pl-2">
                      {groupedParams[testName].map((param) => {
                        const result = results[param.id];
                        const isCritical = result?.flag?.includes("critical");

                        return (
                          <div
                            key={param.id}
                            className="flex justify-between items-center"
                          >
                            <span className="text-muted-foreground">
                              {param.name}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">
                                {result?.value} {param.unit || ""}
                              </span>
                              {result?.flag && result.flag !== "normal" && (
                                <Badge
                                  variant={
                                    isCritical ? "destructive" : "secondary"
                                  }
                                  className="text-[10px]"
                                >
                                  {result.flag.replace("_", " ").toUpperCase()}
                                </Badge>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setStep(1)}
                >
                  Back
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleSubmit}
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Submit for Verification
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-6 text-center space-y-4">
              <CheckCircle2 className="h-16 w-16 text-green-500" />
              <h3 className="font-semibold text-lg">Results Submitted</h3>
              <p className="text-muted-foreground w-3/4">
                Results have been sent for verification by the Pathologist.
              </p>
              <Button className="w-full" onClick={handleClose}>
                Close
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
