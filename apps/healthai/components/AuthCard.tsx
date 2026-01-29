import { cn } from "@healthai/ui/src/lib/utils";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Props for the AuthCard component
 */
interface AuthCardProps {
  /** Content to be rendered inside the card */
  children: React.ReactNode;
  /** Optional additional CSS classes to apply to the card */
  className?: string;
}

// ============================================================================
// COMPONENT DEFINITION
// ============================================================================

/**
 * AuthCard Component
 *
 * A styled card container for authentication forms with a glassmorphism effect.
 * Provides a consistent visual wrapper for login, MFA, password reset, and other
 * authentication-related UI elements.
 *
 * Features:
 * - Glassmorphism design with backdrop blur
 * - Responsive width with max-width constraint
 * - Semi-transparent background with border
 * - Rounded corners and shadow effects
 * - Customizable via className prop
 *
 * Usage:
 * ```tsx
 * <AuthCard>
 *   <h2>Login</h2>
 *   <LoginForm />
 * </AuthCard>
 * ```
 *
 * @param props - Component props
 * @param props.children - Content to be rendered inside the card
 * @param props.className - Optional additional CSS classes
 * @returns A styled card container with glassmorphism effect
 */
export function AuthCard({ children, className }: AuthCardProps) {
  return (
    <div
      className={cn(
        "w-full max-w-md bg-white/10 backdrop-blur-md border border-white/20 p-8 rounded-2xl shadow-2xl",
        className,
      )}
    >
      {children}
    </div>
  );
}
