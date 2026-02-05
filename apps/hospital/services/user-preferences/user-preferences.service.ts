/**
 * Hospital Portal - User Preferences Service
 *
 * PURPOSE: Business logic layer for user preferences
 * Orchestrates repository operations and enforces business rules
 *
 * PRINCIPLES:
 * - Single Responsibility: One service per domain concern
 * - No Direct DB Access: Use repository only
 */

import { UserPreferencesRepository } from './user-preferences.repository'
import {
  type UpdateUserPreferencesRequest,
  type UserPreferencesResponse,
  type ThemeMode,
  type FontSize,
  type Density,
  validateUpdateUserPreferencesRequest,
} from './user-preferences.contract'

// ============================================================================
// SECTION 1: DEFAULT VALUES
// ============================================================================

const DEFAULT_THEME: {
  mode: ThemeMode
  fontSize: FontSize
  density: Density
  reducedMotion: boolean
  highContrastText: boolean
} = {
  mode: 'clinical-light',
  fontSize: 'medium',
  density: 'comfortable',
  reducedMotion: false,
  highContrastText: false,
}

const DEFAULT_NAVIGATION = {
  sidebarCollapsed: false,
  defaultModule: null,
}

const DEFAULT_NOTIFICATIONS = {
  email: true,
  push: true,
  sms: false,
  sound: true,
}

const DEFAULT_LOCALE = {
  language: 'en-IN',
  timezone: 'Asia/Kolkata',
  dateFormat: 'DD/MM/YYYY',
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

export class UserPreferencesService {
  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  static async getByUserId(
    tenantId: string,
    userId: string
  ): Promise<UserPreferencesResponse> {
    let preferences = await UserPreferencesRepository.findByUserId(
      tenantId,
      userId
    )

    // Create default preferences if none exist
    if (!preferences) {
      preferences = await UserPreferencesRepository.create(tenantId, {
        userId,
      })
    }

    return this.toResponse(preferences)
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  static async update(
    tenantId: string,
    userId: string,
    input: UpdateUserPreferencesRequest
  ): Promise<UserPreferencesResponse> {
    // Validate input
    const data = validateUpdateUserPreferencesRequest(input)

    // Build update data
    const updateData = this.buildUpdateData(data)

    // Upsert preferences
    const preferences = await UserPreferencesRepository.upsert(
      tenantId,
      userId,
      updateData
    )

    return this.toResponse(preferences)
  }

  // ==========================================================================
  // PRIVATE HELPER METHODS
  // ==========================================================================

  private static buildUpdateData(data: UpdateUserPreferencesRequest) {
    const updateData: Record<string, unknown> = {}

    if (data.theme) {
      if (data.theme.mode !== undefined) updateData.themeMode = data.theme.mode
      if (data.theme.fontSize !== undefined)
        updateData.fontSize = data.theme.fontSize
      if (data.theme.density !== undefined)
        updateData.density = data.theme.density
      if (data.theme.reducedMotion !== undefined)
        updateData.reducedMotion = data.theme.reducedMotion
      if (data.theme.highContrastText !== undefined)
        updateData.highContrastText = data.theme.highContrastText
    }

    if (data.navigation) {
      if (data.navigation.sidebarCollapsed !== undefined)
        updateData.sidebarCollapsed = data.navigation.sidebarCollapsed
      if (data.navigation.defaultModule !== undefined)
        updateData.defaultModule = data.navigation.defaultModule
    }

    if (data.notifications) {
      if (data.notifications.email !== undefined)
        updateData.emailNotifications = data.notifications.email
      if (data.notifications.push !== undefined)
        updateData.pushNotifications = data.notifications.push
      if (data.notifications.sms !== undefined)
        updateData.smsNotifications = data.notifications.sms
      if (data.notifications.sound !== undefined)
        updateData.notificationSound = data.notifications.sound
    }

    if (data.locale) {
      if (data.locale.language !== undefined)
        updateData.language = data.locale.language
      if (data.locale.timezone !== undefined)
        updateData.timezone = data.locale.timezone
      if (data.locale.dateFormat !== undefined)
        updateData.dateFormat = data.locale.dateFormat
    }

    return updateData
  }

  private static toResponse(entity: {
    id: string
    userId: string
    tenantId: string
    themeMode: string
    fontSize: string
    density: string
    reducedMotion: boolean
    highContrastText: boolean
    sidebarCollapsed: boolean
    defaultModule: string | null
    emailNotifications: boolean
    pushNotifications: boolean
    smsNotifications: boolean
    notificationSound: boolean
    language: string
    timezone: string
    dateFormat: string
    createdAt: Date
    updatedAt: Date
  }): UserPreferencesResponse {
    return {
      id: entity.id,
      userId: entity.userId,
      tenantId: entity.tenantId,
      theme: {
        mode: (entity.themeMode as ThemeMode) || DEFAULT_THEME.mode,
        fontSize: (entity.fontSize as FontSize) || DEFAULT_THEME.fontSize,
        density: (entity.density as Density) || DEFAULT_THEME.density,
        reducedMotion: entity.reducedMotion ?? DEFAULT_THEME.reducedMotion,
        highContrastText:
          entity.highContrastText ?? DEFAULT_THEME.highContrastText,
      },
      navigation: {
        sidebarCollapsed:
          entity.sidebarCollapsed ?? DEFAULT_NAVIGATION.sidebarCollapsed,
        defaultModule: entity.defaultModule ?? DEFAULT_NAVIGATION.defaultModule,
      },
      notifications: {
        email: entity.emailNotifications ?? DEFAULT_NOTIFICATIONS.email,
        push: entity.pushNotifications ?? DEFAULT_NOTIFICATIONS.push,
        sms: entity.smsNotifications ?? DEFAULT_NOTIFICATIONS.sms,
        sound: entity.notificationSound ?? DEFAULT_NOTIFICATIONS.sound,
      },
      locale: {
        language: entity.language ?? DEFAULT_LOCALE.language,
        timezone: entity.timezone ?? DEFAULT_LOCALE.timezone,
        dateFormat: entity.dateFormat ?? DEFAULT_LOCALE.dateFormat,
      },
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    }
  }
}
