/**
 * Referring Provider Selection Component
 *
 * MANDATORY: Follows component template structure
 * Template: documentation/templates/component-template.tsx
 */

"use client";

import { useState, useEffect } from "react";
import { Button, Card, Label } from "@healthai/ui";
import { Info, UserPlus } from "lucide-react";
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

/**
 * Commission calculation result
 */
interface CommissionCalculation {
  commissionAmount: number;
  tdsAmount: number;
  netPayable: number;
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
  const [commission, setCommission] = useState<CommissionCalculation | null>(
    null,
  );
  const [isLoadingCommission, setIsLoadingCommission] = useState(false);

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (If Needed)
  // ==========================================================================

  /**
   * Effect: Calculate commission when provider changes
   * Runs: When provider or paidAmount changes
   */
  useEffect(() => {
    if (!provider || !provider.id) {
      setCommission(null);
      return;
    }

    calculateCommission(provider);
  }, [provider, paidAmount]);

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
      setCommission(null);
      onProviderSelect(null);
      return;
    }

    // Fetch full provider details with commission settings
    setIsLoadingCommission(true);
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
    } finally {
      setIsLoadingCommission(false);
    }
  };

  /**
   * Handle skip provider selection
   */
  const handleSkip = () => {
    setProvider(null);
    setCommission(null);
    onProviderSelect(null);
  };

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Calculate commission based on provider settings
   */
  const calculateCommission = (provider: ReferringProvider) => {
    // Check if provider has commission settings configured
    if (
      !provider.commissionType ||
      provider.commissionValue == null ||
      provider.commissionValue === undefined
    ) {
      setCommission(null);
      return;
    }

    let commissionAmount = 0;

    if (provider.commissionType === "percentage") {
      commissionAmount = (paidAmount * provider.commissionValue) / 100;
    } else {
      commissionAmount = provider.commissionValue;
    }

    // Calculate TDS (10% of commission)
    const tdsAmount = commissionAmount * 0.1;

    // Calculate net payable (commission - TDS)
    const netPayable = commissionAmount - tdsAmount;

    setCommission({
      commissionAmount,
      tdsAmount,
      netPayable,
    });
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

      {/* Commission Calculation Display */}
      {provider && commission && (
        <Card className="p-4 bg-blue-50 border-blue-200">
          <div className="flex items-start gap-2 mb-3">
            <Info className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-blue-900">
                Commission Details
              </h3>
              <p className="text-sm text-blue-700">
                {provider.commissionType === "percentage"
                  ? `${provider.commissionValue}% of paid amount`
                  : `Fixed ₹${provider.commissionValue}`}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Paid Amount:</span>
              <span className="font-medium">₹{paidAmount.toFixed(2)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-muted-foreground">Commission:</span>
              <span className="font-medium">
                ₹{commission.commissionAmount.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-muted-foreground">TDS (10%):</span>
              <span className="font-medium text-red-600">
                -₹{commission.tdsAmount.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between pt-2 border-t border-blue-300">
              <span className="font-semibold text-blue-900">Net Payable:</span>
              <span className="font-bold text-blue-900">
                ₹{commission.netPayable.toFixed(2)}
              </span>
            </div>
          </div>
        </Card>
      )}

      {/* Warning: No Commission Settings */}
      {provider && !commission && !isLoadingCommission && (
        <Card className="p-4 bg-yellow-50 border-yellow-200">
          <div className="flex items-start gap-2">
            <Info className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-yellow-900">
                No Commission Settings
              </h3>
              <p className="text-sm text-yellow-700">
                This provider does not have commission settings configured. No
                commission will be recorded for this order.
              </p>
            </div>
          </div>
        </Card>
      )}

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
