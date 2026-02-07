/**
 * Registration Step: Contact & Consent
 * Location: apps/hospital/components/patients/registration-step-contact.tsx
 *
 * Step 3 of the patient registration wizard.
 * Collects alternate phone, email, WhatsApp consent,
 * and communication preferences.
 * Only shown in comprehensive registration mode.
 *
 * @module RegistrationStepContact
 */

"use client";

import { Input, Label, Checkbox } from "@healthai/ui";
import type { StepProps } from "./registration-types";

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Contact and consent step for patient registration
 *
 * Collects communication channels and WhatsApp consent.
 * WhatsApp consent is prominent with default-on behavior per requirements.
 *
 * @component
 * @param {StepProps} props - Form instance and registration mode
 */
export function RegistrationStepContact({ form }: StepProps) {
  const {
    register,
    setValue,
    watch,
    formState: { errors },
  } = form;

  return (
    <div className="space-y-6">
      <WhatsAppConsentSection
        register={register}
        setValue={setValue}
        watch={watch}
      />
      <AdditionalContactSection register={register} errors={errors} />
      <CommunicationPrefsSection setValue={setValue} watch={watch} />
    </div>
  );
}

// =============================================================================
// SUB-SECTIONS
// =============================================================================

/** Props for sub-section components */
interface SectionProps {
  register?: StepProps["form"]["register"];
  errors?: StepProps["form"]["formState"]["errors"];
  setValue?: StepProps["form"]["setValue"];
  watch?: StepProps["form"]["watch"];
}

/**
 * WhatsApp consent section with prominent checkbox
 *
 * @component
 * @param {SectionProps} props - Form register, setValue, watch
 */
function WhatsAppConsentSection({ register, setValue, watch }: SectionProps) {
  const allowWhatsApp = watch?.("allowWhatsApp") ?? true;

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-muted-foreground">
        WhatsApp Communication
      </h3>
      <div className="p-4 border rounded-lg bg-green-50/50 dark:bg-green-950/20 space-y-4">
        <div className="flex items-start gap-3">
          <Checkbox
            id="allowWhatsApp"
            checked={allowWhatsApp}
            onCheckedChange={(checked) =>
              setValue?.("allowWhatsApp", checked === true)
            }
            className="mt-0.5"
          />
          <div>
            <Label
              htmlFor="allowWhatsApp"
              className="font-medium cursor-pointer"
            >
              Enable WhatsApp notifications
            </Label>
            <p className="text-sm text-muted-foreground mt-1">
              Receive appointment reminders, lab reports, and prescriptions via
              WhatsApp. You can opt out at any time.
            </p>
          </div>
        </div>
        {allowWhatsApp && (
          <div className="space-y-2 ml-7">
            <Label htmlFor="whatsappNumber">
              WhatsApp Number (if different from phone)
            </Label>
            <div className="flex">
              <span className="inline-flex items-center px-3 bg-muted border border-r-0 rounded-l-md text-sm text-muted-foreground">
                +91
              </span>
              <Input
                id="whatsappNumber"
                {...register?.("whatsappNumber")}
                placeholder="Defaults to phone number"
                className="rounded-l-none"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Additional contact details section (alternate phone, email)
 *
 * @component
 * @param {SectionProps} props - Form register and errors
 */
function AdditionalContactSection({ register, errors }: SectionProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-muted-foreground">
        Additional Contact
      </h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="alternatePhone">Alternate Phone</Label>
          <div className="flex">
            <span className="inline-flex items-center px-3 bg-muted border border-r-0 rounded-l-md text-sm text-muted-foreground">
              +91
            </span>
            <Input
              id="alternatePhone"
              {...register?.("alternatePhone")}
              placeholder="9876543210"
              className="rounded-l-none"
              aria-invalid={!!errors?.alternatePhone}
            />
          </div>
          {errors?.alternatePhone && (
            <p className="text-sm text-destructive">
              {errors.alternatePhone.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email Address</Label>
          <Input
            id="email"
            type="email"
            {...register?.("email")}
            placeholder="patient@example.com"
            aria-invalid={!!errors?.email}
          />
          {errors?.email && (
            <p className="text-sm text-destructive">{errors.email.message}</p>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Communication preferences section (SMS, email toggles)
 *
 * @component
 * @param {SectionProps} props - Form setValue and watch
 */
function CommunicationPrefsSection({ setValue, watch }: SectionProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-muted-foreground">
        Communication Preferences
      </h3>
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <Checkbox
            id="allowSMS"
            checked={watch?.("allowSMS") ?? true}
            onCheckedChange={(checked) =>
              setValue?.("allowSMS", checked === true)
            }
          />
          <Label htmlFor="allowSMS" className="cursor-pointer">
            Allow SMS notifications
          </Label>
        </div>
        <div className="flex items-center gap-3">
          <Checkbox
            id="allowEmail"
            checked={watch?.("allowEmail") ?? true}
            onCheckedChange={(checked) =>
              setValue?.("allowEmail", checked === true)
            }
          />
          <Label htmlFor="allowEmail" className="cursor-pointer">
            Allow email notifications
          </Label>
        </div>
      </div>
    </div>
  );
}
