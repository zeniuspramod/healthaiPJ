/**
 * Theme Configuration Template
 * 
 * This template defines the theme system for the Hospital Portal.
 * Supports multiple themes with user preferences stored in database.
 * 
 * Usage:
 * 1. Copy this file to packages/services/src/hospital/theme/theme.config.ts
 * 2. Update CSS variables in globals.css
 * 3. Implement ThemeProvider in layout
 */

// =============================================================================
// THEME DEFINITIONS
// =============================================================================

export type ThemeMode = 'clinical-light' | 'clinical-dark' | 'futuristic' | 'high-contrast';
export type FontSize = 'small' | 'medium' | 'large' | 'extra-large';
export type Density = 'compact' | 'comfortable' | 'spacious';

export interface ThemeConfig {
  mode: ThemeMode;
  fontSize: FontSize;
  density: Density;
  reducedMotion: boolean;
  highContrastText: boolean;
}

export const DEFAULT_THEME: ThemeConfig = {
  mode: 'clinical-light',
  fontSize: 'medium',
  density: 'comfortable',
  reducedMotion: false,
  highContrastText: false,
};

// =============================================================================
// THEME COLOR PALETTES
// =============================================================================

export const THEME_PALETTES = {
  'clinical-light': {
    name: 'Clinical Light',
    description: 'Clean, professional look for day shifts',
    colors: {
      background: '#F8FAFC',      // slate-50
      foreground: '#1E293B',      // slate-800
      card: '#FFFFFF',
      cardForeground: '#1E293B',
      primary: '#1E40AF',         // blue-800
      primaryForeground: '#FFFFFF',
      secondary: '#F1F5F9',       // slate-100
      secondaryForeground: '#1E293B',
      accent: '#0D9488',          // teal-600
      accentForeground: '#FFFFFF',
      muted: '#F1F5F9',
      mutedForeground: '#64748B', // slate-500
      destructive: '#DC2626',     // red-600
      destructiveForeground: '#FFFFFF',
      border: '#E2E8F0',          // slate-200
      input: '#E2E8F0',
      ring: '#1E40AF',
    },
  },
  'clinical-dark': {
    name: 'Clinical Dark',
    description: 'Easy on eyes for night shifts',
    colors: {
      background: '#0F172A',      // slate-900
      foreground: '#F8FAFC',      // slate-50
      card: '#1E293B',            // slate-800
      cardForeground: '#F8FAFC',
      primary: '#3B82F6',         // blue-500
      primaryForeground: '#FFFFFF',
      secondary: '#334155',       // slate-700
      secondaryForeground: '#F8FAFC',
      accent: '#14B8A6',          // teal-500
      accentForeground: '#FFFFFF',
      muted: '#334155',
      mutedForeground: '#94A3B8', // slate-400
      destructive: '#EF4444',     // red-500
      destructiveForeground: '#FFFFFF',
      border: '#334155',
      input: '#334155',
      ring: '#3B82F6',
    },
  },
  'futuristic': {
    name: 'Futuristic',
    description: 'Modern AI-forward aesthetic',
    colors: {
      background: '#020617',      // slate-950
      foreground: '#F8FAFC',
      card: 'rgba(15, 23, 42, 0.6)', // glass effect
      cardForeground: '#F8FAFC',
      primary: '#06B6D4',         // cyan-500
      primaryForeground: '#FFFFFF',
      secondary: '#1E293B',
      secondaryForeground: '#F8FAFC',
      accent: '#8B5CF6',          // violet-500
      accentForeground: '#FFFFFF',
      muted: '#1E293B',
      mutedForeground: '#67E8F9', // cyan-300
      destructive: '#F43F5E',     // rose-500
      destructiveForeground: '#FFFFFF',
      border: 'rgba(6, 182, 212, 0.3)', // cyan glow
      input: 'rgba(6, 182, 212, 0.2)',
      ring: '#06B6D4',
    },
  },
  'high-contrast': {
    name: 'High Contrast',
    description: 'WCAG AAA accessibility compliant',
    colors: {
      background: '#000000',
      foreground: '#FFFFFF',
      card: '#000000',
      cardForeground: '#FFFFFF',
      primary: '#FACC15',         // yellow-400
      primaryForeground: '#000000',
      secondary: '#000000',
      secondaryForeground: '#FFFFFF',
      accent: '#FFFFFF',
      accentForeground: '#000000',
      muted: '#000000',
      mutedForeground: '#FACC15',
      destructive: '#EF4444',
      destructiveForeground: '#FFFFFF',
      border: '#FFFFFF',
      input: '#FFFFFF',
      ring: '#FACC15',
    },
  },
} as const;

