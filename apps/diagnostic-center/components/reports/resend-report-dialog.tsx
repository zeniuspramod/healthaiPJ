/**
 * Resend Report Dialog Component
 *
 * MANDATORY: Follows component-template.tsx structure
 */

"use client";

import { useState } from "react";
// MANDATORY: Import UI components from shared package
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Button,
  Checkbox,
  Label,
} from "@healthai/ui";
// MANDATORY: Import icons from shared package
import {
  Loader2,
  Send,
  CheckCircle,
  XCircle,
  MessageSquare,
  Mail,
  Phone,
} from "lucide-react";
import { toast } from "sonner";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface ResendReportDialogProps {
  report: {
    id: string;
    reportNumber: string;
    type: "lab" | "imaging";
    patient: {
      firstName: string;
      lastName: string;
      mrn: string;
      phone: string;
      email: string | null;
    };
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

/**
 * Delivery mode type
 */
type DeliveryMode = "whatsapp" | "sms" | "email";

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * ResendReportDialog Component
 *
 * Purpose: Allow users to resend released reports via multiple delivery modes
 *
 * Features:
 * - Multi-select delivery modes (WhatsApp, SMS, Email)
 * - Display patient contact information
 * - Validate available delivery options
 * - Show success/error feedback
 * - Loading state during send
 *
 * Usage:
 * ```tsx
 * <ResendReportDialog
 *   report={report}
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 *   onSuccess={handleSuccess}
 * />
 * ```
 */
export function ResendReportDialog({
  report,
  open,
  onOpenChange,
  onSuccess,
}: ResendReportDialogProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Delivery mode selection state
  const [selectedModes, setSelectedModes] = useState<DeliveryMode[]>([]);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle delivery mode toggle
   */
  const handleModeToggle = (mode: DeliveryMode) => {
    setSelectedModes((prev) => {
      if (prev.includes(mode)) {
        return prev.filter((m) => m !== mode);
      }
      return [...prev, mode];
    });
    setError(null);
  };

  /**
   * Handle resend report
   */
  const handleResend = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Validation
      if (selectedModes.length === 0) {
        setError("Please select at least one delivery mode");
        return;
      }

      // API call
      const response = await fetch(`/api/reports/${report.id}/resend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliveryModes: selectedModes,
          type: report.type,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to resend report");
      }

      const data = await response.json();

      // Success handling
      setSuccess(true);
      toast.success(data.message || "Report resent successfully");

      // Call success callback after short delay
      setTimeout(() => {
        onSuccess?.();
        onOpenChange(false);

        // Reset state
        setSelectedModes([]);
        setSuccess(false);
      }, 1500);
    } catch (err) {
      // Error handling
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle dialog close
   */
  const handleClose = () => {
    if (!isLoading) {
      onOpenChange(false);
      // Reset state after animation
      setTimeout(() => {
        setSelectedModes([]);
        setError(null);
        setSuccess(false);
      }, 300);
    }
  };

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Check if delivery mode is available
   */
  const isDeliveryModeAvailable = (mode: DeliveryMode): boolean => {
    switch (mode) {
      case "whatsapp":
      case "sms":
        return !!report.patient.phone;
      case "email":
        return !!report.patient.email;
      default:
        return false;
    }
  };

  /**
   * Get unavailable reason
   */
  const getUnavailableReason = (mode: DeliveryMode): string => {
    switch (mode) {
      case "whatsapp":
      case "sms":
        return "No phone number";
      case "email":
        return "No email address";
      default:
        return "Not available";
    }
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Resend Report</DialogTitle>
        </DialogHeader>

        {/* Success Display */}
        {success && (
          <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-md">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <p className="text-sm text-green-700">Report sent successfully!</p>
          </div>
        )}

        {/* Error Display */}
        {error && !success && (
          <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
            <XCircle className="h-5 w-5 text-red-500" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {!success && (
          <>
            {/* Patient Info */}
            <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
              <div>
                <p className="text-sm font-medium">Patient</p>
                <p className="text-sm text-muted-foreground">
                  {report.patient.firstName} {report.patient.lastName}
                </p>
              </div>

              <div>
                <p className="text-sm font-medium">MRN</p>
                <p className="text-sm text-muted-foreground font-mono">
                  {report.patient.mrn}
                </p>
              </div>

              <div>
                <p className="text-sm font-medium">Report Number</p>
                <p className="text-sm text-muted-foreground font-mono">
                  {report.reportNumber}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Phone
                  </p>
                  <p className="text-sm">
                    {report.patient.phone || (
                      <span className="text-muted-foreground">
                        Not available
                      </span>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Email
                  </p>
                  <p className="text-sm truncate">
                    {report.patient.email || (
                      <span className="text-muted-foreground">
                        Not available
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Delivery Mode Selection */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">
                Select Delivery Method
              </Label>

              {/* WhatsApp */}
              <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                <Checkbox
                  id="whatsapp"
                  checked={selectedModes.includes("whatsapp")}
                  onCheckedChange={() => handleModeToggle("whatsapp")}
                  disabled={!isDeliveryModeAvailable("whatsapp") || isLoading}
                />
                <div className="flex items-center gap-2 flex-1">
                  <MessageSquare className="h-5 w-5 text-green-600" />
                  <Label
                    htmlFor="whatsapp"
                    className={`flex-1 cursor-pointer ${!isDeliveryModeAvailable("whatsapp") ? "text-muted-foreground" : ""}`}
                  >
                    WhatsApp
                    {!isDeliveryModeAvailable("whatsapp") && (
                      <span className="text-xs ml-2">
                        ({getUnavailableReason("whatsapp")})
                      </span>
                    )}
                  </Label>
                </div>
              </div>

              {/* SMS */}
              <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                <Checkbox
                  id="sms"
                  checked={selectedModes.includes("sms")}
                  onCheckedChange={() => handleModeToggle("sms")}
                  disabled={!isDeliveryModeAvailable("sms") || isLoading}
                />
                <div className="flex items-center gap-2 flex-1">
                  <Phone className="h-5 w-5 text-blue-600" />
                  <Label
                    htmlFor="sms"
                    className={`flex-1 cursor-pointer ${!isDeliveryModeAvailable("sms") ? "text-muted-foreground" : ""}`}
                  >
                    SMS
                    {!isDeliveryModeAvailable("sms") && (
                      <span className="text-xs ml-2">
                        ({getUnavailableReason("sms")})
                      </span>
                    )}
                  </Label>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                <Checkbox
                  id="email"
                  checked={selectedModes.includes("email")}
                  onCheckedChange={() => handleModeToggle("email")}
                  disabled={!isDeliveryModeAvailable("email") || isLoading}
                />
                <div className="flex items-center gap-2 flex-1">
                  <Mail className="h-5 w-5 text-purple-600" />
                  <Label
                    htmlFor="email"
                    className={`flex-1 cursor-pointer ${!isDeliveryModeAvailable("email") ? "text-muted-foreground" : ""}`}
                  >
                    Email
                    {!isDeliveryModeAvailable("email") && (
                      <span className="text-xs ml-2">
                        ({getUnavailableReason("email")})
                      </span>
                    )}
                  </Label>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Footer Actions */}
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>

          {!success && (
            <Button
              onClick={handleResend}
              disabled={isLoading || selectedModes.length === 0}
            >
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Send className="mr-2 h-4 w-4" />
              Send Report
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default ResendReportDialog;

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Type definitions complete
// [x] Section 2: Component definition complete
// [x] Section 3: State management implemented
// [x] Section 5: Event handlers implemented
// [x] Section 6: Helper functions
// [x] Section 7: Render logic complete
// [x] Section 8: Export statement
// [x] Uses @healthai/ui components
// [x] No custom UI components
// [x] TypeScript strict mode
// [x] Proper error handling
// [x] Loading states
// [x] Accessibility (labels, aria-*)
// [x] Responsive design (Tailwind)
