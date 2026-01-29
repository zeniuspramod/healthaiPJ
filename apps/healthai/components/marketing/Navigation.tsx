/**
 * Navigation Component
 *
 * MANDATORY: Follows @healthai/ui component template
 */

"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
// MANDATORY: Import UI components from shared package
import { Button } from "@healthai/ui";
// MANDATORY: Import icons from lucide-react
import { Menu, X } from "lucide-react";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 */
interface NavigationProps {
  transparent?: boolean;
  sticky?: boolean;
}

/**
 * Navigation link interface
 */
interface NavLink {
  label: string;
  href: string;
}

/**
 * Navigation links configuration
 */
const navLinks: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Features", href: "/features" },
  { label: "Pricing", href: "/pricing" },
  { label: "About", href: "/about" },
  { label: "Resources", href: "/resources" },
  { label: "Contact", href: "/contact" },
];

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * Navigation Component
 *
 * Purpose: Main navigation header with responsive mobile menu
 *
 * Features:
 * - Responsive design (desktop and mobile)
 * - Mobile hamburger menu
 * - Sticky header option
 * - Transparent background option
 * - Sign In button
 *
 * Usage:
 * ```tsx
 * <Navigation sticky={true} transparent={false} />
 * ```
 */

export function Navigation({
  transparent = false,
  sticky = true,
}: NavigationProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================

  // UI state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================

  /**
   * Handle mobile menu toggle
   */
  const handleMenuToggle = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  /**
   * Handle mobile menu close
   */
  const handleMenuClose = () => {
    setMobileMenuOpen(false);
  };

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================

  /**
   * Generate header CSS classes
   */
  const headerClasses = `
    border-b border-white/10 backdrop-blur-sm
    ${transparent ? "bg-transparent" : "bg-white/5"}
    ${sticky ? "sticky top-0 z-50" : ""}
  `.trim();

  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================

  return (
    <header className={headerClasses}>
      <div className="container mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <div className="bg-white px-3 py-1.5 rounded-lg shadow-md">
              <Image
                src="/zenius-logo.png"
                alt="Zenius IT Services"
                width={120}
                height={40}
                className="h-8 w-auto"
                priority
              />
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-white/80 hover:text-white transition-colors font-medium"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* CTA Buttons */}
          <div className="hidden md:flex gap-4">
            <Link href="/login">
              <Button className="bg-white text-[#1E3A5F] hover:bg-white/90 font-medium">
                Sign In
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-white p-2 hover:bg-white/10 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            onClick={handleMenuToggle}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4 border-t border-white/10 pt-4 animate-in slide-in-from-top-2 duration-200">
            <nav className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-white/80 hover:text-white hover:bg-white/10 transition-colors font-medium py-3 px-4 rounded-lg min-h-[44px] flex items-center"
                  onClick={handleMenuClose}
                >
                  {link.label}
                </Link>
              ))}
              <Link href="/login" onClick={handleMenuClose} className="mt-2">
                <Button className="bg-white text-[#1E3A5F] hover:bg-white/90 font-medium w-full min-h-[48px]">
                  Sign In
                </Button>
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default Navigation;