// =============================================================================
// FONT SIZE CONFIGURATIONS
// =============================================================================

export const FONT_SIZES = {
  small: {
    name: 'Small',
    description: 'Compact text for dense information',
    baseFontSize: '14px',
    scale: {
      xs: '0.75rem',   // 10.5px
      sm: '0.8125rem', // 11.375px
      base: '0.875rem', // 12.25px
      lg: '1rem',      // 14px
      xl: '1.125rem',  // 15.75px
      '2xl': '1.25rem', // 17.5px
      '3xl': '1.5rem',  // 21px
    },
  },
  medium: {
    name: 'Medium',
    description: 'Default balanced size',
    baseFontSize: '16px',
    scale: {
      xs: '0.75rem',   // 12px
      sm: '0.875rem',  // 14px
      base: '1rem',    // 16px
      lg: '1.125rem',  // 18px
      xl: '1.25rem',   // 20px
      '2xl': '1.5rem', // 24px
      '3xl': '1.875rem', // 30px
    },
  },
  large: {
    name: 'Large',
    description: 'Improved readability',
    baseFontSize: '18px',
    scale: {
      xs: '0.875rem',  // 15.75px
      sm: '1rem',      // 18px
      base: '1.125rem', // 20.25px
      lg: '1.25rem',   // 22.5px
      xl: '1.5rem',    // 27px
      '2xl': '1.75rem', // 31.5px
      '3xl': '2.125rem', // 38.25px
    },
  },
  'extra-large': {
    name: 'Extra Large',
    description: 'Maximum readability for accessibility',
    baseFontSize: '20px',
    scale: {
      xs: '1rem',      // 20px
      sm: '1.125rem',  // 22.5px
      base: '1.25rem', // 25px
      lg: '1.5rem',    // 30px
      xl: '1.75rem',   // 35px
      '2xl': '2rem',   // 40px
      '3xl': '2.5rem', // 50px
    },
  },
} as const;

// =============================================================================
// DENSITY CONFIGURATIONS
// =============================================================================

export const DENSITY_CONFIGS = {
  compact: {
    name: 'Compact',
    description: 'More content on screen',
    spacing: {
      xs: '0.25rem',  // 4px
      sm: '0.375rem', // 6px
      md: '0.5rem',   // 8px
      lg: '0.75rem',  // 12px
      xl: '1rem',     // 16px
    },
    padding: {
      card: '0.75rem',
      button: '0.375rem 0.75rem',
      input: '0.375rem 0.5rem',
    },
    borderRadius: '0.375rem',
  },
  comfortable: {
    name: 'Comfortable',
    description: 'Balanced spacing (default)',
    spacing: {
      xs: '0.5rem',   // 8px
      sm: '0.75rem',  // 12px
      md: '1rem',     // 16px
      lg: '1.5rem',   // 24px
      xl: '2rem',     // 32px
    },
    padding: {
      card: '1rem',
      button: '0.5rem 1rem',
      input: '0.5rem 0.75rem',
    },
    borderRadius: '0.5rem',
  },
  spacious: {
    name: 'Spacious',
    description: 'Touch-friendly with more breathing room',
    spacing: {
      xs: '0.75rem',  // 12px
      sm: '1rem',     // 16px
      md: '1.5rem',   // 24px
      lg: '2rem',     // 32px
      xl: '3rem',     // 48px
    },
    padding: {
      card: '1.5rem',
      button: '0.75rem 1.5rem',
      input: '0.75rem 1rem',
    },
    borderRadius: '0.75rem',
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
  return Object.entries(palette.colors).reduce((acc, [key, value]) => {
    const cssKey = `--${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`;
    acc[cssKey] = value;
    return acc;
  }, {} as Record<string, string>);
}

/**
 * Check if system prefers dark mode
 */
export function systemPrefersDarkMode(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/**
 * Check if system prefers reduced motion
 */
export function systemPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Check if current time is night hours (8 PM - 6 AM)
 */
export function isNightHours(): boolean {
  const hour = new Date().getHours();
  return hour >= 20 || hour < 6;
}

/**
 * Get recommended theme based on system preferences and time
 */
export function getRecommendedTheme(): ThemeMode {
  if (systemPrefersDarkMode() || isNightHours()) {
    return 'clinical-dark';
  }
  return 'clinical-light';
}
