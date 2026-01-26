/**
 * Edit Patient Modal Component
 *
 * Purpose: Allow updating patient details
 *
 * Features:
 * - Edit patient information
 * - Form validation
 * - Success/error handling
 * - Loading states
 */

"use client";

import { useState, useEffect } from "react";
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@healthai/ui";
import { Loader2, CheckCircle, XCircle, Edit } from "lucide-react";
import { validatePatientUpdate } from "@/lib/validation/patient-validation";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface EditPatientModalProps {
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    email?: string | null;
    gender: string;
    dateOfBirth?: string | Date | null;
    age?: number | null;
    addressLine1?: string;
    city?: string;
    state?: string;
    pincode?: string;
    aadharNumber?: string;
    abhaId?: string;
    whatsappConsent?: boolean;
  };
  onSuccess?: () => void;
  children?: React.ReactNode;
}

/**
 * Form data interface
 */
interface PatientFormData {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  gender: string;
  dateOfBirth: string;
  age: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  aadharNumber: string;
  abhaId: string;
  whatsappConsent: boolean;
}

/**
 * State interface from API
 */
interface State {
  id: string;
  code: string;
  name: string;
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * EditPatientModal Component
 *
 * Purpose: Modal dialog for editing patient information
 *
 * Features:
 * - Pre-filled form with current patient data
 * - Validation
 * - Success/error feedback
 * - Loading states
 *
 * Usage:
 * ```tsx
 * <EditPatientModal
 *   patient={patientData}
 *   onSuccess={() => refetch()}
 * />
 * ```
 */
export function EditPatientModal({
  patient,
  onSuccess,
  children,
}: EditPatientModalProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // UI state
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // States dropdown data
  const [states, setStates] = useState<State[]>([]);
  const [loadingStates, setLoadingStates] = useState(false);

  // Form state
  const [formData, setFormData] = useState<PatientFormData>({
    firstName: patient.firstName || "",
    lastName: patient.lastName || "",
    phone: patient.phone || "",
    email: patient.email || "",
    gender: patient.gender || "male",
    dateOfBirth: patient.dateOfBirth
      ? new Date(patient.dateOfBirth).toISOString().split("T")[0]
      : "",
    age: patient.age?.toString() || "",
    addressLine1: patient.addressLine1 || "",
    city: patient.city || "",
    state: patient.state || "",
    pincode: patient.pincode || "",
    aadharNumber: patient.aadharNumber || "",
    abhaId: patient.abhaId || "",
    whatsappConsent: patient.whatsappConsent || false,
  });

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (If Needed)
  // ==========================================================================

  /**
   * Effect: Fetch states from API only when dialog opens
   * Runs: When dialog open state changes
   */
  useEffect(() => {
    if (open && states.length === 0) {
      const fetchStates = async () => {
        setLoadingStates(true);
        try {
          const response = await fetch("/api/states?countryCode=IN");
          if (response.ok) {
            const data = await response.json();
            setStates(data);
          }
        } catch (err) {
          console.error("[EditPatientModal] Failed to fetch states:", err);
        } finally {
          setLoadingStates(false);
        }
      };

      fetchStates();
    }
  }, [open]);

  /**
   * Effect: Reset form when patient changes
   * Runs: When patient prop changes
   */
  useEffect(() => {
    setFormData({
      firstName: patient.firstName || "",
      lastName: patient.lastName || "",
      phone: patient.phone || "",
      email: patient.email || "",
      gender: patient.gender || "male",
      dateOfBirth: patient.dateOfBirth
        ? new Date(patient.dateOfBirth).toISOString().split("T")[0]
        : "",
      age: patient.age?.toString() || "",
      addressLine1: patient.addressLine1 || "",
      city: patient.city || "",
      state: patient.state || "",
      pincode: patient.pincode || "",
      aadharNumber: patient.aadharNumber || "",
      abhaId: patient.abhaId || "",
      whatsappConsent: patient.whatsappConsent || false,
    });
  }, [patient]);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle form submission
   */
  const handleSubmit = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Prepare data for validation
      const dataToValidate = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        email: formData.email || undefined,
        gender: formData.gender,
        dateOfBirth: formData.dateOfBirth || undefined,
        age: formData.age ? parseInt(formData.age) : undefined,
        addressLine1: formData.addressLine1,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode || undefined,
        aadharNumber: formData.aadharNumber || undefined,
        abhaId: formData.abhaId || undefined,
        whatsappConsent: formData.whatsappConsent,
      };

      // Validate using Zod schema
      const validation = validatePatientUpdate(dataToValidate);

      if (!validation.success) {
        setError(validation.error || "Validation failed");
        return;
      }

