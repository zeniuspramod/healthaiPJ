/**
 * User Preferences API Route Template
 * 
 * Handles GET and PUT for user preferences (theme, font size, etc.)
 * 
 * Usage:
 * 1. Copy to apps/hospital/app/api/v1/user/preferences/route.ts
 * 2. Ensure UserPreferences model exists in schema
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getHospitalTenantContext } from '@healthai/database';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// =============================================================================
// VALIDATION SCHEMAS
// =============================================================================

const ThemeModeSchema = z.enum(['clinical-light', 'clinical-dark', 'futuristic', 'high-contrast']);
const FontSizeSchema = z.enum(['small', 'medium', 'large', 'extra-large']);
const DensitySchema = z.enum(['compact', 'comfortable', 'spacious']);

const UpdatePreferencesSchema = z.object({
  theme: z.object({
    mode: ThemeModeSchema.optional(),
    fontSize: FontSizeSchema.optional(),
    density: DensitySchema.optional(),
    reducedMotion: z.boolean().optional(),
    highContrastText: z.boolean().optional(),
  }).optional(),
  navigation: z.object({
    sidebarCollapsed: z.boolean().optional(),
    defaultModule: z.string().optional(),
  }).optional(),
  notifications: z.object({
    email: z.boolean().optional(),
    push: z.boolean().optional(),
    sms: z.boolean().optional(),
    sound: z.boolean().optional(),
  }).optional(),
  dashboard: z.object({
    layout: z.any().optional(),
    favoriteModules: z.array(z.string()).optional(),
  }).optional(),
  locale: z.object({
    language: z.string().optional(),
    timezone: z.string().optional(),
    dateFormat: z.string().optional(),
  }).optional(),
});

// =============================================================================
// GET /api/v1/user/preferences
// =============================================================================

export async function GET(request: NextRequest) {
  try {
    // Get session
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } },
        { status: 401 }
      );
    }

    const { tenantId, userId } = session.user;
    const { db } = await getHospitalTenantContext(tenantId);

    // Get or create preferences
    let preferences = await db.userPreferences.findUnique({
      where: { userId },
    });

    // If no preferences exist, create defaults
    if (!preferences) {
      preferences = await db.userPreferences.create({
        data: {
          tenantId,
          userId,
          themeMode: 'clinical-light',
          fontSize: 'medium',
          density: 'comfortable',
          reducedMotion: false,
          highContrastText: false,
          sidebarCollapsed: false,
          emailNotifications: true,
          pushNotifications: true,
          smsNotifications: false,
          notificationSound: true,
        },
      });
    }

    // Transform to API response format
    const response = {
      theme: {
        mode: preferences.themeMode,
        fontSize: preferences.fontSize,
        density: preferences.density,
        reducedMotion: preferences.reducedMotion,
        highContrastText: preferences.highContrastText,
      },
      navigation: {
        sidebarCollapsed: preferences.sidebarCollapsed,
        defaultModule: preferences.defaultModule,
      },
      notifications: {
        email: preferences.emailNotifications,
        push: preferences.pushNotifications,
        sms: preferences.smsNotifications,
        sound: preferences.notificationSound,
      },
      dashboard: {
        layout: preferences.dashboardLayout,
        favoriteModules: preferences.favoriteModules,
        recentItems: preferences.recentItems,
      },
      locale: {
        language: preferences.language,
        timezone: preferences.timezone,
        dateFormat: preferences.dateFormat,
      },
    };

    return NextResponse.json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error('Failed to get user preferences:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to get preferences' } },
      { status: 500 }
    );
  }
}

// =============================================================================
// PUT /api/v1/user/preferences
// =============================================================================

export async function PUT(request: NextRequest) {
  try {
    // Get session
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } },
        { status: 401 }
      );
    }

    const { tenantId, userId } = session.user;

    // Parse and validate body
    const body = await request.json();
    const validation = UpdatePreferencesSchema.safeParse(body);
    
    if (!validation.success) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'VALIDATION_ERROR', 
            message: 'Invalid request body',
            details: validation.error.errors,
          } 
        },
        { status: 400 }
      );
    }

    const { theme, navigation, notifications, dashboard, locale } = validation.data;
    const { db } = await getHospitalTenantContext(tenantId);

    // Build update data
    const updateData: Record<string, unknown> = {};

    if (theme) {
      if (theme.mode !== undefined) updateData.themeMode = theme.mode;
      if (theme.fontSize !== undefined) updateData.fontSize = theme.fontSize;
      if (theme.density !== undefined) updateData.density = theme.density;
      if (theme.reducedMotion !== undefined) updateData.reducedMotion = theme.reducedMotion;
      if (theme.highContrastText !== undefined) updateData.highContrastText = theme.highContrastText;
    }

    if (navigation) {
      if (navigation.sidebarCollapsed !== undefined) updateData.sidebarCollapsed = navigation.sidebarCollapsed;
      if (navigation.defaultModule !== undefined) updateData.defaultModule = navigation.defaultModule;
    }

    if (notifications) {
      if (notifications.email !== undefined) updateData.emailNotifications = notifications.email;
      if (notifications.push !== undefined) updateData.pushNotifications = notifications.push;
      if (notifications.sms !== undefined) updateData.smsNotifications = notifications.sms;
      if (notifications.sound !== undefined) updateData.notificationSound = notifications.sound;
    }

    if (dashboard) {
      if (dashboard.layout !== undefined) updateData.dashboardLayout = dashboard.layout;
      if (dashboard.favoriteModules !== undefined) updateData.favoriteModules = dashboard.favoriteModules;
    }

    if (locale) {
      if (locale.language !== undefined) updateData.language = locale.language;
      if (locale.timezone !== undefined) updateData.timezone = locale.timezone;
      if (locale.dateFormat !== undefined) updateData.dateFormat = locale.dateFormat;
    }

    // Upsert preferences
    const preferences = await db.userPreferences.upsert({
      where: { userId },
      create: {
        tenantId,
        userId,
        ...updateData,
      },
      update: updateData,
    });

    return NextResponse.json({
      success: true,
      data: {
        theme: {
          mode: preferences.themeMode,
          fontSize: preferences.fontSize,
          density: preferences.density,
          reducedMotion: preferences.reducedMotion,
          highContrastText: preferences.highContrastText,
        },
      },
    });
  } catch (error) {
    console.error('Failed to update user preferences:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to update preferences' } },
      { status: 500 }
    );
  }
}
