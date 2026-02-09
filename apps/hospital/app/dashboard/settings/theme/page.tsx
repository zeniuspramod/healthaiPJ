'use client'

/**
 * Theme Settings Page
 * 
 * Allows users to customize the portal appearance.
 * Requirements: 1.2, 1.3, 1.4, 1.5
 */

import { useState } from 'react'
import { useTheme } from '@/components/theme/theme-provider'
import { Button } from '@healthai/ui'
import { Sun, Moon, Sparkles, Eye, Palette, Type, Maximize, MinusCircle, Check, Loader2 } from 'lucide-react'

const THEME_OPTIONS = [
    { id: 'clinical-light', label: 'Clinical Light', icon: Sun, description: 'Clean, professional for day shifts', colors: { bg: '#F8FAFC', primary: '#1E40AF', accent: '#0D9488' } },
    { id: 'clinical-dark', label: 'Clinical Dark', icon: Moon, description: 'Easy on eyes for night shifts', colors: { bg: '#0F172A', primary: '#3B82F6', accent: '#14B8A6' } },
    { id: 'futuristic', label: 'Futuristic', icon: Sparkles, description: 'Modern AI-forward aesthetic', colors: { bg: '#020617', primary: '#06B6D4', accent: '#8B5CF6' } },
    { id: 'high-contrast', label: 'High Contrast', icon: Eye, description: 'WCAG AAA accessibility', colors: { bg: '#000000', primary: '#FACC15', accent: '#FFFFFF' } },
    { id: 'zenius', label: 'Zenius', icon: Palette, description: 'Diagnostic center orange/teal branding', colors: { bg: '#F9FAFB', primary: '#EA580C', accent: '#0D9488' } },
] as const

const FONT_OPTIONS = [
    { id: 'small', label: 'Small', description: '14px base' },
    { id: 'medium', label: 'Medium', description: '16px base (default)' },
    { id: 'large', label: 'Large', description: '18px base' },
    { id: 'extra-large', label: 'Extra Large', description: '20px base' },
] as const

const DENSITY_OPTIONS = [
    { id: 'compact', label: 'Compact', icon: MinusCircle, description: 'Dense information display' },
    { id: 'comfortable', label: 'Comfortable', icon: Type, description: 'Balanced spacing (default)' },
    { id: 'spacious', label: 'Spacious', icon: Maximize, description: 'More breathing room' },
] as const

