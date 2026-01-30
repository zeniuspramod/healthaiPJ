/**
 * PatientVerificationModal Component
 *
 * MANDATORY: Follows component-template.tsx structure exactly
 *
 * Purpose: Full-screen modal for patient identity verification before sample collection
 *
 * Features:
 * - Full-screen modal (cannot dismiss without action)
 * - Large text for patient information (24px for name)
 * - Warning icon and clear instructions
 * - Patient identity verification checkbox
 * - Patient unable to verify checkbox (unconscious/infant)
 * - Cancel and Proceed buttons
 * - Logs verification timestamp and technician ID
 * - Touch-friendly buttons (60×60px minimum)
 * - Accessible with keyboard navigation
 *
 * Usage:
 * ```tsx
 * <PatientVerificationModal
 *   open={isOpen}
 *   patientName="John Doe"
 *   patientDOB="1990-01-15"
 *   patientMRN="MRN-12345"
 *   technicianId="tech-001"
 *   onCancel={() => setIsOpen(false)}
 *   onProceed={(verification) => handleProceed(verification)}
 * />
 * ```
 */

"use client";

import { useState } from "react";
// MANDATORY: Import UI components from shared package
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Button,
  Checkbox,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Label,
} from "@healthai/ui";
// MANDATORY: Import icons from shared package
import { AlertTriangle, CheckCircle, XCircle } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 * Define ALL props with proper types
 */
interface PatientVerificationModalProps {
  // Required props
  /** Whether the modal is open */
  open: boolean;
  /** Patient's full name */
  patientName: string;
  /** Patient's date of birth (YYYY-MM-DD format) */
  patientDOB: string;
  /** Patient's Medical Record Number */
  patientMRN: string;
  /** ID of the technician performing verification */
  technicianId: string;

  // Callback props
  /** Called when user cancels verification */
  onCancel?: () => void;
  /** Called when user proceeds after verification */
  onProceed?: (verification: VerificationResult) => void;
}

/**
 * Verification result data
 */
