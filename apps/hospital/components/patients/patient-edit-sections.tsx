/**
 * Patient Edit Form Sections
 * Location: apps/hospital/components/patients/patient-edit-sections.tsx
 *
 * Reusable form section components for the patient edit form.
 * Each section renders a card with grouped fields.
 *
 * @module PatientEditSections
 */

"use client";

import { useForm } from "react-hook-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Textarea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import type { UpdatePatientRequest } from "@/services/patients/patient.contract";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Gender options for the select dropdown */
const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
] as const;

/** Marital status options */
const MARITAL_STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married" },
  { value: "divorced", label: "Divorced" },
  { value: "widowed", label: "Widowed" },
] as const;

/** Patient type options */
const PATIENT_TYPE_OPTIONS = [
  { value: "general", label: "General" },
  { value: "vip", label: "VIP" },
  { value: "staff", label: "Staff" },
  { value: "corporate", label: "Corporate" },
  { value: "insurance", label: "Insurance" },
  { value: "government", label: "Government" },
] as const;

/** Sentinel for "not set" in select dropdowns */
const NOT_SET_VALUE = "__not_set__";

// =============================================================================
// TYPES
// =============================================================================

/** Shared form prop type for all section components */
type EditForm = ReturnType<typeof useForm<UpdatePatientRequest>>;

// =============================================================================
// FORM SECTIONS
// =============================================================================

/**
 * Personal details section (name, DOB, gender, marital status, patient type)
 *
 * @component
 * @param props - react-hook-form instance
 */
export function PersonalDetailsSection({ form }: { form: EditForm }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Personal Details</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <FormInput
          label="First Name"
          {...form.register("firstName")}
          error={form.formState.errors.firstName?.message}
        />
        <FormInput label="Middle Name" {...form.register("middleName")} />
        <FormInput
          label="Last Name"
          {...form.register("lastName")}
          error={form.formState.errors.lastName?.message}
        />
        <FormInput
          label="Date of Birth"
          type="date"
          {...form.register("dateOfBirth")}
          error={form.formState.errors.dateOfBirth?.message}
        />
        <FormSelect
          label="Gender"
          options={GENDER_OPTIONS}
          value={form.watch("gender") ?? NOT_SET_VALUE}
          onChange={(v) =>
            form.setValue("gender", v as UpdatePatientRequest["gender"], {
              shouldDirty: true,
            })
          }
        />
        <FormSelect
          label="Marital Status"
          options={MARITAL_STATUS_OPTIONS}
          value={form.watch("maritalStatus") ?? NOT_SET_VALUE}
          onChange={(v) =>
            form.setValue(
              "maritalStatus",
              v === NOT_SET_VALUE
                ? undefined
                : (v as UpdatePatientRequest["maritalStatus"]),
              { shouldDirty: true },
            )
          }
          optional
        />
        <FormInput label="Blood Group" {...form.register("bloodGroup")} />
        <FormSelect
          label="Patient Type"
          options={PATIENT_TYPE_OPTIONS}
          value={form.watch("patientType") ?? "general"}
          onChange={(v) =>
            form.setValue(
              "patientType",
              v as UpdatePatientRequest["patientType"],
              { shouldDirty: true },
            )
          }
        />
      </CardContent>
    </Card>
  );
}

/**
 * Contact details section (phone, email, WhatsApp, ABHA)
 *
 * @component
 * @param props - react-hook-form instance
 */
export function ContactDetailsSection({ form }: { form: EditForm }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Contact Details</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <FormInput
          label="Phone"
          {...form.register("phone")}
          error={form.formState.errors.phone?.message}
        />
        <FormInput
          label="Alternate Phone"
          {...form.register("alternatePhone")}
        />
        <FormInput label="Email" type="email" {...form.register("email")} />
        <FormInput
          label="WhatsApp Number"
          {...form.register("whatsappNumber")}
        />
        <FormInput label="ABHA ID" {...form.register("abhaId")} />
        <FormInput label="ABHA Address" {...form.register("abhaAddress")} />
      </CardContent>
    </Card>
  );
}

/**
 * Address section (address, city, state, pincode)
 *
 * @component
 * @param props - react-hook-form instance
 */
export function AddressSection({ form }: { form: EditForm }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Address</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="col-span-2 md:col-span-3">
          <FormInput
            label="Address"
            {...form.register("address")}
            error={form.formState.errors.address?.message}
          />
        </div>
        <FormInput
          label="City"
          {...form.register("city")}
          error={form.formState.errors.city?.message}
        />
        <FormInput
          label="State"
          {...form.register("state")}
          error={form.formState.errors.state?.message}
        />
        <FormInput
          label="Pincode"
          {...form.register("pincode")}
          error={form.formState.errors.pincode?.message}
        />
      </CardContent>
    </Card>
  );
}

/**
 * Medical information section (allergies, conditions, medications)
 *
 * @component
 * @param props - react-hook-form instance
 */
export function MedicalSection({ form }: { form: EditForm }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Medical Information</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs">Allergies</Label>
          <Textarea
            {...form.register("allergies")}
            placeholder="Known allergies..."
            className="text-sm min-h-[60px]"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Chronic Conditions</Label>
          <Textarea
            {...form.register("chronicConditions")}
            placeholder="Chronic conditions..."
            className="text-sm min-h-[60px]"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Current Medications</Label>
          <Textarea
            {...form.register("currentMedications")}
            placeholder="Current medications..."
            className="text-sm min-h-[60px]"
          />
        </div>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SHARED FIELD COMPONENTS
// =============================================================================

/**
 * Labeled text input field
 *
 * @component
 * @param props - Label, error message, and standard input props
 */
function FormInput({
  label,
  error,
  ...props
}: { label: string; error?: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <Input className="h-8 text-sm" {...props} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/**
 * Labeled select dropdown field
 *
 * @component
 * @param props - Label, options, value, onChange, and optional flag
 */
function FormSelect({
  label,
  options,
  value,
  onChange,
  optional,
}: {
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-8 text-sm">
          <SelectValue placeholder="Select..." />
        </SelectTrigger>
        <SelectContent>
          {optional && <SelectItem value={NOT_SET_VALUE}>Not set</SelectItem>}
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
