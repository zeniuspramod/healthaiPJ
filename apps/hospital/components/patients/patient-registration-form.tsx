/**
 * Patient Registration Form (Multi-Step Wizard)
 * Location: apps/hospital/components/patients/patient-registration-form.tsx
 *
 * Orchestrates the multi-step patient registration wizard.
 * Supports quick, comprehensive, and emergency registration modes.
 * Quick/emergency modes show only Step 1 (basic details).
 * Comprehensive mode shows all 4 steps.
 *
 * @module PatientRegistrationForm
 */

"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
  Button,
  Badge,
  Progress,
} from "@healthai/ui";
import {
  Loader2,
  AlertCircle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  UserPlus,
} from "lucide-react";
import {
  createPatientRequestSchema,
  type CreatePatientRequest,
} from "@/services/patients";
import { useCreatePatient } from "@/lib/hooks/use-patients";
import {
  REGISTRATION_MODES,
  MODE_STEPS,
  STEP_LABELS,
  type RegistrationMode,
  type StepProps,
} from "./registration-types";
import { RegistrationStepBasic } from "./registration-step-basic";
import { RegistrationStepMedical } from "./registration-step-medical";
import { RegistrationStepContact } from "./registration-step-contact";
import { RegistrationStepReview } from "./registration-step-review";

// =============================================================================
// TYPES
// =============================================================================

interface PatientRegistrationFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Multi-step patient registration wizard
 *
 * Mode selector at the top determines which steps are shown.
 * Quick and emergency modes submit after Step 1.
 * Comprehensive mode walks through all 4 steps.
 *
 * @component
 * @param {PatientRegistrationFormProps} props - Callbacks for success/cancel
 *
 * @example
 * ```tsx
 * <PatientRegistrationForm
 *   onSuccess={() => router.push('/dashboard/patients')}
 *   onCancel={() => router.back()}
 * />
 * ```
 */