export default function ThemeSettingsPage() {
    const { theme, setMode, setFontSize, setDensity, setReducedMotion, resetToDefaults, saveToServer, hasUnsavedChanges, isLoading, isSaving } = useTheme()
    const [saveSuccess, setSaveSuccess] = useState<boolean | null>(null)

    const handleSave = async () => {
        setSaveSuccess(null)
        const success = await saveToServer()
        setSaveSuccess(success)
        // Clear success message after 3 seconds
        if (success) {
            setTimeout(() => setSaveSuccess(null), 3000)
        }
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        )
    }

    return (
        <div className="space-y-8 max-w-4xl">
            <div>
                <h1 className="text-2xl font-bold text-foreground">Appearance</h1>
                <p className="text-muted-foreground mt-1">
                    Customize how the portal looks and feels.
                </p>
            </div>

            {/* Live Preview */}
            <section className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground">Live Preview</h2>
                <div className="rounded-lg border bg-card p-6 space-y-4">
                    {/* Buttons Preview */}
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Buttons</p>
                        <div className="flex flex-wrap gap-2">
                            <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium">
                                Primary
                            </button>
                            <button className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg text-sm font-medium border border-border">
                                Secondary
                            </button>
                            <button className="px-4 py-2 bg-transparent text-primary rounded-lg text-sm font-medium border border-primary">
                                Outline
                            </button>
                            <button className="px-4 py-2 bg-accent text-accent-foreground rounded-lg text-sm font-medium">
                                Accent
                            </button>
                            <button className="px-4 py-2 bg-destructive text-destructive-foreground rounded-lg text-sm font-medium">
                                Destructive
                            </button>
                        </div>
                    </div>

                    {/* Badges Preview */}
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Badges & Status</p>
                        <div className="flex flex-wrap gap-2">
                            <span className="badge-primary">Primary</span>
                            <span className="badge-secondary">Secondary</span>
                            <span className="badge-success">Success</span>
                            <span className="badge-warning">Warning</span>
                            <span className="badge-destructive">Error</span>
                            <span className="badge-accent">Accent</span>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-2">
                            <span className="badge-outline-primary">Outline</span>
                            <span className="badge-outline-success">Done</span>
                            <span className="badge-outline-warning">Pending</span>
                        </div>
                    </div>

                    {/* Form Preview */}
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Form Inputs</p>
                        <div className="flex flex-wrap gap-3 items-center">
                            <input 
                                type="text" 
                                placeholder="Text input" 
                                className="px-3 py-2 bg-background border border-input rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                            <select className="px-3 py-2 bg-background border border-input rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
                                <option>Select option</option>
                            </select>
                            <label className="flex items-center gap-2 text-sm text-foreground">
                                <input type="checkbox" className="w-4 h-4 rounded border-input text-primary focus:ring-ring" />
                                Checkbox
                            </label>
                        </div>
                    </div>

                    {/* Card Preview */}
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Card</p>
                        <div className="card-themed max-w-sm">
                            <h3 className="font-semibold text-card-foreground">Card Title</h3>
                            <p className="text-sm text-muted-foreground mt-1">This is a sample card with themed styling.</p>
                            <div className="flex gap-2 mt-3">
                                <span className="badge-outline-primary">Tag</span>
                                <span className="badge-outline-success">Active</span>
                            </div>
                        </div>
                    </div>

                    {/* Table Preview */}
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Table</p>
                        <div className="rounded-lg border border-border overflow-hidden">
                            <table className="table-themed">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td>Rajesh Sharma</td>
                                        <td><span className="badge-outline-success">Active</span></td>
                                        <td><button className="text-primary hover:underline text-sm">View</button></td>
                                    </tr>
                                    <tr>
                                        <td>Priya Kumari</td>
                                        <td><span className="badge-outline-warning">Pending</span></td>
                                        <td><button className="text-primary hover:underline text-sm">View</button></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </section>

            {/* Theme Mode */}
            <section className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground">Theme</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {THEME_OPTIONS.map((option) => {
                        const Icon = option.icon
                        const isActive = theme.mode === option.id
                        return (
                            <button
                                key={option.id}
                                onClick={() => setMode(option.id)}
                                className={`flex items-start gap-3 p-4 rounded-lg border text-left transition-colors ${
                                    isActive
                                        ? 'border-primary bg-primary/10'
                                        : 'border-border hover:border-primary/50 hover:bg-muted/50'
                                }`}
                            >
                                <div className="flex flex-col items-center gap-1">
                                    <Icon className={`h-5 w-5 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                                    {/* Color preview dots */}
                                    <div className="flex gap-0.5 mt-1">
                                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: option.colors.bg, border: '1px solid #ccc' }} />
                                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: option.colors.primary }} />
                                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: option.colors.accent }} />
                                    </div>
                                </div>
                                <div>
                                    <p className={`font-medium ${isActive ? 'text-primary' : 'text-foreground'}`}>
                                        {option.label}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                        {option.description}
                                    </p>
                                </div>
                            </button>
                        )
                    })}
                </div>
            </section>

            {/* Font Size */}
            <section className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground">Font Size</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {FONT_OPTIONS.map((option) => {
                        const isActive = theme.fontSize === option.id
                        return (
                            <button
                                key={option.id}
                                onClick={() => setFontSize(option.id)}
                                className={`p-4 rounded-lg border text-center transition-colors ${
                                    isActive
                                        ? 'border-primary bg-primary/10'
                                        : 'border-border hover:border-primary/50 hover:bg-muted/50'
                                }`}
                            >
                                <p className={`font-medium ${isActive ? 'text-primary' : 'text-foreground'}`}>
                                    {option.label}
                                </p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    {option.description}
                                </p>
                            </button>
                        )
                    })}
                </div>
            </section>

            {/* Density */}
            <section className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground">Density</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {DENSITY_OPTIONS.map((option) => {
                        const Icon = option.icon
                        const isActive = theme.density === option.id
                        return (
                            <button
                                key={option.id}
                                onClick={() => setDensity(option.id)}
                                className={`flex items-center gap-3 p-4 rounded-lg border transition-colors ${
                                    isActive
                                        ? 'border-primary bg-primary/10'
                                        : 'border-border hover:border-primary/50 hover:bg-muted/50'
                                }`}
                            >
                                <Icon className={`h-5 w-5 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                                <div className="text-left">
                                    <p className={`font-medium ${isActive ? 'text-primary' : 'text-foreground'}`}>
                                        {option.label}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {option.description}
                                    </p>
                                </div>
                            </button>
                        )
                    })}
                </div>
            </section>

            {/* Accessibility */}
            <section className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground">Accessibility</h2>
                <div className="flex items-center justify-between p-4 rounded-lg border">
                    <div>
                        <p className="font-medium text-foreground">Reduced Motion</p>
                        <p className="text-sm text-muted-foreground">
                            Disable animations and transitions
                        </p>
                    </div>
                    <button
                        onClick={() => setReducedMotion(!theme.reducedMotion)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                            theme.reducedMotion ? 'bg-primary' : 'bg-muted'
                        }`}
                    >
                        <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                theme.reducedMotion ? 'translate-x-6' : 'translate-x-1'
                            }`}
                        />
                    </button>
                </div>
            </section>

            {/* Save and Reset */}
            <section className="pt-4 border-t flex items-center gap-3">
                <Button 
                    onClick={handleSave} 
                    disabled={!hasUnsavedChanges || isSaving}
                    className="min-w-[120px]"
                >
                    {isSaving ? (
                        <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Saving...
                        </>
                    ) : (
                        'Save Preferences'
                    )}
                </Button>
                <Button variant="outline" onClick={resetToDefaults}>
                    Reset to Defaults
                </Button>
                {saveSuccess === true && (
                    <span className="text-sm text-success flex items-center gap-1">
                        <Check className="h-4 w-4" />
                        Saved successfully
                    </span>
                )}
                {saveSuccess === false && (
                    <span className="text-sm text-destructive">
                        Failed to save. Please try again.
                    </span>
                )}
                {hasUnsavedChanges && saveSuccess === null && (
                    <span className="text-sm text-muted-foreground">
                        You have unsaved changes
                    </span>
                )}
            </section>
        </div>
    )
}
