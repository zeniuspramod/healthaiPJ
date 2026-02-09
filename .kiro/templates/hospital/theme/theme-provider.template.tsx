/**
 * Theme Provider Template
 * 
 * React context provider for theme management.
 * Handles theme persistence, system preference detection, and CSS variable injection.
 * 
 * Usage:
 * 1. Copy to apps/hospital/components/theme/theme-provider.tsx
 * 2. Wrap app in ThemeProvider in layout.tsx
 * 3. Use useTheme() hook in components
 */

'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  ThemeConfig,
  ThemeMode,
  FontSize,
  Density,
  DEFAULT_THEME,
  THEME_PALETTES,
  FONT_SIZES,
  DENSITY_CONFIGS,
  getRecommendedTheme,
  systemPrefersReducedMotion,
} from './theme.config';

// =============================================================================
// TYPES
// =============================================================================

interface ThemeContextValue {
  theme: ThemeConfig;
  setTheme: (theme: Partial<ThemeConfig>) => void;
  setMode: (mode: ThemeMode) => void;
  setFontSize: (size: FontSize) => void;
  setDensity: (density: Density) => void;
  toggleReducedMotion: () => void;
  resetToDefaults: () => void;
  isLoading: boolean;
}

interface ThemeProviderProps {
  children: React.ReactNode;
  userId?: string;
  initialTheme?: Partial<ThemeConfig>;
}

// =============================================================================
// CONTEXT
// =============================================================================

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

// =============================================================================
// STORAGE KEYS
// =============================================================================

const STORAGE_KEY = 'hospital-theme-preferences';

// =============================================================================
// PROVIDER COMPONENT
// =============================================================================

export function ThemeProvider({ children, userId, initialTheme }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemeConfig>(() => ({
    ...DEFAULT_THEME,
    ...initialTheme,
  }));
  const [isLoading, setIsLoading] = useState(true);

  // Load theme from localStorage or API on mount
  useEffect(() => {
    const loadTheme = async () => {
      try {
        // First, check localStorage for quick load
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as Partial<ThemeConfig>;
          setThemeState(prev => ({ ...prev, ...parsed }));
        }

        // If user is logged in, fetch from API (server is source of truth)
        if (userId) {
          const response = await fetch('/api/v1/user/preferences');
          if (response.ok) {
            const data = await response.json();
            if (data.theme) {
              setThemeState(prev => ({ ...prev, ...data.theme }));
              // Update localStorage with server data
              localStorage.setItem(STORAGE_KEY, JSON.stringify(data.theme));
            }
          }
        }

        // Apply system preferences if no stored preference
        if (!stored && !initialTheme) {
          setThemeState(prev => ({
            ...prev,
            mode: getRecommendedTheme(),
            reducedMotion: systemPrefersReducedMotion(),
          }));
        }
      } catch (error) {
        console.error('Failed to load theme preferences:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadTheme();
  }, [userId, initialTheme]);

  // Apply theme to document
  useEffect(() => {
    if (isLoading) return;

    const root = document.documentElement;
    const palette = THEME_PALETTES[theme.mode];
    const fontConfig = FONT_SIZES[theme.fontSize];
    const densityConfig = DENSITY_CONFIGS[theme.density];

    // Apply color variables
    Object.entries(palette.colors).forEach(([key, value]) => {
      const cssKey = `--${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`;
      root.style.setProperty(cssKey, value);
    });

    // Apply font size
    root.style.setProperty('--font-size-base', fontConfig.baseFontSize);
    Object.entries(fontConfig.scale).forEach(([key, value]) => {
      root.style.setProperty(`--font-size-${key}`, value);
    });

    // Apply density
    Object.entries(densityConfig.spacing).forEach(([key, value]) => {
      root.style.setProperty(`--spacing-${key}`, value);
    });
    root.style.setProperty('--padding-card', densityConfig.padding.card);
    root.style.setProperty('--padding-button', densityConfig.padding.button);
    root.style.setProperty('--padding-input', densityConfig.padding.input);
    root.style.setProperty('--border-radius', densityConfig.borderRadius);

    // Apply reduced motion
    if (theme.reducedMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }

    // Apply high contrast text
    if (theme.highContrastText) {
      root.classList.add('high-contrast-text');
    } else {
      root.classList.remove('high-contrast-text');
    }

    // Set data attribute for CSS selectors
    root.setAttribute('data-theme', theme.mode);
    root.setAttribute('data-font-size', theme.fontSize);
    root.setAttribute('data-density', theme.density);

  }, [theme, isLoading]);

  // Save theme to localStorage and API
  const saveTheme = useCallback(async (newTheme: ThemeConfig) => {
    // Save to localStorage immediately
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newTheme));

    // Save to API if user is logged in
    if (userId) {
      try {
        await fetch('/api/v1/user/preferences', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ theme: newTheme }),
        });
      } catch (error) {
        console.error('Failed to save theme preferences:', error);
      }
    }
  }, [userId]);

  // Theme setters
  const setTheme = useCallback((partial: Partial<ThemeConfig>) => {
    setThemeState(prev => {
      const newTheme = { ...prev, ...partial };
      saveTheme(newTheme);
      return newTheme;
    });
  }, [saveTheme]);

  const setMode = useCallback((mode: ThemeMode) => {
    setTheme({ mode });
  }, [setTheme]);

  const setFontSize = useCallback((fontSize: FontSize) => {
    setTheme({ fontSize });
  }, [setTheme]);

  const setDensity = useCallback((density: Density) => {
    setTheme({ density });
  }, [setTheme]);

  const toggleReducedMotion = useCallback(() => {
    setTheme({ reducedMotion: !theme.reducedMotion });
  }, [setTheme, theme.reducedMotion]);

  const resetToDefaults = useCallback(() => {
    setTheme(DEFAULT_THEME);
  }, [setTheme]);

  const value: ThemeContextValue = {
    theme,
    setTheme,
    setMode,
    setFontSize,
    setDensity,
    toggleReducedMotion,
    resetToDefaults,
    isLoading,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// =============================================================================
// HOOK
// =============================================================================

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

// =============================================================================
// UTILITY COMPONENTS
// =============================================================================

/**
 * Component to prevent flash of unstyled content
 */
export function ThemeScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `
          (function() {
            try {
              var stored = localStorage.getItem('${STORAGE_KEY}');
              if (stored) {
                var theme = JSON.parse(stored);
                document.documentElement.setAttribute('data-theme', theme.mode || 'clinical-light');
              }
            } catch (e) {}
          })();
        `,
      }}
    />
  );
}
