/**
 * Registration Step: Basic Details
 * Location: apps/hospital/components/patients/registration-step-basic.tsx
 *
 * Step 1 of the patient registration wizard.
 * Collects name, DOB, gender, phone, and address.
 * This is the only step shown for quick and emergency modes.
 *
 * @module RegistrationStepBasic
 */

"use client";

import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import type { CreatePatientRequest } from "@/services/patients";
import {
  GENDER_OPTIONS,
  INDIAN_STATES,
  PATIENT_TYPE_OPTIONS,
  type StepProps,
} from "./registration-types";

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Basic details step for patient registration
 *
 * Collects demographics and address. Emergency mode hides
 * non-critical fields (lastName, address details).
 *
 * @component
 * @param {StepProps} props - Form instance and registration mode
 */
export function RegistrationStepBasic({ form, mode }: StepProps) {
  const {
    register,
    setValue,
    watch,
    formState: { errors },
  } = form;
  const isEmergency = mode === "emergency";

  return (
    <div className="space-y-6">
      <NameSection
        register={register}
        errors={errors}
        isEmergency={isEmergency}
      />
      <DemographicsSection
        register={register}
        errors={errors}
        setValue={setValue}
        watch={watch}
        isEmergency={isEmergency}
      />
      {!isEmergency && (
        <AddressSection
          register={register}
          errors={errors}
          setValue={setValue}
          watch={watch}
        />
      )}
    </div>
  );
}

// =============================================================================
// SUB-SECTIONS
// =============================================================================

/** Props for sub-section components */
interface SectionProps {
  register: StepProps["form"]["register"];
  errors: StepProps["form"]["formState"]["errors"];
  isEmergency?: boolean;
  setValue?: StepProps["form"]["setValue"];
  watch?: StepProps["form"]["watch"];
}

/**
 * Name fields section (first, middle, last name)
 *
 * @component
 * @param {SectionProps} props - Form register and errors
 */
function NameSection({ register, errors, isEmergency }: SectionProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-muted-foreground">
        Patient Name
      </h3>
      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="firstName">
            First Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="firstName"
            {...register("firstName")}
            placeholder="First name"
            aria-invalid={!!errors.firstName}
          />
          {errors.firstName && (
            <p className="text-sm text-destructive">
              {errors.firstName.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="middleName">Middle Name</Label>
          <Input
            id="middleName"
            {...register("middleName")}
            placeholder="Middle name"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">
            Last Name{" "}
            {!isEmergency && <span className="text-destructive">*</span>}
          </Label>
          <Input
            id="lastName"
            {...register("lastName")}
            placeholder={isEmergency ? "Optional" : "Last name"}
            aria-invalid={!!errors.lastName}
          />
          {errors.lastName && (
            <p className="text-sm text-destructive">
              {errors.lastName.message}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Demographics section (DOB, gender, phone, patient type)
 *
 * @component
 * @param {SectionProps} props - Form register, errors, setValue, watch
 */
function DemographicsSection({
  register,
  errors,
  setValue,
  watch,
  isEmergency,
}: SectionProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-muted-foreground">
        Demographics
      </h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="dateOfBirth">
            Date of Birth <span className="text-destructive">*</span>
          </Label>
          <Input
            id="dateOfBirth"
            type="date"
            {...register("dateOfBirth")}
            aria-invalid={!!errors.dateOfBirth}
          />
          {errors.dateOfBirth && (
            <p className="text-sm text-destructive">
              {errors.dateOfBirth.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label>
            Gender <span className="text-destructive">*</span>
          </Label>
          <Select
            value={watch?.("gender") ?? ""}
            onValueChange={(v) =>
              setValue?.("gender", v as "male" | "female" | "other")
            }
          >
            <SelectTrigger aria-invalid={!!errors.gender}>
              <SelectValue placeholder="Select gender" />
            </SelectTrigger>
            <SelectContent>
              {GENDER_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.gender && (
            <p className="text-sm text-destructive">{errors.gender.message}</p>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="phone">
            Phone Number <span className="text-destructive">*</span>
          </Label>
          <div className="flex">
            <span className="inline-flex items-center px-3 bg-muted border border-r-0 rounded-l-md text-sm text-muted-foreground">
              +91
            </span>
            <Input
              id="phone"
              {...register("phone")}
              placeholder="9876543210"
              className="rounded-l-none"
              aria-invalid={!!errors.phone}
            />
          </div>
          {errors.phone && (
            <p className="text-sm text-destructive">{errors.phone.message}</p>
          )}
        </div>
        {!isEmergency && (
          <div className="space-y-2">
            <Label>Patient Type</Label>
            <Select
              value={watch?.("patientType") ?? "general"}
              onValueChange={(v) =>
                setValue?.(
                  "patientType",
                  v as CreatePatientRequest["patientType"],
                )
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {PATIENT_TYPE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Address section (address, city, state, pincode)
 *
 * @component
 * @param {SectionProps} props - Form register, errors, setValue, watch
 */
function AddressSection({ register, errors, setValue, watch }: SectionProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-muted-foreground">Address</h3>
      <div className="space-y-2">
        <Label htmlFor="address">
          Address <span className="text-destructive">*</span>
        </Label>
        <Input
          id="address"
          {...register("address")}
          placeholder="Full address (min 10 characters)"
          aria-invalid={!!errors.address}
        />
        {errors.address && (
          <p className="text-sm text-destructive">{errors.address.message}</p>
        )}
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="city">
            City <span className="text-destructive">*</span>
          </Label>
          <Input
            id="city"
            {...register("city")}
            placeholder="City"
            aria-invalid={!!errors.city}
          />
          {errors.city && (
            <p className="text-sm text-destructive">{errors.city.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label>
            State <span className="text-destructive">*</span>
          </Label>
          <Select
            value={watch?.("state") ?? ""}
            onValueChange={(v) => setValue?.("state", v)}
          >
            <SelectTrigger aria-invalid={!!errors.state}>
              <SelectValue placeholder="Select state" />
            </SelectTrigger>
            <SelectContent>
              {INDIAN_STATES.map((state) => (
                <SelectItem key={state} value={state}>
                  {state}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.state && (
            <p className="text-sm text-destructive">{errors.state.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="pincode">
            Pincode <span className="text-destructive">*</span>
          </Label>
          <Input
            id="pincode"
            {...register("pincode")}
            placeholder="6 digits"
            maxLength={6}
            aria-invalid={!!errors.pincode}
          />
          {errors.pincode && (
            <p className="text-sm text-destructive">{errors.pincode.message}</p>
          )}
        </div>
      </div>
    </div>
  );
}