interface VerificationResult {
  /** Whether patient identity was verified */
  verified: boolean;
  /** Whether patient was unable to verify (unconscious/infant) */
  unableToVerify: boolean;
  /** Timestamp of verification */
  timestamp: Date;
  /** ID of technician who performed verification */
  technicianId: string;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * PatientVerificationModal Component
 *
 * Purpose: Full-screen modal for patient identity verification before sample collection
 *
 * Features:
 * - Full-screen modal (cannot dismiss without action)
 * - Large text for patient information
 * - Warning icon and clear instructions
 * - Patient identity verification checkbox
 * - Patient unable to verify checkbox
 * - Cancel and Proceed buttons
 * - Logs verification timestamp and technician ID
 *
 * Usage:
 * ```tsx
 * <PatientVerificationModal
 *   open={isOpen}
 *   patientName="John Doe"
 *   patientDOB="1990-01-15"
 *   patientMRN="MRN-12345"
 *   technicianId="tech-001"
 *   onCancel={() => setIsOpen(false)}
 *   onProceed={(verification) => handleProceed(verification)}
 * />
 * ```
 */
export function PatientVerificationModal({
  open,
  patientName,
  patientDOB,
  patientMRN,
  technicianId,
  onCancel,
  onProceed,
}: PatientVerificationModalProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // UI state
  const [error, setError] = useState<string | null>(null);

  // Verification state
  const [verified, setVerified] = useState(false);
  const [unableToVerify, setUnableToVerify] = useState(false);

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (If Needed)
  // ==========================================================================

  // No side effects needed for this component

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle patient identity verified checkbox change
   *
   * @param checked - Whether checkbox is checked
   */
  const handleVerified = (checked: boolean) => {
    setVerified(checked);
    setError(null);

    // If verified is checked, uncheck unable to verify
    if (checked && unableToVerify) {
      setUnableToVerify(false);
    }
  };

  /**
   * Handle patient unable to verify checkbox change
   *
   * @param checked - Whether checkbox is checked
   */
  const handleUnableToVerify = (checked: boolean) => {
    setUnableToVerify(checked);
    setError(null);

    // If unable to verify is checked, uncheck verified
    if (checked && verified) {
      setVerified(false);
    }
  };

  /**
   * Handle cancel button click
   */
  const handleCancel = () => {
    // Reset state
    setVerified(false);
    setUnableToVerify(false);
    setError(null);

    // Call parent callback
    onCancel?.();
  };

  /**
   * Handle proceed button click
   */
  const handleProceed = () => {
    try {
      // Validation: Must have either verified or unable to verify checked
      if (!verified && !unableToVerify) {
        setError(
          "Please verify patient identity or indicate patient is unable to verify",
        );
        return;
      }

      // Create verification result
      const verificationResult: VerificationResult = {
        verified,
        unableToVerify,
        timestamp: new Date(),
        technicianId,
      };

      // Call parent callback
      onProceed?.(verificationResult);

      // Reset state
      setVerified(false);
      setUnableToVerify(false);
      setError(null);
    } catch (err) {
      // Error handling
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      setError(errorMessage);
      console.error("[PatientVerificationModal] error:", err);
    }
  };

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Format date of birth for display
   *
   * @param dob - Date of birth in YYYY-MM-DD format
   * @returns Formatted date string (DD/MM/YYYY)
   */
  const formatDOB = (dob: string): string => {
    try {
      const date = new Date(dob);
      const day = date.getDate().toString().padStart(2, "0");
      const month = (date.getMonth() + 1).toString().padStart(2, "0");
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return dob;
    }
  };

  /**
   * Check if proceed button should be enabled
   *
   * @returns True if button should be enabled
   */
  const isProceedEnabled = (): boolean => {
    return verified || unableToVerify;
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <Dialog
      open={open}
      onOpenChange={() => {
        /* Prevent closing by clicking outside */
      }}
    >
      <DialogContent
        className="max-w-full sm:max-w-2xl lg:max-w-3xl w-full mx-auto max-h-[90vh] overflow-y-auto"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        {/* Header Section with Warning */}
        <DialogHeader>
          <div className="flex items-center justify-center mb-4">
            <AlertTriangle className="h-12 sm:h-16 w-12 sm:w-16 text-amber-500" />
          </div>
          <DialogTitle className="text-center text-xl sm:text-2xl font-bold">
            Patient Identity Verification Required
          </DialogTitle>
          <DialogDescription className="text-center text-sm sm:text-base mt-2">
            Before collecting samples, you must verify the patient's identity
          </DialogDescription>
        </DialogHeader>

        {/* Instructions Card */}
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-blue-900">
              Verification Instructions
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-blue-800">
            <ol className="list-decimal list-inside space-y-1">
              <li>Ask the patient to state their full name</li>
              <li>Ask the patient to state their date of birth</li>
              <li>Verify the information matches the details below</li>
              <li>Check the verification checkbox to proceed</li>
            </ol>
          </CardContent>
        </Card>

        {/* Patient Information Card */}
        <Card className="border-2 border-gray-300">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Patient Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Patient Name - Large Text */}
            <div>
              <Label className="text-sm font-medium text-gray-600">
                Patient Name
              </Label>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {patientName}
              </p>
            </div>

            {/* Date of Birth */}
            <div>
              <Label className="text-sm font-medium text-gray-600">
                Date of Birth
              </Label>
              <p className="text-xl font-semibold text-gray-900 mt-1">
                {formatDOB(patientDOB)}
              </p>
            </div>

            {/* Medical Record Number */}
            <div>
              <Label className="text-sm font-medium text-gray-600">
                Medical Record Number (MRN)
              </Label>
              <p className="text-xl font-semibold text-gray-900 mt-1">
                {patientMRN}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Error Display */}
        {error && (
          <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
            <XCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Verification Checkboxes */}
        <div className="space-y-4 py-2">
          {/* Patient Identity Verified */}
          <div className="flex items-start space-x-3 p-4 border-2 border-gray-200 rounded-lg hover:border-green-300 transition-colors">
            <Checkbox
              id="verified"
              checked={verified}
              onCheckedChange={handleVerified}
              className="mt-1 h-6 w-6 cursor-pointer"
              aria-label="Patient identity verified"
            />
            <div className="flex-1">
              <Label
                htmlFor="verified"
                className="text-base font-semibold text-gray-900 cursor-pointer flex items-center gap-2"
              >
                <CheckCircle className="h-5 w-5 text-green-600" />
                Patient identity verified
              </Label>
              <p className="text-sm text-gray-600 mt-1">
                Patient has confirmed their name and date of birth
              </p>
            </div>
          </div>

          {/* Patient Unable to Verify */}
          <div className="flex items-start space-x-3 p-4 border-2 border-gray-200 rounded-lg hover:border-amber-300 transition-colors">
            <Checkbox
              id="unable-to-verify"
              checked={unableToVerify}
              onCheckedChange={handleUnableToVerify}
              className="mt-1 h-6 w-6 cursor-pointer"
              aria-label="Patient unable to verify"
            />
            <div className="flex-1">
              <Label
                htmlFor="unable-to-verify"
                className="text-base font-semibold text-gray-900 cursor-pointer flex items-center gap-2"
              >
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                Patient unable to verify
              </Label>
              <p className="text-sm text-gray-600 mt-1">
                Patient is unconscious, infant, or otherwise unable to confirm
                identity
              </p>
            </div>
          </div>
        </div>

        {/* Footer/Actions - Touch-friendly buttons (60×60px minimum) */}
        <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={handleCancel}
            className="min-h-[60px] min-w-full sm:min-w-[140px] text-base order-2 sm:order-1"
            aria-label="Cancel collection"
          >
            Cancel Collection
          </Button>

          <Button
            onClick={handleProceed}
            disabled={!isProceedEnabled()}
            className="min-h-[60px] min-w-full sm:min-w-[140px] text-base bg-green-600 hover:bg-green-700 disabled:bg-gray-300 order-1 sm:order-2"
            aria-label="Verified - Proceed to sample collection"
          >
            <CheckCircle className="mr-2 h-5 w-5" />
            Verified - Proceed
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default PatientVerificationModal;

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [✓] Section 1: Type definitions complete
// [✓] Section 2: Component definition complete
// [✓] Section 3: State management implemented
// [✓] Section 4: Side effects (not needed)
// [✓] Section 5: Event handlers implemented
// [✓] Section 6: Helper functions implemented
// [✓] Section 7: Render logic complete
// [✓] Section 8: Export statement
// [✓] Uses @healthai/ui components
// [✓] No custom UI components
// [✓] TypeScript strict mode
// [✓] Proper error handling
// [✓] Loading states (not needed)
// [✓] Accessibility (labels, aria-*)
// [✓] Responsive design (Tailwind)
// [✓] Touch-friendly buttons (60×60px minimum)
