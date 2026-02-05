/**
 * Hospital Portal - User Preferences Repository
 *
 * PURPOSE: Data access layer for user preferences
 * Handles all database operations with tenant isolation
 *
 * PRINCIPLES:
 * - Single Responsibility: CRUD operations only, NO business logic
 * - Tenant Isolation: Every query MUST filter by tenantId
 */

import { getHospitalTenantContext } from '@healthai/database'

// ============================================================================
// SECTION 1: TYPES
// ============================================================================

interface CreateUserPreferencesData {
  userId: string
  themeMode?: string
  fontSize?: string
  density?: string
  reducedMotion?: boolean
  highContrastText?: boolean
  sidebarCollapsed?: boolean
  defaultModule?: string | null
  emailNotifications?: boolean
  pushNotifications?: boolean
  smsNotifications?: boolean
  notificationSound?: boolean
  language?: string
  timezone?: string
  dateFormat?: string
}

interface UpdateUserPreferencesData {
  themeMode?: string
  fontSize?: string
  density?: string
  reducedMotion?: boolean
  highContrastText?: boolean
  sidebarCollapsed?: boolean
  defaultModule?: string | null
  emailNotifications?: boolean
  pushNotifications?: boolean
  smsNotifications?: boolean
  notificationSound?: boolean
  language?: string
  timezone?: string
  dateFormat?: string
}

// ============================================================================
// SECTION 2: REPOSITORY CLASS
// ============================================================================

export class UserPreferencesRepository {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  static async create(tenantId: string, data: CreateUserPreferencesData) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db.userPreferences.create({
      data: {
        tenantId,
        userId: data.userId,
        themeMode: data.themeMode ?? 'clinical-light',
        fontSize: data.fontSize ?? 'medium',
        density: data.density ?? 'comfortable',
        reducedMotion: data.reducedMotion ?? false,
        highContrastText: data.highContrastText ?? false,
        sidebarCollapsed: data.sidebarCollapsed ?? false,
        defaultModule: data.defaultModule ?? null,
        emailNotifications: data.emailNotifications ?? true,
        pushNotifications: data.pushNotifications ?? true,
        smsNotifications: data.smsNotifications ?? false,
        notificationSound: data.notificationSound ?? true,
        language: data.language ?? 'en-IN',
        timezone: data.timezone ?? 'Asia/Kolkata',
        dateFormat: data.dateFormat ?? 'DD/MM/YYYY',
      },
    })
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  static async findByUserId(tenantId: string, userId: string) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db.userPreferences.findUnique({
      where: { userId },
    })
  }

  static async exists(tenantId: string, userId: string): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId)

    const count = await db.userPreferences.count({
      where: { userId, tenantId },
    })

    return count > 0
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  static async update(
    tenantId: string,
    userId: string,
    data: UpdateUserPreferencesData
  ) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db.userPreferences.update({
      where: { userId },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    })
  }

  static async upsert(
    tenantId: string,
    userId: string,
    data: UpdateUserPreferencesData
  ) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db.userPreferences.upsert({
      where: { userId },
      create: {
        tenantId,
        userId,
        themeMode: data.themeMode ?? 'clinical-light',
        fontSize: data.fontSize ?? 'medium',
        density: data.density ?? 'comfortable',
        reducedMotion: data.reducedMotion ?? false,
        highContrastText: data.highContrastText ?? false,
        sidebarCollapsed: data.sidebarCollapsed ?? false,
        defaultModule: data.defaultModule ?? null,
        emailNotifications: data.emailNotifications ?? true,
        pushNotifications: data.pushNotifications ?? true,
        smsNotifications: data.smsNotifications ?? false,
        notificationSound: data.notificationSound ?? true,
        language: data.language ?? 'en-IN',
        timezone: data.timezone ?? 'Asia/Kolkata',
        dateFormat: data.dateFormat ?? 'DD/MM/YYYY',
      },
      update: {
        ...data,
        updatedAt: new Date(),
      },
    })
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  static async delete(tenantId: string, userId: string) {
    const { db } = await getHospitalTenantContext(tenantId)

    return db.userPreferences.delete({
      where: { userId },
    })
  }
}
