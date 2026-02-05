/**
 * Hospital Portal - User Preferences Contract
 *
 * PURPOSE: Define the data contract for user preferences
 * This is the SINGLE SOURCE OF TRUTH for request/response shapes
 */

import { z } from 'zod'

// ============================================================================
// SECTION 1: THEME SCHEMAS
// ============================================================================

export const themeModeSchema = z.enum([
  'clinical-light',
  'clinical-dark',
  'futuristic',
  'high-contrast',
  'zenius',
])

export const fontSizeSchema = z.enum(['small', 'medium', 'large', 'extra-large'])

export const densitySchema = z.enum(['compact', 'comfortable', 'spacious'])

export const themePreferencesSchema = z.object({
  mode: themeModeSchema.optional(),
  fontSize: fontSizeSchema.optional(),
  density: densitySchema.optional(),
  reducedMotion: z.boolean().optional(),
  highContrastText: z.boolean().optional(),
})

// ============================================================================
// SECTION 2: NAVIGATION SCHEMAS
// ============================================================================

export const navigationPreferencesSchema = z.object({
  sidebarCollapsed: z.boolean().optional(),
  defaultModule: z.string().nullable().optional(),
})

// ============================================================================
// SECTION 3: NOTIFICATION SCHEMAS
// ============================================================================

export const notificationPreferencesSchema = z.object({
  email: z.boolean().optional(),
  push: z.boolean().optional(),
  sms: z.boolean().optional(),
  sound: z.boolean().optional(),
})

// ============================================================================
// SECTION 4: LOCALE SCHEMAS
// ============================================================================

export const localePreferencesSchema = z.object({
  language: z.string().optional(),
  timezone: z.string().optional(),
  dateFormat: z.string().optional(),
})

// ============================================================================
// SECTION 5: REQUEST/RESPONSE SCHEMAS
// ============================================================================

export const updateUserPreferencesRequestSchema = z.object({
  theme: themePreferencesSchema.optional(),
  navigation: navigationPreferencesSchema.optional(),
  notifications: notificationPreferencesSchema.optional(),
  locale: localePreferencesSchema.optional(),
})

export const userPreferencesResponseSchema = z.object({
  id: z.string(),
  userId: z.string(),
  tenantId: z.string(),
  theme: z.object({
    mode: themeModeSchema,
    fontSize: fontSizeSchema,
    density: densitySchema,
    reducedMotion: z.boolean(),
    highContrastText: z.boolean(),
  }),
  navigation: z.object({
    sidebarCollapsed: z.boolean(),
    defaultModule: z.string().nullable(),
  }),
  notifications: z.object({
    email: z.boolean(),
    push: z.boolean(),
    sms: z.boolean(),
    sound: z.boolean(),
  }),
  locale: z.object({
    language: z.string(),
    timezone: z.string(),
    dateFormat: z.string(),
  }),
  createdAt: z.date(),
  updatedAt: z.date(),
})

// ============================================================================
// SECTION 6: TYPE EXPORTS
// ============================================================================

export type ThemeMode = z.infer<typeof themeModeSchema>
export type FontSize = z.infer<typeof fontSizeSchema>
export type Density = z.infer<typeof densitySchema>
export type ThemePreferences = z.infer<typeof themePreferencesSchema>
export type NavigationPreferences = z.infer<typeof navigationPreferencesSchema>
export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>
export type LocalePreferences = z.infer<typeof localePreferencesSchema>
export type UpdateUserPreferencesRequest = z.infer<typeof updateUserPreferencesRequestSchema>
export type UserPreferencesResponse = z.infer<typeof userPreferencesResponseSchema>

// ============================================================================
// SECTION 7: VALIDATION HELPERS
// ============================================================================

export function validateUpdateUserPreferencesRequest(
  data: unknown
): UpdateUserPreferencesRequest {
  return updateUserPreferencesRequestSchema.parse(data)
}

export function safeValidateUpdateUserPreferencesRequest(data: unknown) {
  return updateUserPreferencesRequestSchema.safeParse(data)
}
