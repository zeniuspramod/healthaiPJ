/**
 * Branding Configuration Form Component
 *
 * MANDATORY: Follows component-template.tsx structure
 *
 * Component for editing tenant branding configuration
 */

"use client";

import { useState, useEffect } from "react";
import useSWR from "swr";
import {
  Button,
  Card,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import { Loader2, CheckCircle, XCircle, Save } from "lucide-react";
import { LogoUpload } from "./logo-upload";
import { BrandingConfigSchema } from "@/lib/validation/branding-schema";
import type { BrandingConfigInput } from "@/lib/validation/branding-schema";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Branding configuration response from API
 */
interface BrandingConfig {
  legalName: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  gstin: string | null;
  phone: string | null;
  email: string | null;
  logoUrl: string | null;
  updatedAt: string;
}

/**
 * State data from states API
 */
interface StateData {
  id: string;
  code: string;
  name: string;
}

/**
 * Form data interface
 */
interface BrandingFormData {
  legalName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  gstin: string;
  phone: string;
  email: string;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * BrandingConfigForm Component
 *
 * Purpose: Edit tenant branding configuration
 *
 * Features:
 * - Fetch current configuration with SWR
 * - Form fields for all branding data
 * - Logo upload integration
 * - Client-side validation with Zod
 * - Real-time GSTIN validation
 * - Success/error feedback
 *
 * Usage:
 * ```tsx
 * <BrandingConfigForm />
 * ```
 */
export function BrandingConfigForm() {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // Fetch current configuration
  const {
    data: config,
    error: fetchError,
    mutate,
  } = useSWR<BrandingConfig>("/api/settings/branding", async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch configuration");
    return res.json();
  });

  // Fetch states list
  const { data: states, error: statesError } = useSWR<StateData[]>(
    "/api/states?countryCode=IN",
    async (url: string) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch states");
      return res.json();
    },
  );

  // Form state
  const [formData, setFormData] = useState<BrandingFormData>({
    legalName: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    gstin: "",
    phone: "",
    email: "",
  });

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (If Needed)
  // ==========================================================================

  /**
   * Effect: Initialize form data when config is loaded
   */
  useEffect(() => {
    if (config) {
      setFormData({
        legalName: config.legalName || "",
        addressLine1: config.addressLine1 || "",
        addressLine2: config.addressLine2 || "",
        city: config.city || "",
        state: config.state || "",
        postalCode: config.postalCode || "",
        gstin: config.gstin || "",
        phone: config.phone || "",
        email: config.email || "",
      });
    }
  }, [config]);

  /**
   * Effect: Clear success message after 3 seconds
   */
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle form field change
   */
  const handleFieldChange = (field: keyof BrandingFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear field error when user types
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  /**
   * Handle GSTIN blur - validate format
   */
  const handleGSTINBlur = () => {
    if (formData.gstin) {
      const gstinRegex =
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
      if (!gstinRegex.test(formData.gstin)) {
        setFieldErrors((prev) => ({
          ...prev,
          gstin: "Invalid GSTIN format. Example: 22AAAAA0000A1Z5",
        }));
      }
    }
  };

  /**
   * Handle form submit
   */
  const handleSubmit = async () => {
    try {
      setIsLoading(true);
      setError(null);
      setFieldErrors({});

      // Validate with Zod
      const validation = BrandingConfigSchema.safeParse(formData);
      if (!validation.success) {
        const errors: Record<string, string> = {};
        validation.error.errors.forEach((err) => {
          const field = err.path[0] as string;
          errors[field] = err.message;
        });
        setFieldErrors(errors);
        setError("Please fix the validation errors");
        return;
      }

      // Submit to API
      const response = await fetch("/api/settings/branding", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update configuration");
      }

      // Success
      setSuccess(true);
      mutate(); // Revalidate SWR cache
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      setError(errorMessage);
      console.error("[BrandingConfigForm] error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle logo upload
   */
  const handleLogoUpload = async (file: File) => {
    try {
      setIsUploadingLogo(true);
      setError(null);

      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/settings/branding/logo", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to upload logo");
      }

      // Success
      setSuccess(true);
      mutate(); // Revalidate SWR cache
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Logo upload failed";
      setError(errorMessage);
      console.error("[BrandingConfigForm] logo upload error:", err);
      throw err; // Re-throw to let LogoUpload handle it
    } finally {
      setIsUploadingLogo(false);
    }
  };

  /**
   * Handle logo delete
   */
  const handleLogoDelete = async () => {
    try {
      setIsUploadingLogo(true);
      setError(null);

      const response = await fetch("/api/settings/branding/logo", {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete logo");
      }

      // Success
      setSuccess(true);
      mutate(); // Revalidate SWR cache
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Logo deletion failed";
      setError(errorMessage);
      console.error("[BrandingConfigForm] logo delete error:", err);
      throw err; // Re-throw to let LogoUpload handle it
    } finally {
      setIsUploadingLogo(false);
    }
  };

  /**
   * Handle form reset
   */
  const handleReset = () => {
    if (config) {
      setFormData({
        legalName: config.legalName || "",
        addressLine1: config.addressLine1 || "",
        addressLine2: config.addressLine2 || "",
        city: config.city || "",
        state: config.state || "",
        postalCode: config.postalCode || "",
        gstin: config.gstin || "",
        phone: config.phone || "",
        email: config.email || "",
      });
    }
    setError(null);
    setSuccess(false);
    setFieldErrors({});
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  // Loading state
  if (!config && !fetchError) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="ml-2">Loading configuration...</span>
      </div>
    );
  }

  // Error state
  if (fetchError) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-2 text-red-600">
          <XCircle className="h-5 w-5" />
          <p>Failed to load configuration</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Logo Upload */}
      <LogoUpload
        currentLogoUrl={config?.logoUrl}
        onUpload={handleLogoUpload}
        onDelete={handleLogoDelete}
        isUploading={isUploadingLogo}
      />

      {/* Branding Form */}
      <Card className="p-6">
        <div className="space-y-6">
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
              <p className="text-sm text-green-700">
                Configuration updated successfully
              </p>
            </div>
          )}

          {/* Business Information */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Business Information</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="legalName">
                  Legal Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="legalName"
                  value={formData.legalName}
                  onChange={(e) =>
                    handleFieldChange("legalName", e.target.value)
                  }
                  placeholder="ABC Diagnostic Center Pvt Ltd"
                  disabled={isLoading}
                />
                {fieldErrors.legalName && (
                  <p className="text-sm text-red-600">
                    {fieldErrors.legalName}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Address */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Address</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="addressLine1">
                  Address Line 1 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="addressLine1"
                  value={formData.addressLine1}
                  onChange={(e) =>
                    handleFieldChange("addressLine1", e.target.value)
                  }
                  placeholder="123 MG Road"
                  disabled={isLoading}
                />
                {fieldErrors.addressLine1 && (
                  <p className="text-sm text-red-600">
                    {fieldErrors.addressLine1}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="addressLine2">Address Line 2</Label>
                <Input
                  id="addressLine2"
                  value={formData.addressLine2}
                  onChange={(e) =>
                    handleFieldChange("addressLine2", e.target.value)
                  }
                  placeholder="Near City Hospital"
                  disabled={isLoading}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">
                    City <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => handleFieldChange("city", e.target.value)}
                    placeholder="Bangalore"
                    disabled={isLoading}
                  />
                  {fieldErrors.city && (
                    <p className="text-sm text-red-600">{fieldErrors.city}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="state">
                    State <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.state}
                    onValueChange={(value) => handleFieldChange("state", value)}
                    disabled={isLoading || !states}
                  >
                    <SelectTrigger id="state">
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {states?.map((state) => (
                        <SelectItem key={state.id} value={state.name}>
                          {state.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldErrors.state && (
                    <p className="text-sm text-red-600">{fieldErrors.state}</p>
                  )}
                  {statesError && (
                    <p className="text-xs text-amber-600">
                      Failed to load states. You can type manually.
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="postalCode">
                  Postal Code <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="postalCode"
                  value={formData.postalCode}
                  onChange={(e) =>
                    handleFieldChange("postalCode", e.target.value)
                  }
                  placeholder="560001"
                  maxLength={6}
                  disabled={isLoading}
                />
                {fieldErrors.postalCode && (
                  <p className="text-sm text-red-600">
                    {fieldErrors.postalCode}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Tax Information */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Tax Information</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="gstin">
                  GSTIN <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="gstin"
                  value={formData.gstin}
                  onChange={(e) =>
                    handleFieldChange("gstin", e.target.value.toUpperCase())
                  }
                  onBlur={handleGSTINBlur}
                  placeholder="22AAAAA0000A1Z5"
                  maxLength={15}
                  disabled={isLoading}
                />
                <p className="text-xs text-gray-500">Format: 22AAAAA0000A1Z5</p>
                {fieldErrors.gstin && (
                  <p className="text-sm text-red-600">{fieldErrors.gstin}</p>
                )}
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Contact Information</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">
                  Phone <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                  placeholder="+91 80 12345678"
                  disabled={isLoading}
                />
                {fieldErrors.phone && (
                  <p className="text-sm text-red-600">{fieldErrors.phone}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">
                  Email <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  placeholder="info@abcdiagnostics.com"
                  disabled={isLoading}
                />
                {fieldErrors.email && (
                  <p className="text-sm text-red-600">{fieldErrors.email}</p>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              variant="outline"
              onClick={handleReset}
              disabled={isLoading}
            >
              Reset
            </Button>

            <Button onClick={handleSubmit} disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default BrandingConfigForm;