      // API call with validated data
      const response = await fetch(`/api/patients/${patient.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ error: "Failed to update patient" }));
        throw new Error(
          errorData.error || errorData.message || "Failed to update patient",
        );
      }

      // Success handling
      setSuccess(true);
      setTimeout(() => {
        setOpen(false);
        setSuccess(false);
        onSuccess?.();
      }, 1500);
    } catch (err) {
      // Error handling
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      setError(errorMessage);
      console.error("[EditPatientModal] error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle form field change
   */
  const handleFieldChange = (field: keyof PatientFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError(null); // Clear error on change
  };

  /**
   * Handle form reset
   */
  const handleReset = () => {
    setFormData({
      firstName: patient.firstName || "",
      lastName: patient.lastName || "",
      phone: patient.phone || "",
      email: patient.email || "",
      gender: patient.gender || "male",
      dateOfBirth: patient.dateOfBirth
        ? new Date(patient.dateOfBirth).toISOString().split("T")[0]
        : "",
      age: patient.age?.toString() || "",
      addressLine1: patient.addressLine1 || "",
      city: patient.city || "",
      state: patient.state || "",
      pincode: patient.pincode || "",
      aadharNumber: patient.aadharNumber || "",
      abhaId: patient.abhaId || "",
      whatsappConsent: patient.whatsappConsent || false,
    });
    setError(null);
    setSuccess(false);
  };

  // ==========================================================================
  // SECTION 6: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button variant="outline" size="sm">
            <Edit className="h-4 w-4 mr-2" />
            Edit Patient
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Patient Information</DialogTitle>
        </DialogHeader>

        {/* Error Display */}
        {error && (
          <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
            <XCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Success Display */}
        {success && (
          <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-md">
            <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
            <p className="text-sm text-green-700">
              Patient updated successfully!
            </p>
          </div>
        )}

        {/* Main Content */}
        <div className="space-y-4 py-4">
          {/* Basic Information */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name *</Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) => handleFieldChange("firstName", e.target.value)}
                placeholder="Enter first name"
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name *</Label>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e) => handleFieldChange("lastName", e.target.value)}
                placeholder="Enter last name"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone *</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => handleFieldChange("phone", e.target.value)}
                placeholder="Enter phone number"
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleFieldChange("email", e.target.value)}
                placeholder="Enter email"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Demographics */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="gender">Gender *</Label>
              <Select
                value={formData.gender}
                onValueChange={(value) => handleFieldChange("gender", value)}
                disabled={isLoading}
              >
                <SelectTrigger id="gender">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dateOfBirth">Date of Birth</Label>
              <Input
                id="dateOfBirth"
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) =>
                  handleFieldChange("dateOfBirth", e.target.value)
                }
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="age">Age</Label>
              <Input
                id="age"
                type="number"
                value={formData.age}
                onChange={(e) => handleFieldChange("age", e.target.value)}
                placeholder="Age"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Address */}
          <div className="space-y-2">
            <Label htmlFor="addressLine1">Address</Label>
            <Input
              id="addressLine1"
              value={formData.addressLine1}
              onChange={(e) =>
                handleFieldChange("addressLine1", e.target.value)
              }
              placeholder="Enter address"
              disabled={isLoading}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => handleFieldChange("city", e.target.value)}
                placeholder="City"
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="state">State</Label>
              <Select
                value={formData.state}
                onValueChange={(value) => handleFieldChange("state", value)}
                disabled={isLoading || loadingStates}
              >
                <SelectTrigger id="state">
                  <SelectValue
                    placeholder={
                      loadingStates ? "Loading states..." : "Select state"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {states.map((state) => (
                    <SelectItem key={state.id} value={state.name}>
                      {state.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pincode">Pincode</Label>
              <Input
                id="pincode"
                value={formData.pincode}
                onChange={(e) => handleFieldChange("pincode", e.target.value)}
                placeholder="Pincode"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* ID Numbers */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="aadharNumber">Aadhar Number</Label>
              <Input
                id="aadharNumber"
                value={formData.aadharNumber}
                onChange={(e) =>
                  handleFieldChange("aadharNumber", e.target.value)
                }
                placeholder="Enter Aadhar number"
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="abhaId">ABHA ID</Label>
              <Input
                id="abhaId"
                value={formData.abhaId}
                onChange={(e) => handleFieldChange("abhaId", e.target.value)}
                placeholder="Enter ABHA ID"
                disabled={isLoading}
              />
            </div>
          </div>
        </div>

        {/* Footer/Actions */}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              handleReset();
              setOpen(false);
            }}
            disabled={isLoading}
          >
            Cancel
          </Button>

          <Button onClick={handleSubmit} disabled={isLoading || success}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {success ? "Updated!" : "Update Patient"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// SECTION 7: EXPORT (Required)
// ============================================================================

export default EditPatientModal;
