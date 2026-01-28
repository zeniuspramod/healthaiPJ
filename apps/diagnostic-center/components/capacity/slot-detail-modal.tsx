/**
 * SlotDetailModal Component
 *
 * MANDATORY: Follows component-template.tsx structure
 *
 * Purpose: Display and edit home collection slot details
 *
 * Features:
 * - Display all slot fields
 * - Editable fields: maxCollections, isActive
 * - Validation: maxCollections >= bookedCount
 * - Save/Cancel actions
 */

"use client";

import { useState, useEffect } from "react";
// MANDATORY: Import UI components from shared package
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Button,
  Input,
  Label,
  Switch,
} from "@healthai/ui";
// MANDATORY: Import icons from shared package
import { Loader2, CheckCircle, XCircle } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Slot data interface
 */
interface SlotData {
  id: string;
  date: Date;
  timeWindow: string;
  areaName: string;
  areaCode: string;
  maxCollections: number;
  bookedCount: number;
  routeId: string | null;
  phlebotomistId: string | null;
  routeStatus: string | null;
  estimatedStartTime?: Date;
  estimatedEndTime?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Component props interface
 */
interface SlotDetailModalProps {
  /** Whether the modal is open */
  open: boolean;
  /** Callback when modal open state changes */
  onOpenChange: (open: boolean) => void;
  /** Slot data to display/edit */
  slot: SlotData | null;
  /** Callback when slot is successfully updated */
  onSuccess?: () => void;
}

/**
 * Editable form data
 */
interface SlotFormData {
  maxCollections: number;
  isActive: boolean;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * SlotDetailModal Component
 *
 * Purpose: Display and edit home collection slot details
 *
 * Features:
 * - Display all slot fields
 * - Edit maxCollections and isActive
 * - Validation
 *
 * Usage:
 * ```tsx
 * <SlotDetailModal
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 *   slot={selectedSlot}
 *   onSuccess={handleSuccess}
 * />
 * ```
 */
export function SlotDetailModal({
  open,
  onOpenChange,
  slot,
  onSuccess,
}: SlotDetailModalProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Form state
  const [formData, setFormData] = useState<SlotFormData>({
    maxCollections: 0,
    isActive: true,
  });

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (If Needed)
  // ==========================================================================

  /**
   * Effect: Initialize form data when slot changes
   * Runs: When slot prop changes
   */
  useEffect(() => {
    if (slot) {
      setFormData({
        maxCollections: slot.maxCollections,
        isActive: slot.isActive,
      });
      setError(null);
      setSuccess(false);
    }
  }, [slot]);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle save button click
   */
  const handleSave = async () => {
    if (!slot) return;

    try {
      setIsLoading(true);
      setError(null);

      // Validation: maxCollections >= bookedCount
      if (formData.maxCollections < slot.bookedCount) {
        setError(
          `Max collections cannot be less than booked count (${slot.bookedCount})`,
        );
        return;
      }

      // API call to update slot
      const response = await fetch(`/api/home-collection/slots/${slot.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update slot");
      }

      // Success handling
      setSuccess(true);

      // Wait a moment to show success message
      setTimeout(() => {
        onSuccess?.();
        onOpenChange(false);
      }, 1000);
    } catch (err) {
      // Error handling
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      setError(errorMessage);
      console.error("SlotDetailModal error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle cancel button click
   */
  const handleCancel = () => {
    onOpenChange(false);
  };

  /**
   * Handle maxCollections field change
   */
  const handleMaxCollectionsChange = (value: string) => {
    const numValue = parseInt(value, 10);
    if (!isNaN(numValue) && numValue >= 0) {
      setFormData((prev) => ({ ...prev, maxCollections: numValue }));
    }
  };

  /**
   * Handle isActive toggle
   */
  const handleIsActiveChange = (checked: boolean) => {
    setFormData((prev) => ({ ...prev, isActive: checked }));
  };

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Format date for display
   */
  const formatDate = (date: Date | string): string => {
    const dateObj = typeof date === "string" ? new Date(date) : date;
    return dateObj.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  /**
   * Format time for display
   */
  const formatTime = (date: Date | string | undefined): string => {
    if (!date) return "N/A";
    const dateObj = typeof date === "string" ? new Date(date) : date;
    return dateObj.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  /**
   * Calculate booking percentage
   */
  const calculatePercentage = (): number => {
    if (!slot || slot.maxCollections === 0) return 0;
    return Math.round((slot.bookedCount / slot.maxCollections) * 100);
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  // Don't render if no slot
  if (!slot) return null;

  const bookingPercentage = calculatePercentage();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Slot Details</DialogTitle>
        </DialogHeader>

        {/* Error Display */}
        {error && (
          <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
            <XCircle className="h-5 w-5 text-red-500" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Success Display */}
        {success && (
          <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-md">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <p className="text-sm text-green-700">Slot updated successfully!</p>
          </div>
        )}

        {/* Main Content */}
        <div className="space-y-6">
          {/* Read-only fields */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-muted-foreground">Date</Label>
              <p className="font-medium">{formatDate(slot.date)}</p>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">Time Window</Label>
              <p className="font-medium">{slot.timeWindow}</p>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">Area Name</Label>
              <p className="font-medium">{slot.areaName}</p>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">Pincode</Label>
              <p className="font-medium">{slot.areaCode}</p>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">Booked Count</Label>
              <p className="font-medium">{slot.bookedCount}</p>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">
                Booking Percentage
              </Label>
              <p className="font-medium">{bookingPercentage}%</p>
            </div>

            {slot.routeId && (
              <div className="space-y-2">
                <Label className="text-muted-foreground">Route ID</Label>
                <p className="font-medium">{slot.routeId}</p>
              </div>
            )}

            {slot.phlebotomistId && (
              <div className="space-y-2">
                <Label className="text-muted-foreground">Phlebotomist ID</Label>
                <p className="font-medium">{slot.phlebotomistId}</p>
              </div>
            )}

            {slot.routeStatus && (
              <div className="space-y-2">
                <Label className="text-muted-foreground">Route Status</Label>
                <p className="font-medium">{slot.routeStatus}</p>
              </div>
            )}

            {slot.estimatedStartTime && (
              <div className="space-y-2">
                <Label className="text-muted-foreground">Estimated Start</Label>
                <p className="font-medium">
                  {formatTime(slot.estimatedStartTime)}
                </p>
              </div>
            )}

            {slot.estimatedEndTime && (
              <div className="space-y-2">
                <Label className="text-muted-foreground">Estimated End</Label>
                <p className="font-medium">
                  {formatTime(slot.estimatedEndTime)}
                </p>
              </div>
            )}
          </div>

          {/* Editable fields */}
          <div className="border-t pt-6">
            <h3 className="text-sm font-semibold mb-4">Edit Slot</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="maxCollections">Max Collections</Label>
                <Input
                  id="maxCollections"
                  type="number"
                  min={slot.bookedCount}
                  value={formData.maxCollections}
                  onChange={(e) => handleMaxCollectionsChange(e.target.value)}
                  disabled={isLoading || success}
                />
                <p className="text-xs text-muted-foreground">
                  Must be at least {slot.bookedCount} (current bookings)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="isActive">Active Status</Label>
                <div className="flex items-center gap-2 h-10">
                  <Switch
                    id="isActive"
                    checked={formData.isActive}
                    onCheckedChange={handleIsActiveChange}
                    disabled={isLoading || success}
                  />
                  <span className="text-sm">
                    {formData.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer/Actions */}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={isLoading || success}
          >
            Cancel
          </Button>

          <Button onClick={handleSave} disabled={isLoading || success}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default SlotDetailModal;
