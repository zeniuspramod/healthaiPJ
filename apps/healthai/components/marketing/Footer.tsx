/**
 * Footer Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

"use client";

import { useState } from "react";
import Link from "next/link";
// MANDATORY: Import UI components from shared package
import { Button, Input } from "@healthai/ui";
// MANDATORY: Import icons from lucide-react
import {
  Facebook,
  Twitter,
  Linkedin,
  Youtube,
  Mail,
  Loader2,
} from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Footer section interface
 */
interface FooterSection {
  title: string;
  links: FooterLink[];
}

/**
 * Footer link interface
 */
interface FooterLink {
  label: string;
  href: string;
  external?: boolean;
}

/**
 * Footer sections configuration
 */

const footerSections: FooterSection[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/features" },
      { label: "Pricing", href: "/pricing" },
      { label: "Demo", href: "/contact" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Blog", href: "/resources#blog" },
      { label: "Case Studies", href: "/resources#case-studies" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
];

const socialLinks = [
  { platform: "LinkedIn", icon: Linkedin, url: "#" },
  { platform: "Twitter", icon: Twitter, url: "#" },
  { platform: "Facebook", icon: Facebook, url: "#" },
  { platform: "YouTube", icon: Youtube, url: "#" },
];

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * Footer Component
 *
 * Purpose: Site-wide footer with links and company information
 *
 * Features:
 * - Multiple link sections (Product, Company, Resources, Legal)
 * - Social media links
 * - Newsletter subscription form
 * - Company information
 * - Responsive design
 *
 * Usage:
 * ```tsx
 * <Footer />
 * ```
 */
export function Footer() {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // Newsletter form state
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState("");

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle newsletter subscription
   */
  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Reset status
    setSubmitStatus("idle");
    setErrorMessage("");

    // Validate email
    if (!email || !email.includes("@")) {
      setSubmitStatus("error");
      setErrorMessage("Please enter a valid email address");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to subscribe");
      }

      setSubmitStatus("success");
      setEmail("");

      // Reset success message after 5 seconds
      setTimeout(() => {
        setSubmitStatus("idle");
      }, 5000);
    } catch (error) {
      setSubmitStatus("error");
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to subscribe. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================
  return (
    <footer className="border-t border-white/10 mt-24 bg-[#1E3A5F]/50">
      <div className="container mx-auto px-4 py-12">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-8 mb-8">
          {/* Company Info & Newsletter */}
          <div className="lg:col-span-2 sm:col-span-2">
            <h3 className="text-white font-bold text-lg mb-4">HealthAI</h3>
            <p className="text-white/60 text-sm mb-4">
              AI-powered unified care platform for healthcare organizations.
            </p>

            {/* Newsletter Subscription Form */}
            <div className="mb-6">
              <h4 className="text-white font-semibold text-sm mb-3">
                Subscribe to our newsletter
              </h4>
              <form onSubmit={handleNewsletterSubmit} className="space-y-2">
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isSubmitting}
                    className="flex-1 bg-white/10 border-white/20 text-white placeholder:text-white/40 min-h-[44px]"
                  />
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-[#FF6B35] hover:bg-[#E55A2B] text-white min-h-[44px] min-w-[44px] sm:w-auto"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Mail className="h-4 w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Subscribe</span>
                      </>
                    )}
                  </Button>
                </div>
                {submitStatus === "success" && (
                  <p className="text-[#4ECDC4] text-xs">
                    ✓ Successfully subscribed! Check your email for
                    confirmation.
                  </p>
                )}
                {submitStatus === "error" && (
                  <p className="text-red-400 text-xs">{errorMessage}</p>
                )}
              </form>
            </div>

            {/* Social Media Links */}
            <div className="flex gap-4">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.platform}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white/60 hover:text-white transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-white/10 rounded-lg"
                    aria-label={social.platform}
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Footer Sections */}
          {footerSections.map((section) => (
            <div key={section.title} className="min-w-0">
              <h4 className="text-white font-semibold mb-4">{section.title}</h4>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.href}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-white/60 hover:text-white transition-colors text-sm inline-block py-1 hover:underline"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-white/60 hover:text-white transition-colors text-sm inline-block py-1 hover:underline"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/10 pt-8 text-center">
          <p className="text-white/50 text-sm">
            © {new Date().getFullYear()} Zenius IT Services. All rights
            reserved.
          </p>
          <p className="text-white/40 text-xs mt-2">
            Powered by HealthAI Platform
          </p>
        </div>
      </div>
    </footer>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default Footer;
