/**
 * Theme Configuration for Hospital Portal
 *
 * Defines the theme system including modes, font sizes, and density options.
 * Supports multiple themes with user preferences stored in database.
 *
 * Requirements: 1.2, 1.10
 */

// =============================================================================
// THEME TYPE DEFINITIONS
// =============================================================================

export type ThemeMode =
  | "clinical-light"
  | "clinical-dark"
  | "futuristic"
  | "high-contrast"
  | "zenius";

export type FontSize = "small" | "medium" | "large" | "extra-large";

export type Density = "compact" | "comfortable" | "spacious";

export interface ThemeConfig {
  mode: ThemeMode;
  fontSize: FontSize;
  density: Density;
  reducedMotion: boolean;
  highContrastText: boolean;
}

export const DEFAULT_THEME: ThemeConfig = {
  mode: "clinical-light",
  fontSize: "medium",
  density: "comfortable",
  reducedMotion: false,
  highContrastText: false,
};

// =============================================================================
// THEME COLOR PALETTES
// =============================================================================

export const THEME_PALETTES = {
  "clinical-light": {
    name: "Clinical Light",
    description: "Clean, professional look for day shifts",
    colors: {
      background: "#F8FAFC",
      foreground: "#1E293B",
      card: "#FFFFFF",
      cardForeground: "#1E293B",
      popover: "#FFFFFF",
      popoverForeground: "#1E293B",
      primary: "#1E40AF",
      primaryForeground: "#FFFFFF",
      secondary: "#F1F5F9",
      secondaryForeground: "#1E293B",
      accent: "#0D9488",
      accentForeground: "#FFFFFF",
      muted: "#F1F5F9",
      mutedForeground: "#64748B",
      destructive: "#DC2626",
      destructiveForeground: "#FFFFFF",
      border: "#E2E8F0",
      input: "#E2E8F0",
      ring: "#1E40AF",
    },
  },
  "clinical-dark": {
    name: "Clinical Dark",
    description: "Easy on eyes for night shifts",
    colors: {
      background: "#0F172A",
      foreground: "#F8FAFC",
      card: "#1E293B",
      cardForeground: "#F8FAFC",
      popover: "#1E293B",
      popoverForeground: "#F8FAFC",
      primary: "#3B82F6",
      primaryForeground: "#FFFFFF",
      secondary: "#334155",
      secondaryForeground: "#F8FAFC",
      accent: "#14B8A6",
      accentForeground: "#FFFFFF",
      muted: "#334155",
      mutedForeground: "#94A3B8",
      destructive: "#EF4444",
      destructiveForeground: "#FFFFFF",
      border: "#334155",
      input: "#334155",
      ring: "#3B82F6",
    },
  },
  futuristic: {
    name: "Futuristic",
    description: "Modern AI-forward aesthetic",
    colors: {
      background: "#020617",
      foreground: "#F8FAFC",
      card: "rgba(15, 23, 42, 0.6)",
      cardForeground: "#F8FAFC",
      popover: "#0F172A",
      popoverForeground: "#F8FAFC",
      primary: "#06B6D4",
      primaryForeground: "#FFFFFF",
      secondary: "#1E293B",
      secondaryForeground: "#F8FAFC",
      accent: "#8B5CF6",
      accentForeground: "#FFFFFF",
      muted: "#1E293B",
      mutedForeground: "#67E8F9",
      destructive: "#F43F5E",
      destructiveForeground: "#FFFFFF",
      border: "rgba(6, 182, 212, 0.3)",
      input: "rgba(6, 182, 212, 0.2)",
      ring: "#06B6D4",
    },
  },
  "high-contrast": {
    name: "High Contrast",
    description: "WCAG AAA accessibility compliant",
    colors: {
      background: "#000000",
      foreground: "#FFFFFF",
      card: "#000000",
      cardForeground: "#FFFFFF",
      popover: "#000000",
      popoverForeground: "#FFFFFF",
      primary: "#FACC15",
      primaryForeground: "#000000",
      secondary: "#000000",
      secondaryForeground: "#FFFFFF",
      accent: "#FFFFFF",
      accentForeground: "#000000",
      muted: "#000000",
      mutedForeground: "#FACC15",
      destructive: "#EF4444",
      destructiveForeground: "#FFFFFF",
      border: "#FFFFFF",
      input: "#FFFFFF",
      ring: "#FACC15",
    },
  },
  zenius: {
    name: "Zenius",
    description: "Diagnostic center branded theme with orange/teal colors",
    colors: {
      background: "#F9FAFB",
      foreground: "#1F2937",
      card: "#FFFFFF",
      cardForeground: "#1F2937",
      popover: "#FFFFFF",
      popoverForeground: "#1F2937",
      primary: "#EA580C",
      primaryForeground: "#FFFFFF",
      secondary: "#FFF7ED",
      secondaryForeground: "#1F2937",
      accent: "#0D9488",
      accentForeground: "#FFFFFF",
      muted: "#F3F4F6",
      mutedForeground: "#6B7280",
      destructive: "#DC2626",
      destructiveForeground: "#FFFFFF",
      border: "#E5E7EB",
      input: "#E5E7EB",
      ring: "#EA580C",
    },
  },
} as const;

