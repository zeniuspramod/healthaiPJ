import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Input, Label } from "@healthai/ui";
import { ShieldCheck, Loader2 } from "lucide-react";

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

/**
 * Validation schema for MFA token input
 * Ensures the token is exactly 6 numeric digits
 */
const mfaSchema = z.object({
  token: z
    .string()
    .length(6, "Authentication code must be 6 digits")
    .regex(/^\d+$/, "Must be numbers only"),
});

type MfaFormData = z.infer<typeof mfaSchema>;

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Props for the MfaVerifyForm component
 */
interface MfaVerifyFormProps {
  /** The identity ID of the user attempting MFA verification */
  identityId: string;
  /** Masked phone number for SMS MFA (e.g., "***-***-1234") */
  maskedPhone: string | null;
  /** MFA method being used: 'sms' or 'totp' */
  mfaMethod: string;
  /** Callback invoked when MFA verification succeeds */
  onVerifySuccess: (redirectUrl: string) => void;
  /** Callback invoked when user cancels MFA verification */
  onCancel: () => void;
}

// ============================================================================
// COMPONENT DEFINITION
// ============================================================================

/**
 * MfaVerifyForm Component
 *
 * A form component for Multi-Factor Authentication (MFA) verification.
 * Supports both SMS and TOTP (Time-based One-Time Password) authentication methods.
 *
 * Features:
 * - 6-digit numeric code input with validation
 * - Support for SMS and authenticator app methods
 * - Real-time form validation using Zod
 * - Loading states during verification
 * - Error handling and display
 * - Accessible form controls with proper labels
 * - Auto-complete support for one-time codes
 *
 * Usage:
 * ```tsx
 * <MfaVerifyForm
 *   identityId="user-123"
 *   maskedPhone="***-***-1234"
 *   mfaMethod="sms"
 *   onVerifySuccess={(url) => router.push(url)}
 *   onCancel={() => router.push('/login')}
 * />
 * ```
 *
 * @param props - Component props
 * @param props.identityId - The identity ID of the user
 * @param props.maskedPhone - Masked phone number for SMS display
 * @param props.mfaMethod - MFA method: 'sms' or 'totp'
 * @param props.onVerifySuccess - Success callback with redirect URL
 * @param props.onCancel - Cancel callback
 * @returns A form for MFA token verification
 */
export function MfaVerifyForm({
  identityId,
  maskedPhone,
  mfaMethod,
  onVerifySuccess,
  onCancel,
}: MfaVerifyFormProps) {
  // ==========================================================================
  // STATE MANAGEMENT
  // ==========================================================================

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MfaFormData>({
    resolver: zodResolver(mfaSchema),
    defaultValues: {
      token: "",
    },
  });

  // ==========================================================================
  // EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle MFA token submission
   *
   * Validates the 6-digit token and sends it to the verification API.
   * On success, invokes the onVerifySuccess callback with the redirect URL.
   * On failure, displays an error message to the user.
   *
   * @param data - Form data containing the MFA token
   */
  const onSubmit = async (data: MfaFormData) => {
    setLoading(true);
    setApiError("");

    try {
      const response = await fetch("/api/auth/mfa/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ identityId, token: data.token }),
      });

      const result = await response.json();

      if (result.success) {
        onVerifySuccess(result.redirectUrl);
      } else {
        setApiError(result.error || "MFA verification failed");
        setLoading(false);
      }
    } catch (err) {
      setApiError("An error occurred during verification.");
      setLoading(false);
    }
  };

  // ==========================================================================
  // RENDER LOGIC
  // ==========================================================================

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#FF6B35]/10 mb-4">
          <ShieldCheck className="w-6 h-6 text-[#FF6B35]" />
        </div>
        <h3 className="text-xl font-bold text-white">
          Two-Factor Authentication
        </h3>
        <p className="text-white/60 mt-1">
          {mfaMethod === "sms"
            ? `Enter the code sent to ${maskedPhone}`
            : "Enter the code from your authenticator app"}
        </p>
      </div>

      {apiError && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg flex text-sm">
          {apiError}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="token" className="text-white">
          Authentication Code
        </Label>
        <Input
          id="token"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="000000"
          className={`bg-white/5 border-white/10 text-white placeholder:text-white/40 text-center text-2xl tracking-[0.5em] h-14 focus:border-[#FF6B35] focus:ring-[#FF6B35] ${errors.token ? "border-red-500 ring-red-500" : ""}`}
          {...register("token")}
        />
        {errors.token && (
          <p className="text-sm text-red-400 mt-1">{errors.token.message}</p>
        )}
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold h-12 text-lg"
      >
        {loading ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Verifying...
          </>
        ) : (
          "Verify Identity"
        )}
      </Button>

      <button
        type="button"
        onClick={onCancel}
        className="w-full text-white/50 hover:text-white text-sm mt-4"
      >
        Start Over
      </button>
    </form>
  );
}