export function PatientRegistrationForm({
  onSuccess,
  onCancel,
}: PatientRegistrationFormProps) {
  const router = useRouter();
  const { trigger: createPatient, isMutating } = useCreatePatient();

  const [mode, setMode] = useState<RegistrationMode>("quick");
  const [currentStep, setCurrentStep] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- zodResolver input/output type mismatch with .default() fields
  const form = useForm<CreatePatientRequest>({
    resolver: zodResolver(createPatientRequestSchema) as never,
    defaultValues: buildDefaults("quick"),
  });

  const steps = MODE_STEPS[mode];
  const isLastStep = currentStep === steps.length - 1;
  const isFirstStep = currentStep === 0;
  const progressPercent = ((currentStep + 1) / steps.length) * 100;

  const handleModeChange = useCallback(
    (newMode: RegistrationMode) => {
      setMode(newMode);
      setCurrentStep(0);
      form.setValue("registrationMode", newMode);
      // Reset defaults that change per mode
      if (newMode === "quick" || newMode === "emergency") {
        form.setValue("allowWhatsApp", true);
      }
    },
    [form],
  );

  const handleNext = useCallback(async () => {
    // Validate current step fields before advancing
    const valid = await form.trigger();
    if (!valid) return;
    setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
  }, [form, steps.length]);

  const handleBack = useCallback(() => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  }, []);

  const handleSubmit = useCallback(
    async (data: CreatePatientRequest) => {
      setSubmitError(null);
      try {
        await createPatient(data);
        setSubmitSuccess(true);
        if (onSuccess) {
          onSuccess();
        } else {
          setTimeout(() => router.push("/dashboard/patients"), 1000);
        }
      } catch (error) {
        setSubmitError(
          error instanceof Error ? error.message : "Registration failed",
        );
      }
    },
    [createPatient, onSuccess, router],
  );

  const handleCancel = useCallback(() => {
    if (onCancel) {
      onCancel();
    } else {
      router.back();
    }
  }, [onCancel, router]);

  return (
    <Card className="max-w-3xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Register New Patient</CardTitle>
        </div>
        <CardDescription>
          Select a registration mode and fill in the required information.
        </CardDescription>
        <ModeSelector
          mode={mode}
          onModeChange={handleModeChange}
          disabled={isMutating}
        />
        {steps.length > 1 && (
          <StepIndicator
            steps={steps}
            currentStep={currentStep}
            progressPercent={progressPercent}
          />
        )}
      </CardHeader>

      <form onSubmit={form.handleSubmit(handleSubmit)}>
        <CardContent className="space-y-4">
          <StatusAlerts
            submitError={submitError}
            submitSuccess={submitSuccess}
          />
          <StepRenderer
            stepIndex={steps[currentStep]}
            form={form}
            mode={mode}
          />
        </CardContent>

        <CardFooter className="flex justify-between border-t pt-6">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isMutating}
          >
            Cancel
          </Button>
          <div className="flex gap-2">
            {!isFirstStep && (
              <Button
                type="button"
                variant="outline"
                onClick={handleBack}
                disabled={isMutating}
              >
                <ChevronLeft className="h-4 w-4 mr-1" /> Back
              </Button>
            )}
            {isLastStep ? (
              <Button type="submit" disabled={isMutating}>
                {isMutating && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Register Patient
              </Button>
            ) : (
              <Button type="button" onClick={handleNext}>
                Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Registration mode selector with radio-style badges
 *
 * @component
 * @param props - Current mode, change handler, disabled state
 */
function ModeSelector({
  mode,
  onModeChange,
  disabled,
}: {
  mode: RegistrationMode;
  onModeChange: (mode: RegistrationMode) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex gap-2 mt-4">
      {REGISTRATION_MODES.map((m) => (
        <button
          key={m.value}
          type="button"
          disabled={disabled}
          onClick={() => onModeChange(m.value as RegistrationMode)}
          className={`flex-1 p-3 rounded-lg border text-left transition-colors ${
            mode === m.value
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/50"
          } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
        >
          <div className="flex items-center gap-2">
            <Badge
              variant={mode === m.value ? "default" : "secondary"}
              className="text-xs"
            >
              {m.label}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">{m.description}</p>
        </button>
      ))}
    </div>
  );
}

/**
 * Step progress indicator with labels and progress bar
 *
 * @component
 * @param props - Steps array, current step index, progress percentage
 */
function StepIndicator({
  steps,
  currentStep,
  progressPercent,
}: {
  steps: number[];
  currentStep: number;
  progressPercent: number;
}) {
  return (
    <div className="mt-4 space-y-2">
      <div className="flex justify-between text-xs text-muted-foreground">
        {steps.map((stepIdx, i) => (
          <span
            key={stepIdx}
            className={i <= currentStep ? "text-primary font-medium" : ""}
          >
            {STEP_LABELS[stepIdx]}
          </span>
        ))}
      </div>
      <Progress value={progressPercent} className="h-1.5" />
    </div>
  );
}

/**
 * Renders success/error status alerts
 *
 * @component
 * @param props - Error message and success flag
 */
function StatusAlerts({
  submitError,
  submitSuccess,
}: {
  submitError: string | null;
  submitSuccess: boolean;
}) {
  return (
    <>
      {submitError && (
        <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
          <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
          <p className="text-sm text-destructive">{submitError}</p>
        </div>
      )}
      {submitSuccess && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-md">
          <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
          <p className="text-sm text-green-700">
            Patient registered successfully!
          </p>
        </div>
      )}
    </>
  );
}

/**
 * Renders the correct step component based on step index
 *
 * @component
 * @param props - Step index, form instance, registration mode
 */
function StepRenderer({
  stepIndex,
  form,
  mode,
}: {
  stepIndex: number;
  form: StepProps["form"];
  mode: RegistrationMode;
}) {
  const stepProps = { form, mode };

  switch (stepIndex) {
    case 0:
      return <RegistrationStepBasic {...stepProps} />;
    case 1:
      return <RegistrationStepMedical {...stepProps} />;
    case 2:
      return <RegistrationStepContact {...stepProps} />;
    case 3:
      return <RegistrationStepReview {...stepProps} />;
    default:
      return null;
  }
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Builds default form values based on registration mode
 *
 * @param mode - Registration mode
 * @returns Default values for the form
 */
function buildDefaults(mode: RegistrationMode): Partial<CreatePatientRequest> {
  return {
    registrationMode: mode,
    country: "India",
    primaryLanguage: "en",
    patientType: "general",
    allowWhatsApp: true,
    allowSMS: true,
    allowEmail: true,
  };
}
