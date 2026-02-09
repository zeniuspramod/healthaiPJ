/**
 * Registration Step: Review
 * Location: apps/hospital/components/patients/registration-step-review.tsx
 *
 * Final step of the patient registration wizard.
 * Displays a read-only summary of all entered data for confirmation.
 * Only shown in comprehensive registration mode.
 *
 * @module RegistrationStepReview
 */

"use client";

import { Badge } from "@healthai/ui";
import { CheckCircle, AlertCircle } from "lucide-react";
import type { StepProps } from "./registration-types";

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Review step showing a summary of all entered patient data
 *
 * Displays data grouped by section with visual indicators
 * for filled vs. missing optional fields.
 *
 * @component
 * @param {StepProps} props - Form instance and registration mode
 */
export function RegistrationStepReview({ form }: StepProps) {
  const values = form.getValues();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-md">
        <AlertCircle className="h-4 w-4 text-blue-600 flex-shrink-0" />
        <p className="text-sm text-blue-700 dark:text-blue-300">
          Please review the information below before submitting.
        </p>
      </div>
      <ReviewSection title="Basic Details" items={buildBasicItems(values)} />
      <ReviewSection
        title="Medical Information"
        items={buildMedicalItems(values)}
      />
      <ReviewSection
        title="Contact & Consent"
        items={buildContactItems(values)}
      />
    </div>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/** A single review item with label and value */
interface ReviewItem {
  label: string;
  value: string | undefined | null;
  required?: boolean;
}

/**
 * Builds review items for the basic details section
 *
 * @param v - Form values
 * @returns Array of review items
 */
function buildBasicItems(v: Record<string, unknown>): ReviewItem[] {
  return [
    { label: "Name", value: formatName(v), required: true },
    {
      label: "Date of Birth",
      value: formatDate(v.dateOfBirth),
      required: true,
    },
    { label: "Gender", value: capitalize(v.gender as string), required: true },
    {
      label: "Phone",
      value: v.phone ? `+91 ${v.phone}` : undefined,
      required: true,
    },
    { label: "Patient Type", value: capitalize(v.patientType as string) },
    { label: "Address", value: formatAddress(v) },
  ];
}

/**
 * Builds review items for the medical information section
 *
 * @param v - Form values
 * @returns Array of review items
 */
function buildMedicalItems(v: Record<string, unknown>): ReviewItem[] {
  return [
    { label: "Allergies", value: v.allergies as string },
    { label: "Chronic Conditions", value: v.chronicConditions as string },
    { label: "Current Medications", value: v.currentMedications as string },
    { label: "Blood Group", value: v.bloodGroup as string },
    { label: "Marital Status", value: capitalize(v.maritalStatus as string) },
    {
      label: "Aadhaar",
      value: v.aadhaarNumber
        ? maskAadhaar(v.aadhaarNumber as string)
        : undefined,
    },
    { label: "ABHA ID", value: v.abhaId as string },
  ];
}

/**
 * Builds review items for the contact and consent section
 *
 * @param v - Form values
 * @returns Array of review items
 */
function buildContactItems(v: Record<string, unknown>): ReviewItem[] {
  return [
    { label: "WhatsApp", value: v.allowWhatsApp ? "Enabled" : "Disabled" },
    {
      label: "WhatsApp Number",
      value: v.whatsappNumber ? `+91 ${v.whatsappNumber}` : "Same as phone",
    },
    {
      label: "Alternate Phone",
      value: v.alternatePhone ? `+91 ${v.alternatePhone}` : undefined,
    },
    { label: "Email", value: v.email as string },
    { label: "SMS Notifications", value: v.allowSMS ? "Enabled" : "Disabled" },
    {
      label: "Email Notifications",
      value: v.allowEmail ? "Enabled" : "Disabled",
    },
  ];
}

/**
 * Formats the patient's full name from form values
 *
 * @param v - Form values containing name fields
 * @returns Formatted full name string
 */
function formatName(v: Record<string, unknown>): string {
  return [v.firstName, v.middleName, v.lastName].filter(Boolean).join(" ");
}

/**
 * Formats a date value for display in DD/MM/YYYY format
 *
 * @param value - Date value (string or Date)
 * @returns Formatted date string or undefined
 */
function formatDate(value: unknown): string | undefined {
  if (!value) return undefined;
  const d = new Date(value as string);
  if (isNaN(d.getTime())) return undefined;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * Formats address fields into a single string
 *
 * @param v - Form values containing address fields
 * @returns Formatted address or undefined
 */
function formatAddress(v: Record<string, unknown>): string | undefined {
  const parts = [v.address, v.city, v.state, v.pincode].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : undefined;
}

/**
 * Capitalizes the first letter of a string
 *
 * @param s - Input string
 * @returns Capitalized string or undefined
 */
function capitalize(s: string | undefined | null): string | undefined {
  if (!s) return undefined;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Masks an Aadhaar number for display (XXXX-XXXX-1234)
 *
 * @param aadhaar - 12-digit Aadhaar number
 * @returns Masked Aadhaar string
 */
function maskAadhaar(aadhaar: string): string {
  if (aadhaar.length !== 12) return aadhaar;
  return `XXXX-XXXX-${aadhaar.slice(8)}`;
}

// =============================================================================
// REVIEW SECTION COMPONENT
// =============================================================================

/**
 * Renders a titled section of review items
 *
 * @component
 * @param props - Section title and items array
 */
function ReviewSection({
  title,
  items,
}: {
  title: string;
  items: ReviewItem[];
}) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      <div className="grid grid-cols-2 gap-x-6 gap-y-2">
        {items.map((item) => (
          <div key={item.label} className="flex items-start gap-2 py-1">
            {item.value ? (
              <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
            ) : (
              <span className="h-4 w-4 mt-0.5 flex-shrink-0" />
            )}
            <div className="min-w-0">
              <span className="text-xs text-muted-foreground">
                {item.label}
              </span>
              <p className="text-sm truncate">
                {item.value || (
                  <Badge variant="secondary" className="text-xs">
                    Not provided
                  </Badge>
                )}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
