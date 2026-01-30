/**
 * Referring Provider Selection Component
 *
 * MANDATORY: Follows component template structure
 * Template: documentation/templates/component-template.tsx
 */

"use client";

import { useState, useEffect } from "react";
import { Button, Label } from "@healthai/ui";
import { ReferringDoctorAutocomplete } from "./referring-doctor-autocomplete";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Referring provider with commission settings
 */
interface ReferringProvider {
  id: string;
  name: string;
  type: string;
  phone: string;
  hospitalName?: string;
  commissionType: "percentage" | "fixed";
  commissionValue: number;
}

/**
 * Component props interface
 */
interface ReferringProviderSelectionProps {
  paidAmount: number;
  onProviderSelect: (provider: ReferringProvider | null) => void;
  selectedProvider?: ReferringProvider | null;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * ReferringProviderSelection Component
 *
 * Purpose: Capture referring provider after payment and show commission calculation
 *
 * Features:
 * - Provider autocomplete with search
 * - Commission calculation based on provider settings
 * - TDS calculation (10%)
 * - Net payable display
 * - Optional selection (can skip)
 *
 * Usage:
 * ```tsx
 * <ReferringProviderSelection
 *   paidAmount={1000}
 *   onProviderSelect={handleProviderSelect}
 *   selectedProvider={provider}
 * />
 * ```
 */
export function ReferringProviderSelection({
  paidAmount,
  onProviderSelect,
  selectedProvider,
}: ReferringProviderSelectionProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  const [provider, setProvider] = useState<ReferringProvider | null>(
    selectedProvider || null,
  );

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (If Needed)
  // ==========================================================================

  // No side effects needed - commission calculation removed

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle provider selection from autocomplete
   *
   * @param selectedProvider - Provider selected from autocomplete
   */
  const handleProviderSelect = async (selectedProvider: any) => {
    console.log(
      "[Provider Selection] Selected provider from autocomplete:",
      selectedProvider,
    );

    if (!selectedProvider || !selectedProvider.id) {
      setProvider(null);
      onProviderSelect(null);
      return;
    }

    // Fetch full provider details
    try {
      const res = await fetch(
        `/api/referring-providers/${selectedProvider.id}`,
      );
      if (!res.ok) {
        throw new Error("Failed to fetch provider details");
      }

      const data = await res.json();
      console.log("[Provider Selection] API response:", data);

      // API returns { provider, stats } - extract provider
      const providerData = data.provider || data;
      console.log("[Provider Selection] Provider data to set:", providerData);

      setProvider(providerData);
      onProviderSelect(providerData);
    } catch (error) {
      console.error("Error fetching provider details:", error);
      // Fallback to basic provider data
      setProvider(selectedProvider);
      onProviderSelect(selectedProvider);
    }
  };

  /**
   * Handle skip provider selection
   */
  const handleSkip = () => {
    setProvider(null);
    onProviderSelect(null);
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <div className="space-y-4">
      {/* Provider Selection */}
      <div className="space-y-2">
        <Label>Referring Doctor (Optional)</Label>
        <ReferringDoctorAutocomplete
          onSelect={handleProviderSelect}
          selectedProvider={provider}
        />
        <p className="text-xs text-muted-foreground">
          Select the doctor who referred this patient for these tests
        </p>
      </div>

      {/* Skip Option */}
      {!provider && (
        <div className="text-center py-4 border-2 border-dashed rounded-lg">
          <p className="text-sm text-muted-foreground mb-2">
            No referring doctor for this order?
          </p>
          <Button variant="ghost" size="sm" onClick={handleSkip}>
            Skip this step
          </Button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default ReferringProviderSelection;
