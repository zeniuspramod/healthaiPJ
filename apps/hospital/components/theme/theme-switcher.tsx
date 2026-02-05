'use client'

/**
 * Theme Switcher Component
 *
 * UI component for users to change theme mode, font size, and density.
 * Can be used in settings page or as a dropdown in header.
 *
 * Requirements: 1.2, 1.3, 1.4, 1.5
 */

import React from 'react'
import { useTheme } from './theme-provider'
import {
  ThemeMode,
  FontSize,
  Density,
  THEME_PALETTES,
  FONT_SIZES,
  DENSITY_CONFIGS,
} from '@/lib/theme/theme-config'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  RadioGroup,
  RadioGroupItem,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@healthai/ui'
import { Sun, Moon, Sparkles, Eye, Palette, Type, RotateCcw, Check } from 'lucide-react'

// =============================================================================
// THEME MODE ICONS
// =============================================================================

const THEME_ICONS: Record<ThemeMode, React.ReactNode> = {
  'clinical-light': <Sun className="h-4 w-4" />,
  'clinical-dark': <Moon className="h-4 w-4" />,
  futuristic: <Sparkles className="h-4 w-4" />,
  'high-contrast': <Eye className="h-4 w-4" />,
  zenius: <Palette className="h-4 w-4" />,
}

// =============================================================================
// FULL SETTINGS PANEL
// =============================================================================

