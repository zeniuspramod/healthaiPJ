/**
 * SampleRequirementCard Component
 *
 * MANDATORY: Follows component-template.tsx structure exactly
 *
 * Purpose: Display individual sample requirements with collection controls
 *
 * Features:
 * - Color-coded tube type indicator
 * - Sample type and volume display
 * - Tests list using this sample
 * - Barcode display and scanning
 * - Print label functionality
 * - Collection status tracking
 * - Optional actual volume and collection site
 * - Accessible and touch-friendly design
 */

"use client";

import { useState } from "react";
// MANDATORY: Import UI components from shared package
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Label,
  Badge,
  Checkbox,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
// MANDATORY: Import icons from shared package
import {
  Loader2,
  CheckCircle,
  XCircle,
  Printer,
  Scan,
  Clock,
  TestTube2,
  Circle,
} from "lucide-react";
// Import TubeColorIndicator from Task 3.1
import { TubeColorIndicator } from "./tube-color-indicator";
// Import SampleRejectionModal from Task 3.5
import { SampleRejectionModal } from "./sample-rejection-modal";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 * Define ALL props with proper types
 */
interface SampleRequirementCardProps {
  /**
   * Sample data
   */
  sample: {
    id: string;
    sampleType: string;
    container: string;
    containerColor: string;
    volume: string;
    tests: Array<{
      id: string;
      name: string;
    }>;
    barcode: string | null;
    barcodeGenerated: boolean;
    collected: boolean;
    scannedBarcode: string | null;
  };

  /**
   * Patient information for label printing
   */
  patientName: string;
  patientMRN: string;
  orderNumber: string;

  /**
   * Callback when print label is clicked
   */
  onPrintLabel?: (sampleId: string) => void;

  /**
   * Callback when barcode is entered/scanned
   */
  onBarcodeEnter?: (sampleId: string, barcode: string) => void;

  /**
   * Callback when mark as collected is toggled
   */
  onMarkCollected?: (sampleId: string, collected: boolean) => void;

  /**
   * Callback when actual volume changes
   */
  onActualVolumeChange?: (sampleId: string, volume: string) => void;

  /**
   * Callback when collection site changes
   */
  onCollectionSiteChange?: (sampleId: string, site: string) => void;

  /**
   * Callback when sample is rejected
   */
  onReject?: (sampleId: string, reason: string, otherReason?: string) => void;

  /**
   * Callback when recollection is requested
   */
  onRecollect?: (sampleId: string) => void;
}

/**
 * Collection site options
 */
const COLLECTION_SITES = [
  "Left Arm",
  "Right Arm",
  "Left Hand",
  "Right Hand",
  "Foot",
  "Other",
] as const;

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * SampleRequirementCard Component
 *
 * Purpose: Display individual sample requirements with collection controls
 *
 * Features:
 * - Color-coded tube type indicator
 * - Sample type and volume display
 * - Tests list using this sample
 * - Barcode display and scanning
 * - Print label functionality
 * - Collection status tracking
 * - Optional actual volume and collection site
 * - Accessible and touch-friendly design
 *
 * Usage:
 * ```tsx
 * <SampleRequirementCard
 *   sample={sampleData}
 *   patientName="John Doe"
 *   patientMRN="MRN-12345"
 *   orderNumber="ORD-2025-001234"
 *   onPrintLabel={handlePrintLabel}
 *   onBarcodeEnter={handleBarcodeEnter}
 *   onMarkCollected={handleMarkCollected}
 * />
 * ```
 */