// =============================================================================
// FONT SIZE CONFIGURATIONS
// =============================================================================

export const FONT_SIZES = {
  small: {
    name: "Small",
    description: "Compact text for dense information",
    baseFontSize: "14px",
    scale: {
      xs: "0.75rem",
      sm: "0.8125rem",
      base: "0.875rem",
      lg: "1rem",
      xl: "1.125rem",
      "2xl": "1.25rem",
      "3xl": "1.5rem",
    },
  },
  medium: {
    name: "Medium",
    description: "Default balanced size",
    baseFontSize: "16px",
    scale: {
      xs: "0.75rem",
      sm: "0.875rem",
      base: "1rem",
      lg: "1.125rem",
      xl: "1.25rem",
      "2xl": "1.5rem",
      "3xl": "1.875rem",
    },
  },
  large: {
    name: "Large",
    description: "Improved readability",
    baseFontSize: "18px",
    scale: {
      xs: "0.875rem",
      sm: "1rem",
      base: "1.125rem",
      lg: "1.25rem",
      xl: "1.5rem",
      "2xl": "1.75rem",
      "3xl": "2.125rem",
    },
  },
  "extra-large": {
    name: "Extra Large",
    description: "Maximum readability for accessibility",
    baseFontSize: "20px",
    scale: {
      xs: "1rem",
      sm: "1.125rem",
      base: "1.25rem",
      lg: "1.5rem",
      xl: "1.75rem",
      "2xl": "2rem",
      "3xl": "2.5rem",
    },
  },
} as const;

// =============================================================================
// DENSITY CONFIGURATIONS
// =============================================================================

export const DENSITY_CONFIGS = {
  compact: {
    name: "Compact",
    description: "More content on screen",
    spacing: {
      xs: "0.25rem",
      sm: "0.375rem",
      md: "0.5rem",
      lg: "0.75rem",
      xl: "1rem",
    },
    padding: {
      card: "0.75rem",
      button: "0.375rem 0.75rem",
      input: "0.375rem 0.5rem",
    },
    borderRadius: "0.375rem",
  },
  comfortable: {
    name: "Comfortable",
    description: "Balanced spacing (default)",
    spacing: {
      xs: "0.5rem",
      sm: "0.75rem",
      md: "1rem",
      lg: "1.5rem",
      xl: "2rem",
    },
    padding: {
      card: "1rem",
      button: "0.5rem 1rem",
      input: "0.5rem 0.75rem",
    },
    borderRadius: "0.5rem",
  },
  spacious: {
    name: "Spacious",
    description: "Touch-friendly with more breathing room",
    spacing: {
      xs: "0.75rem",
      sm: "1rem",
      md: "1.5rem",
      lg: "2rem",
      xl: "3rem",
    },
    padding: {
      card: "1.5rem",
      button: "0.75rem 1.5rem",
      input: "0.75rem 1rem",
    },
    borderRadius: "0.75rem",
  },
} as const;

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Get CSS variables for a theme
 */
export function getThemeCSSVariables(mode: ThemeMode): Record<string, string> {
  const palette = THEME_PALETTES[mode];
  return Object.entries(palette.colors).reduce(
    (acc, [key, value]) => {
      const cssKey = `--${key.replace(/([A-Z])/g, "-$1").toLowerCase()}`;
      acc[cssKey] = value;
      return acc;
    },
    {} as Record<string, string>,
  );
}

/**
 * Check if system prefers dark mode
 */
export function systemPrefersDarkMode(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * Check if system prefers reduced motion
 */
export function systemPrefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Check if current time is night hours (8 PM - 6 AM)
 * Requirements: 1.9
 */
export function isNightHours(): boolean {
  const hour = new Date().getHours();
  return hour >= 20 || hour < 6;
}

/**
 * Get recommended theme based on system preferences and time
 * Requirements: 1.9
 */
export function getRecommendedTheme(): ThemeMode {
  if (systemPrefersDarkMode() || isNightHours()) {
    return "clinical-dark";
  }
  return "clinical-light";
}
