/**
 * Patient Registration Shared Types
 * Location: apps/hospital/components/patients/registration-types.ts
 *
 * Shared types and constants for the multi-step registration wizard.
 * Extracted to avoid circular dependencies between step components.
 *
 * @module RegistrationTypes
 */

import type { UseFormReturn } from "react-hook-form";
import type { CreatePatientRequest } from "@/services/patients";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Registration modes with display labels */
export const REGISTRATION_MODES = [
  {
    value: "quick",
    label: "Quick",
    description: "Essential fields only (~90 seconds)",
  },
  {
    value: "comprehensive",
    label: "Comprehensive",
    description: "All fields for IPD admission",
  },
  {
    value: "emergency",
    label: "Emergency",
    description: "Minimal fields (~30 seconds)",
  },
] as const;

/** Steps shown per registration mode */
export const MODE_STEPS: Record<string, number[]> = {
  quick: [0],
  comprehensive: [0, 1, 2, 3],
  emergency: [0],
};

/** Step labels for the wizard progress indicator */
export const STEP_LABELS = [
  "Basic Details",
  "Medical Info",
  "Contact & Consent",
  "Review",
] as const;

/** Indian states for address dropdown */
export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Lakshadweep",
  "Puducherry",
] as const;

/** Blood group options */
export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

/** Gender options with display labels */
export const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
] as const;

/** Patient type options */
export const PATIENT_TYPE_OPTIONS = [
  { value: "general", label: "General" },
  { value: "vip", label: "VIP" },
  { value: "staff", label: "Staff" },
  { value: "corporate", label: "Corporate" },
  { value: "insurance", label: "Insurance" },
  { value: "government", label: "Government" },
] as const;

// =============================================================================
// TYPES
// =============================================================================

/** Registration mode type */
export type RegistrationMode = "quick" | "comprehensive" | "emergency";

/** Props shared by all step components */
export interface StepProps {
  form: UseFormReturn<CreatePatientRequest>;
  mode: RegistrationMode;
}
