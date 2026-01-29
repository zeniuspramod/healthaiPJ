/**
 * Lead Capture Form Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
// MANDATORY: Import UI components from shared package
import { Button } from "@healthai/ui";
// MANDATORY: Import icons from lucide-react
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";
// Import analytics tracking
import {
  trackFormSubmit,
  trackFormError,
  getStoredUTMParams,
} from "@/lib/analytics";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface LeadCaptureFormProps {
  variant: "demo" | "contact" | "newsletter" | "download";
  title?: string;
  description?: string;
  onSuccess?: () => void;
}

/**
 * Form data validation schema
 */
const leadFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  organizationType: z
    .enum([
      "hospital",
      "clinic",
      "diagnostic_center",
      "specialty_practice",
      "other",
    ])
    .optional(),
  organizationName: z.string().optional(),
  message: z.string().optional(),
});

/**
 * Form data type
 */
type LeadFormData = z.infer<typeof leadFormSchema>;

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * LeadCaptureForm Component
 *
 * Purpose: Capture lead information from potential customers
 *
 * Features:
 * - Form validation with Zod
 * - Multiple variants (demo, contact, newsletter, download)
 * - Loading states
 * - Success/error messages
 * - Rate limiting integration
 *
 * Usage:
 * ```tsx
 * <LeadCaptureForm
 *   variant="demo"
 *   title="Request a Demo"
 *   onSuccess={() => console.log('Lead captured!')}
 * />
 * ```
 */

export function LeadCaptureForm({
  variant,
  title,
  description,
  onSuccess,
}: LeadCaptureFormProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState("");

  // Honeypot field for bot protection (hidden from users)
  const [honeypot, setHoneypot] = useState("");

  // Form state
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<LeadFormData>({
    resolver: zodResolver(leadFormSchema),
  });

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle form submission
   *
   * @param data - Validated form data
   */
  const onSubmit = async (data: LeadFormData) => {
    try {
      // Bot protection: Check honeypot field
      if (honeypot) {
        console.warn("Bot detected via honeypot field");
        setErrorMessage("Invalid submission detected");
        setSubmitStatus("error");

        // Track form error
        trackFormError(`lead_capture_${variant}`, "honeypot", "Bot detected", {
          variant,
        });
        return;
      }

      setIsSubmitting(true);
      setSubmitStatus("idle");
      setErrorMessage("");

      // Get UTM parameters for attribution
      const utmParams = getStoredUTMParams();

      // API call
      const response = await fetch("/api/leads/capture", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          source: variant,
          utmParams,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to submit form");
      }

      // Success handling
      setSubmitStatus("success");
      reset();
      setHoneypot(""); // Reset honeypot

      // Track successful form submission as conversion
      trackFormSubmit(
        `lead_capture_${variant}`,
        window.location.pathname,
        true,
        {
          variant,
          organization_type: data.organizationType,
          has_phone: !!data.phone,
          has_message: !!data.message,
          ...utmParams,
        },
      );

      onSuccess?.();
    } catch (error) {
      // Error handling
      const message =
        error instanceof Error ? error.message : "An error occurred";
      setErrorMessage(message);
      setSubmitStatus("error");
      console.error("LeadCaptureForm error:", error);

      // Track form submission failure
      trackFormSubmit(
        `lead_capture_${variant}`,
        window.location.pathname,
        false,
        {
          variant,
          error_message: message,
        },
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Determine if full form should be shown
   */
  const showFullForm = variant === "demo" || variant === "contact";

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8">
      {title && <h3 className="text-2xl font-bold text-white mb-2">{title}</h3>}
      {description && <p className="text-white/70 mb-6">{description}</p>}

      {submitStatus === "success" ? (
        <div className="text-center py-8">
          <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
          <h4 className="text-xl font-semibold text-white mb-2">Thank You!</h4>
          <p className="text-white/70">
            We've received your information and will get back to you shortly.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Honeypot field - hidden from users, catches bots */}
          <div
            style={{ position: "absolute", left: "-9999px" }}
            aria-hidden="true"
          >
            <label htmlFor="website">Website (leave blank)</label>
            <input
              id="website"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {/* Name */}
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-white mb-2"
            >
              Name *
            </label>
            <input
              id="name"
              type="text"
              {...register("name")}
              className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
              placeholder="Your full name"
            />
            {errors.name && (
              <p className="text-red-400 text-sm mt-1 flex items-center gap-1">
                <AlertCircle className="h-4 w-4" />
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-white mb-2"
            >
              Email *
            </label>
            <input
              id="email"
              type="email"
              {...register("email")}
              className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
              placeholder="your.email@example.com"
            />
            {errors.email && (
              <p className="text-red-400 text-sm mt-1 flex items-center gap-1">
                <AlertCircle className="h-4 w-4" />
                {errors.email.message}
              </p>
            )}
          </div>

          {showFullForm && (
            <>
              {/* Phone */}
              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-white mb-2"
                >
                  Phone
                </label>
                <input
                  id="phone"
                  type="tel"
                  {...register("phone")}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
                  placeholder="+1 (555) 000-0000"
                />
              </div>

              {/* Organization Type */}
              <div>
                <label
                  htmlFor="organizationType"
                  className="block text-sm font-medium text-white mb-2"
                >
                  Organization Type
                </label>
                <select
                  id="organizationType"
                  {...register("organizationType")}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35] [&>option]:bg-[#1E3A5F] [&>option]:text-white"
                  style={{
                    colorScheme: "dark",
                  }}
                >
                  <option value="" className="bg-[#1E3A5F] text-white">
                    Select type
                  </option>
                  <option value="hospital" className="bg-[#1E3A5F] text-white">
                    Hospital
                  </option>
                  <option value="clinic" className="bg-[#1E3A5F] text-white">
                    Clinic
                  </option>
                  <option
                    value="diagnostic_center"
                    className="bg-[#1E3A5F] text-white"
                  >
                    Diagnostic Center
                  </option>
                  <option
                    value="specialty_practice"
                    className="bg-[#1E3A5F] text-white"
                  >
                    Specialty Practice
                  </option>
                  <option value="other" className="bg-[#1E3A5F] text-white">
                    Other
                  </option>
                </select>
              </div>

              {/* Organization Name */}
              <div>
                <label
                  htmlFor="organizationName"
                  className="block text-sm font-medium text-white mb-2"
                >
                  Organization Name
                </label>
                <input
                  id="organizationName"
                  type="text"
                  {...register("organizationName")}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
                  placeholder="Your organization"
                />
              </div>

              {/* Message */}
              <div>
                <label
                  htmlFor="message"
                  className="block text-sm font-medium text-white mb-2"
                >
                  Message
                </label>
                <textarea
                  id="message"
                  {...register("message")}
                  rows={4}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
                  placeholder="Tell us about your needs..."
                />
              </div>
            </>
          )}

          {/* Error Message */}
          {submitStatus === "error" && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-start gap-2">
              <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-red-400 text-sm">{errorMessage}</p>
            </div>
          )}

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              "Submit"
            )}
          </Button>
        </form>
      )}
    </div>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default LeadCaptureForm;