export function SampleRequirementCard({
  sample,
  patientName,
  patientMRN,
  orderNumber,
  onPrintLabel,
  onBarcodeEnter,
  onMarkCollected,
  onActualVolumeChange,
  onCollectionSiteChange,
  onReject,
  onRecollect,
}: SampleRequirementCardProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // UI state
  const [isPrinting, setIsPrinting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [scannedBarcode, setScannedBarcode] = useState(
    sample.scannedBarcode || "",
  );
  const [actualVolume, setActualVolume] = useState("");
  const [collectionSite, setCollectionSite] = useState("");
  const [collectionTime, setCollectionTime] = useState<Date | null>(
    sample.collected ? new Date() : null,
  );

  // Barcode validation state
  const [barcodeValid, setBarcodeValid] = useState<boolean | null>(null);

  // Rejection modal state
  const [showRejectionModal, setShowRejectionModal] = useState(false);

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (If Needed)
  // ==========================================================================

  // No side effects needed for this component

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle print label button click
   */
  const handlePrintLabel = async () => {
    try {
      setIsPrinting(true);
      setError(null);

      // Call parent callback
      onPrintLabel?.(sample.id);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to print label";
      setError(errorMessage);
      console.error("[SampleRequirementCard] Print error:", err);
    } finally {
      setIsPrinting(false);
    }
  };

  /**
   * Handle barcode input change
   */
  const handleBarcodeChange = (value: string) => {
    setScannedBarcode(value);
    setError(null);
    setBarcodeValid(null);
  };

  /**
   * Handle barcode scan/entry (on Enter key or blur)
   */
  const handleBarcodeSubmit = () => {
    if (!scannedBarcode.trim()) {
      return;
    }

    // Validate barcode matches expected barcode
    if (sample.barcode && scannedBarcode.trim() === sample.barcode) {
      setBarcodeValid(true);
      setError(null);
      onBarcodeEnter?.(sample.id, scannedBarcode.trim());
    } else {
      setBarcodeValid(false);
      setError(
        `Barcode mismatch. Expected: ${sample.barcode || "Print to generate"}`,
      );
    }
  };

  /**
   * Handle mark as collected checkbox
   */
  const handleMarkCollectedChange = (checked: boolean) => {
    if (checked) {
      // Validate barcode is scanned before marking as collected
      if (!barcodeValid) {
        setError("Please scan the barcode before marking as collected");
        return;
      }
      setCollectionTime(new Date());
    } else {
      setCollectionTime(null);
    }

    onMarkCollected?.(sample.id, checked);
  };

  /**
   * Handle actual volume change
   */
  const handleActualVolumeChange = (value: string) => {
    setActualVolume(value);
    onActualVolumeChange?.(sample.id, value);
  };

  /**
   * Handle collection site change
   */
  const handleCollectionSiteChange = (value: string) => {
    setCollectionSite(value);
    onCollectionSiteChange?.(sample.id, value);
  };

  /**
   * Handle barcode input key press (Enter key)
   */
  const handleBarcodeKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleBarcodeSubmit();
    }
  };

  /**
   * Handle reject sample
   */
  const handleReject = async (data: {
    sampleId: string;
    reason: string;
    otherReason?: string;
    timestamp: Date;
  }) => {
    onReject?.(sample.id, data.reason, data.otherReason);
    setShowRejectionModal(false);
  };

  /**
   * Handle recollect sample
   */
  const handleRecollect = async (sampleId: string) => {
    onRecollect?.(sampleId);
    setShowRejectionModal(false);
  };

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Format collection time for display
   */
  const formatCollectionTime = (date: Date | null): string => {
    if (!date) return "";

    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  /**
   * Get status badge variant and text
   */
  const getStatusDisplay = () => {
    if (sample.collected || collectionTime) {
      return {
        icon: CheckCircle,
        text: "Collected",
        variant: "default" as const,
        className: "bg-green-100 text-green-800 border-green-300",
      };
    }

    return {
      icon: Circle,
      text: "Pending",
      variant: "outline" as const,
      className: "bg-gray-100 text-gray-600 border-gray-300",
    };
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  const status = getStatusDisplay();
  const StatusIcon = status.icon;

  return (
    <Card className="w-full max-w-full overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex-1 min-w-0">
            {/* Tube Color Indicator */}
            <TubeColorIndicator
              container={sample.container}
              size="md"
              className="mb-2"
            />

            {/* Sample Type and Volume */}
            <CardTitle className="text-base sm:text-lg font-semibold break-words">
              {sample.sampleType} - {sample.volume}
            </CardTitle>
          </div>

          {/* Status Badge */}
          <Badge
            variant={status.variant}
            className={`flex items-center gap-1 ${status.className} shrink-0`}
          >
            <StatusIcon className="h-3 w-3" aria-hidden="true" />
            {status.text}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Error Display */}
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-md">
            <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Tests List */}
        <div className="space-y-2">
          <Label className="text-sm font-medium text-gray-700">
            Tests using this sample:
          </Label>
          <div className="flex flex-wrap gap-2">
            {sample.tests.map((test) => (
              <Badge key={test.id} variant="secondary" className="text-xs">
                <TestTube2 className="mr-1 h-3 w-3" aria-hidden="true" />
                {test.name}
              </Badge>
            ))}
          </div>
        </div>

        {/* Barcode Section */}
        <div className="space-y-3 p-3 bg-gray-50 rounded-md border border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <Label className="text-sm font-medium">Barcode</Label>
              <p className="text-sm font-mono text-gray-900 break-all">
                {sample.barcode || (
                  <span className="text-gray-500 italic">
                    Print to generate
                  </span>
                )}
              </p>
            </div>

            {/* Print Label Button */}
            <Button
              onClick={handlePrintLabel}
              disabled={isPrinting}
              size="default"
              className="min-w-[120px] min-h-[44px] w-full sm:w-auto shrink-0"
              aria-label="Print barcode label"
            >
              {isPrinting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Printing...
                </>
              ) : (
                <>
                  <Printer className="mr-2 h-4 w-4" />
                  Print Label
                </>
              )}
            </Button>
          </div>

          {/* Scan Barcode Input */}
          <div className="space-y-2">
            <Label
              htmlFor={`barcode-${sample.id}`}
              className="text-sm font-medium"
            >
              Scan or enter barcode
            </Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Scan className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id={`barcode-${sample.id}`}
                  type="text"
                  value={scannedBarcode}
                  onChange={(e) => handleBarcodeChange(e.target.value)}
                  onBlur={handleBarcodeSubmit}
                  onKeyPress={handleBarcodeKeyPress}
                  placeholder="Scan barcode here"
                  className="pl-10 min-h-[44px]"
                  disabled={sample.collected}
                  aria-describedby={`barcode-help-${sample.id}`}
                />
                {barcodeValid !== null && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {barcodeValid ? (
                      <CheckCircle
                        className="h-5 w-5 text-green-500"
                        aria-label="Barcode valid"
                      />
                    ) : (
                      <XCircle
                        className="h-5 w-5 text-red-500"
                        aria-label="Barcode invalid"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
            <p
              id={`barcode-help-${sample.id}`}
              className="text-xs text-gray-500"
            >
              Use barcode scanner or type manually
            </p>
          </div>
        </div>

        {/* Mark as Collected */}
        <div className="flex items-center space-x-2 p-3 bg-blue-50 rounded-md border border-blue-200">
          <Checkbox
            id={`collected-${sample.id}`}
            checked={sample.collected || !!collectionTime}
            onCheckedChange={handleMarkCollectedChange}
            disabled={sample.collected}
            className="h-6 w-6"
            aria-label="Mark sample as collected"
          />
          <Label
            htmlFor={`collected-${sample.id}`}
            className="text-sm font-medium cursor-pointer"
          >
            Mark as Collected
          </Label>

          {/* Collection Time Display */}
          {collectionTime && (
            <div className="ml-auto flex items-center gap-1 text-sm text-gray-600">
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>Collected at: {formatCollectionTime(collectionTime)}</span>
            </div>
          )}
        </div>

        {/* Optional Fields (shown when collected) */}
        {(sample.collected || collectionTime) && (
          <div className="space-y-3 pt-3 border-t border-gray-200">
            {/* Reject Sample Button */}
            <div className="flex justify-end">
              <Button
                onClick={() => setShowRejectionModal(true)}
                variant="destructive"
                size="default"
                className="min-h-[44px]"
                aria-label="Reject sample"
              >
                <XCircle className="mr-2 h-4 w-4" />
                Reject Sample
              </Button>
            </div>

            {/* Actual Volume Input */}
            <div className="space-y-2">
              <Label
                htmlFor={`volume-${sample.id}`}
                className="text-sm font-medium"
              >
                Actual Volume (optional)
              </Label>
              <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                <Input
                  id={`volume-${sample.id}`}
                  type="text"
                  value={actualVolume}
                  onChange={(e) => handleActualVolumeChange(e.target.value)}
                  placeholder={`Required: ${sample.volume}`}
                  className="w-full sm:max-w-[200px] min-h-[44px]"
                  aria-describedby={`volume-help-${sample.id}`}
                />
                <span className="text-sm text-gray-500">ml</span>
              </div>
              <p
                id={`volume-help-${sample.id}`}
                className="text-xs text-gray-500"
              >
                Enter if different from required volume
              </p>
            </div>

            {/* Collection Site Dropdown */}
            <div className="space-y-2">
              <Label
                htmlFor={`site-${sample.id}`}
                className="text-sm font-medium"
              >
                Collection Site (optional)
              </Label>
              <Select
                value={collectionSite}
                onValueChange={handleCollectionSiteChange}
              >
                <SelectTrigger
                  id={`site-${sample.id}`}
                  className="w-full sm:max-w-[200px] min-h-[44px]"
                  aria-label="Select collection site"
                >
                  <SelectValue placeholder="Select site" />
                </SelectTrigger>
                <SelectContent>
                  {COLLECTION_SITES.map((site) => (
                    <SelectItem key={site} value={site}>
                      {site}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">
                Document collection site for future reference
              </p>
            </div>
          </div>
        )}
      </CardContent>

      {/* Sample Rejection Modal */}
      <SampleRejectionModal
        open={showRejectionModal}
        onClose={() => setShowRejectionModal(false)}
        sampleId={sample.id}
        barcode={sample.barcode || sample.scannedBarcode || "No barcode"}
        sampleType={sample.sampleType}
        containerType={sample.container}
        onReject={handleReject}
        onRecollect={handleRecollect}
      />
    </Card>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default SampleRequirementCard;

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [✓] Section 1: Type definitions complete
// [✓] Section 2: Component definition complete
// [✓] Section 3: State management implemented
// [✓] Section 4: Side effects (none needed)
// [✓] Section 5: Event handlers implemented
// [✓] Section 6: Helper functions implemented
// [✓] Section 7: Render logic complete
// [✓] Section 8: Export statement
// [✓] Uses @healthai/ui components (Card, Button, Input, Label, Badge, Checkbox, Select)
// [✓] No custom UI components
// [✓] TypeScript strict mode
// [✓] Proper error handling
// [✓] Loading states (isPrinting)
// [✓] Accessibility (labels, ARIA attributes, aria-describedby)
// [✓] Responsive design (Tailwind classes)
// [✓] Touch-friendly (min-h-[44px] for buttons and inputs)
// [✓] JSDoc comments complete
