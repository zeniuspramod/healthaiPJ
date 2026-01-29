"use client";

import { useState } from "react";
import { X, Download, Loader2 } from "lucide-react";
import { Button } from "@healthai/ui";
import { z } from "zod";
import { trackResourceDownload, getStoredUTMParams } from "@/lib/analytics";

interface DownloadGateModalProps {
  isOpen: boolean;
  onClose: () => void;
  resourceId: string;
  resourceTitle: string;
  downloadUrl: string;
}

const downloadFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
});

type DownloadFormData = z.infer<typeof downloadFormSchema>;

export function DownloadGateModal({
  isOpen,
  onClose,
  resourceId,
  resourceTitle,
  downloadUrl,
}: DownloadGateModalProps) {
  const [formData, setFormData] = useState<DownloadFormData>({
    name: "",
    email: "",
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof DownloadFormData, string>>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleChange = (field: keyof DownloadFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSubmitError(null);

    // Validate form data
    const validation = downloadFormSchema.safeParse(formData);
    if (!validation.success) {
      const fieldErrors: Partial<Record<keyof DownloadFormData, string>> = {};
      validation.error.errors.forEach((error) => {
        const field = error.path[0] as keyof DownloadFormData;
        fieldErrors[field] = error.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      // Get UTM parameters for attribution
      const utmParams = getStoredUTMParams();

      // Submit to download API
      const response = await fetch("/api/resources/download", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          resourceId,
          resourceTitle,
          email: formData.email,
          name: formData.name,
          downloadUrl,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to process download");
      }

      // Success - trigger download
      setIsSuccess(true);

      // Track resource download as conversion
      trackResourceDownload(
        resourceTitle,
        "resource", // resource type
        {
          resource_id: resourceId,
          email: formData.email,
          name: formData.name,
          ...utmParams,
        },
      );

      // Trigger download in new tab
      window.open(data.downloadUrl, "_blank");

      // Close modal after short delay
      setTimeout(() => {
        onClose();
        // Reset form state
        setFormData({ name: "", email: "" });
        setIsSuccess(false);
      }, 2000);
    } catch (error) {
      console.error("Download error:", error);
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Failed to process download. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
      // Reset form state
      setTimeout(() => {
        setFormData({ name: "", email: "" });
        setErrors({});
        setSubmitError(null);
        setIsSuccess(false);
      }, 300);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-[#1E3A5F] border border-white/20 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#FF6B35] to-[#4ECDC4] p-6 relative">
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-3 rounded-lg">
              <Download className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">
                Download Resource
              </h2>
              <p className="text-white/80 text-sm">Get instant access</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {isSuccess ? (
            <div className="text-center py-8">
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-6 mb-4">
                <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Download className="w-8 h-8 text-green-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  Download Started!
                </h3>
                <p className="text-white/70">
                  Your download should begin shortly. Check your email for the
                  download link.
                </p>
              </div>
            </div>
          ) : (
            <>
              <p className="text-white/70 mb-6">
                Enter your details below to download{" "}
                <strong className="text-white">{resourceTitle}</strong>
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Name Field */}
                <div>
                  <label
                    htmlFor="name"
                    className="block text-white font-medium mb-2"
                  >
                    Name <span className="text-[#FF6B35]">*</span>
                  </label>
                  <input
                    id="name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    className={`w-full bg-white/10 backdrop-blur-sm border ${
                      errors.name ? "border-red-400" : "border-white/20"
                    } rounded-lg px-4 py-3 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#FF6B35] focus:border-transparent`}
                    placeholder="Your full name"
                    disabled={isSubmitting}
                  />
                  {errors.name && (
                    <p className="text-red-400 text-sm mt-1 flex items-center gap-1">
                      <span>⚠</span> {errors.name}
                    </p>
                  )}
                </div>

                {/* Email Field */}
                <div>
                  <label
                    htmlFor="email"
                    className="block text-white font-medium mb-2"
                  >
                    Email <span className="text-[#FF6B35]">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    className={`w-full bg-white/10 backdrop-blur-sm border ${
                      errors.email ? "border-red-400" : "border-white/20"
                    } rounded-lg px-4 py-3 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#FF6B35] focus:border-transparent`}
                    placeholder="your.email@example.com"
                    disabled={isSubmitting}
                  />
                  {errors.email && (
                    <p className="text-red-400 text-sm mt-1 flex items-center gap-1">
                      <span>⚠</span> {errors.email}
                    </p>
                  )}
                </div>

                {/* Submit Error */}
                {submitError && (
                  <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                    <p className="text-red-400 text-sm">{submitError}</p>
                  </div>
                )}

                {/* Privacy Notice */}
                <p className="text-white/50 text-xs">
                  By downloading, you agree to receive occasional emails from
                  HealthAI. You can unsubscribe at any time.
                </p>

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[#FF6B35] hover:bg-[#E55A2B] text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Download className="w-5 h-5" />
                      Download Now
                    </>
                  )}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