export function ThemeSettings() {
  const {
    theme,
    setMode,
    setFontSize,
    setDensity,
    toggleReducedMotion,
    resetToDefaults,
  } = useTheme()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance Settings</CardTitle>
        <CardDescription>
          Customize the look and feel of your dashboard
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="theme" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="theme">Theme</TabsTrigger>
            <TabsTrigger value="text">Text Size</TabsTrigger>
            <TabsTrigger value="layout">Layout</TabsTrigger>
          </TabsList>

          {/* Theme Tab */}
          <TabsContent value="theme" className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {(Object.keys(THEME_PALETTES) as ThemeMode[]).map((mode) => {
                const palette = THEME_PALETTES[mode]
                const isSelected = theme.mode === mode
                return (
                  <button
                    key={mode}
                    onClick={() => setMode(mode)}
                    className={`
                      relative p-4 rounded-lg border-2 text-left transition-all
                      ${
                        isSelected
                          ? 'border-primary ring-2 ring-primary/20'
                          : 'border-border hover:border-primary/50'
                      }
                    `}
                  >
                    {isSelected && (
                      <div className="absolute top-2 right-2">
                        <Check className="h-4 w-4 text-primary" />
                      </div>
                    )}
                    <div className="flex items-center gap-2 mb-2">
                      {THEME_ICONS[mode]}
                      <span className="font-medium">{palette.name}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {palette.description}
                    </p>
                    {/* Color preview */}
                    <div className="flex gap-1 mt-3">
                      <div
                        className="w-6 h-6 rounded-full border"
                        style={{ backgroundColor: palette.colors.primary }}
                        title="Primary"
                      />
                      <div
                        className="w-6 h-6 rounded-full border"
                        style={{ backgroundColor: palette.colors.accent }}
                        title="Accent"
                      />
                      <div
                        className="w-6 h-6 rounded-full border"
                        style={{ backgroundColor: palette.colors.background }}
                        title="Background"
                      />
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Accessibility Options */}
            <div className="pt-4 border-t space-y-4">
              <h4 className="font-medium">Accessibility</h4>
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="reduced-motion">Reduce Motion</Label>
                  <p className="text-xs text-muted-foreground">
                    Minimize animations and transitions
                  </p>
                </div>
                <Switch
                  id="reduced-motion"
                  checked={theme.reducedMotion}
                  onCheckedChange={toggleReducedMotion}
                />
              </div>
            </div>
          </TabsContent>

          {/* Text Size Tab */}
          <TabsContent value="text" className="space-y-4">
            <RadioGroup
              value={theme.fontSize}
              onValueChange={(value) => setFontSize(value as FontSize)}
              className="space-y-3"
            >
              {(Object.keys(FONT_SIZES) as FontSize[]).map((size) => {
                const config = FONT_SIZES[size]
                return (
                  <div
                    key={size}
                    className={`
                      flex items-center space-x-3 p-3 rounded-lg border
                      ${theme.fontSize === size ? 'border-primary bg-primary/5' : 'border-border'}
                    `}
                  >
                    <RadioGroupItem value={size} id={size} />
                    <div className="flex-1">
                      <Label
                        htmlFor={size}
                        className="font-medium cursor-pointer"
                      >
                        {config.name}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {config.description} ({config.baseFontSize} base)
                      </p>
                    </div>
                    {/* Preview */}
                    <div
                      className="text-muted-foreground"
                      style={{ fontSize: config.baseFontSize }}
                    >
                      Aa
                    </div>
                  </div>
                )
              })}
            </RadioGroup>
          </TabsContent>

          {/* Layout Tab */}
          <TabsContent value="layout" className="space-y-4">
            <RadioGroup
              value={theme.density}
              onValueChange={(value) => setDensity(value as Density)}
              className="space-y-3"
            >
              {(Object.keys(DENSITY_CONFIGS) as Density[]).map((density) => {
                const config = DENSITY_CONFIGS[density]
                return (
                  <div
                    key={density}
                    className={`
                      flex items-center space-x-3 p-3 rounded-lg border
                      ${theme.density === density ? 'border-primary bg-primary/5' : 'border-border'}
                    `}
                  >
                    <RadioGroupItem value={density} id={density} />
                    <div className="flex-1">
                      <Label
                        htmlFor={density}
                        className="font-medium cursor-pointer"
                      >
                        {config.name}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {config.description}
                      </p>
                    </div>
                    {/* Preview bars */}
                    <div className="flex flex-col gap-1">
                      <div
                        className="bg-muted rounded"
                        style={{
                          width: '40px',
                          height:
                            density === 'compact'
                              ? '4px'
                              : density === 'comfortable'
                                ? '6px'
                                : '8px',
                        }}
                      />
                      <div
                        className="bg-muted rounded"
                        style={{
                          width: '30px',
                          height:
                            density === 'compact'
                              ? '4px'
                              : density === 'comfortable'
                                ? '6px'
                                : '8px',
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </RadioGroup>
          </TabsContent>
        </Tabs>

        {/* Reset Button */}
        <div className="pt-4 mt-4 border-t">
          <Button variant="outline" onClick={resetToDefaults} className="w-full">
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset to Defaults
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// =============================================================================
// COMPACT DROPDOWN VERSION
// =============================================================================

export function ThemeQuickSwitcher() {
  const { theme, setMode } = useTheme()

  return (
    <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
      {(Object.keys(THEME_PALETTES) as ThemeMode[]).map((mode) => (
        <button
          key={mode}
          onClick={() => setMode(mode)}
          className={`
            p-2 rounded-md transition-colors
            ${
              theme.mode === mode
                ? 'bg-background shadow-sm'
                : 'hover:bg-background/50'
            }
          `}
          title={THEME_PALETTES[mode].name}
        >
          {THEME_ICONS[mode]}
        </button>
      ))}
    </div>
  )
}

// =============================================================================
// FONT SIZE QUICK CONTROLS
// =============================================================================

export function FontSizeControls() {
  const { theme, setFontSize } = useTheme()
  const sizes: FontSize[] = ['small', 'medium', 'large', 'extra-large']
  const currentIndex = sizes.indexOf(theme.fontSize)

  const decrease = () => {
    if (currentIndex > 0) {
      setFontSize(sizes[currentIndex - 1])
    }
  }

  const increase = () => {
    if (currentIndex < sizes.length - 1) {
      setFontSize(sizes[currentIndex + 1])
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={decrease}
        disabled={currentIndex === 0}
      >
        <Type className="h-3 w-3" />
        <span className="text-xs">-</span>
      </Button>
      <span className="text-xs text-muted-foreground min-w-[60px] text-center">
        {FONT_SIZES[theme.fontSize].name}
      </span>
      <Button
        variant="outline"
        size="sm"
        onClick={increase}
        disabled={currentIndex === sizes.length - 1}
      >
        <Type className="h-4 w-4" />
        <span className="text-xs">+</span>
      </Button>
    </div>
  )
}
