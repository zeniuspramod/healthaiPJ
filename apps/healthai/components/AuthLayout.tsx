import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { AuthFeatureGrid } from "./AuthFeatureGrid";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Props for the AuthLayout component
 */
interface AuthLayoutProps {
  /** Content to be rendered in the main authentication area (typically a form) */
  children: React.ReactNode;
}

// ============================================================================
// COMPONENT DEFINITION
// ============================================================================

/**
 * AuthLayout Component
 *
 * A full-page layout wrapper for authentication pages (login, MFA, password reset, etc.).
 * Provides a consistent branded experience with header, footer, and a two-column layout
 * that displays feature information alongside the authentication form.
 *
 * Features:
 * - Branded header with logo and navigation
 * - Two-column responsive layout (features + form)
 * - Feature grid on desktop (hidden on mobile)
 * - Gradient background with healthcare theme
 * - Footer with copyright information
 * - Responsive design with mobile-first approach
 *
 * Layout Structure:
 * - Header: Logo, title, and back navigation
 * - Main: Two-column grid (features left, form right)
 * - Footer: Copyright and branding
 *
 * Usage:
 * ```tsx
 * <AuthLayout>
 *   <AuthCard>
 *     <LoginForm />
 *   </AuthCard>
 * </AuthLayout>
 * ```
 *
 * @param props - Component props
 * @param props.children - Authentication form or content to display
 * @returns A full-page authentication layout
 */
export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm bg-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link
              href="/"
              className="flex items-center gap-2 text-white hover:text-white/80 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
              <div className="flex items-center gap-2">
                <div className="bg-white px-2 py-1.5 rounded-lg shadow-sm">
                  <Image
                    src="/zenius-logo.png"
                    alt="Zenius Logo"
                    width={80}
                    height={27}
                    className="h-6 w-auto"
                  />
                </div>
                <span className="text-xl font-bold">HealthAI Auth Gateway</span>
              </div>
            </Link>
            <div className="text-sm text-white/60 hidden sm:block">
              Unified Access • Enterprise Security
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left side - Welcome content (Features) */}
          <div className="hidden lg:block">
            <AuthFeatureGrid />
          </div>

          {/* Right side - Form Card */}
          <div className="flex justify-center">{children}</div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-white/10 mt-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center text-sm text-white/50">
          <p>© 2026 Zenius HealthAI. Secure Unified Access.</p>
        </div>
      </footer>
    </div>
  );
}
