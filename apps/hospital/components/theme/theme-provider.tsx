'use client'

/**
 * Theme Provider Component
 *
 * React context provider for theme management.
 * Handles theme persistence, system preference detection, and CSS variable injection.
 *
 * Requirements: 1.1, 1.6, 1.7
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react'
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
} from '@/lib/theme/theme-config'

// =============================================================================
// TYPES
// =============================================================================

interface ThemeContextValue {
  theme: ThemeConfig
  setTheme: (theme: Partial<ThemeConfig>) => void
  setMode: (mode: ThemeMode) => void
  setFontSize: (size: FontSize) => void
  setDensity: (density: Density) => void
  setReducedMotion: (enabled: boolean) => void
  toggleReducedMotion: () => void
  resetToDefaults: () => void
  saveToServer: () => Promise<boolean>
  hasUnsavedChanges: boolean
  isLoading: boolean
  isSaving: boolean
}

interface ThemeProviderProps {
  children: React.ReactNode
  userId?: string
  initialTheme?: Partial<ThemeConfig>
}

// =============================================================================
// CONTEXT
// =============================================================================

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

// =============================================================================
// STORAGE KEY
// =============================================================================

const STORAGE_KEY = 'hospital-theme-preferences'

// =============================================================================
// PROVIDER COMPONENT
// =============================================================================

export function ThemeProvider({
  children,
  userId,
  initialTheme,
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemeConfig>(() => ({
    ...DEFAULT_THEME,
    ...initialTheme,
  }))
  const [savedTheme, setSavedTheme] = useState<ThemeConfig | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [hasLoadedFromServer, setHasLoadedFromServer] = useState(false)
  
  // Use ref to always have latest userId in callbacks
  const userIdRef = useRef(userId)
  useEffect(() => {
    userIdRef.current = userId
  }, [userId])

  // Check if there are unsaved changes
  const hasUnsavedChanges = savedTheme !== null && JSON.stringify(theme) !== JSON.stringify(savedTheme)

  // Load theme from localStorage or API on mount
  useEffect(() => {
    const loadTheme = async () => {
      try {
        // First, check localStorage for quick load
        const stored = localStorage.getItem(STORAGE_KEY)
        if (stored) {
          const parsed = JSON.parse(stored) as Partial<ThemeConfig>
          const loadedTheme = { ...DEFAULT_THEME, ...parsed }
          setThemeState(loadedTheme)
          setSavedTheme(loadedTheme)
        }

        // Apply system preferences if no stored preference
        if (!stored && !initialTheme) {
          const defaultWithSystem = {
            ...DEFAULT_THEME,
            mode: getRecommendedTheme(),
            reducedMotion: systemPrefersReducedMotion(),
          }
          setThemeState(defaultWithSystem)
          setSavedTheme(defaultWithSystem)
        }
      } catch (error) {
        console.error('Failed to load theme preferences from localStorage:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadTheme()
  }, [initialTheme])

  // Load from server when userId becomes available
  useEffect(() => {
    if (!userId || hasLoadedFromServer) return

    const loadFromServer = async () => {
      try {
        const response = await fetch('/api/v1/user-preferences')
        if (response.ok) {
          const data = await response.json()
          if (data.success && data.data?.theme) {
            const serverTheme = { ...DEFAULT_THEME, ...data.data.theme }
            setThemeState(serverTheme)
            setSavedTheme(serverTheme)
            // Update localStorage with server data
            localStorage.setItem(STORAGE_KEY, JSON.stringify(serverTheme))
            setHasLoadedFromServer(true)
          }
        }
      } catch (error) {
        console.error('Failed to load theme preferences from server:', error)
      }
    }

    loadFromServer()
  }, [userId, hasLoadedFromServer])

  // Apply theme to document
  useEffect(() => {
    if (isLoading) return

    const root = document.documentElement
    const palette = THEME_PALETTES[theme.mode]
    const fontConfig = FONT_SIZES[theme.fontSize]
    const densityConfig = DENSITY_CONFIGS[theme.density]

    // Apply color variables
    Object.entries(palette.colors).forEach(([key, value]) => {
      const cssKey = `--${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`
      root.style.setProperty(cssKey, value)
    })

    // Apply font size
    root.style.setProperty('--font-size-base', fontConfig.baseFontSize)
    Object.entries(fontConfig.scale).forEach(([key, value]) => {
      root.style.setProperty(`--font-size-${key}`, value)
    })

    // Apply density
    Object.entries(densityConfig.spacing).forEach(([key, value]) => {
      root.style.setProperty(`--spacing-${key}`, value)
    })
    root.style.setProperty('--padding-card', densityConfig.padding.card)
    root.style.setProperty('--padding-button', densityConfig.padding.button)
    root.style.setProperty('--padding-input', densityConfig.padding.input)
    root.style.setProperty('--border-radius', densityConfig.borderRadius)

    // Apply reduced motion
    if (theme.reducedMotion) {
      root.classList.add('reduce-motion')
    } else {
      root.classList.remove('reduce-motion')
    }

    // Apply high contrast text
    if (theme.highContrastText) {
      root.classList.add('high-contrast-text')
    } else {
      root.classList.remove('high-contrast-text')
    }

    // Set data attributes for CSS selectors
    root.setAttribute('data-theme', theme.mode)
    root.setAttribute('data-font-size', theme.fontSize)
    root.setAttribute('data-density', theme.density)
  }, [theme, isLoading])

  // Save theme to localStorage only (for instant preview)
  const saveToLocalStorage = useCallback((newTheme: ThemeConfig) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newTheme))
  }, [])

  // Save theme to server (called explicitly by Save button)
  const saveToServer = useCallback(async (): Promise<boolean> => {
    const currentUserId = userIdRef.current
    if (!currentUserId) {
      // No user logged in, just mark as saved
      setSavedTheme(theme)
      return true
    }

    setIsSaving(true)
    try {
      const response = await fetch('/api/v1/user-preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme }),
      })
      
      if (response.ok) {
        setSavedTheme(theme)
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to save theme preferences:', error)
      return false
    } finally {
      setIsSaving(false)
    }
  }, [theme])

  // Theme setters - only save to localStorage for instant preview
  const setTheme = useCallback(
    (partial: Partial<ThemeConfig>) => {
      setThemeState((prev) => {
        const newTheme = { ...prev, ...partial }
        saveToLocalStorage(newTheme)
        return newTheme
      })
    },
    [saveToLocalStorage]
  )

  const setMode = useCallback(
    (mode: ThemeMode) => {
      setTheme({ mode })
    },
    [setTheme]
  )

  const setFontSize = useCallback(
    (fontSize: FontSize) => {
      setTheme({ fontSize })
    },
    [setTheme]
  )

  const setDensity = useCallback(
    (density: Density) => {
      setTheme({ density })
    },
    [setTheme]
  )

  const setReducedMotion = useCallback(
    (reducedMotion: boolean) => {
      setTheme({ reducedMotion })
    },
    [setTheme]
  )

  const toggleReducedMotion = useCallback(() => {
    setTheme({ reducedMotion: !theme.reducedMotion })
  }, [setTheme, theme.reducedMotion])

  const resetToDefaults = useCallback(() => {
    setTheme(DEFAULT_THEME)
  }, [setTheme])

  const value: ThemeContextValue = {
    theme,
    setTheme,
    setMode,
    setFontSize,
    setDensity,
    setReducedMotion,
    toggleReducedMotion,
    resetToDefaults,
    saveToServer,
    hasUnsavedChanges,
    isLoading,
    isSaving,
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// =============================================================================
// HOOK
// =============================================================================

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

// =============================================================================
// UTILITY COMPONENTS
// =============================================================================

/**
 * Script to prevent flash of unstyled content
 * Include in <head> of document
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
  )
}
