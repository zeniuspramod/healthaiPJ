import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { managementDb } from '@healthai/database'
import { DatabaseConfigurationService } from '@healthai/services'
import { prisma } from '@/lib/db'

/**
 * GET /api/tenants/[id]/database
 * Get database configuration for a tenant
 */
export const GET = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id

    // Verify tenant exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        deploymentModel: true,
      },
    })

    if (!tenant) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Tenant not found' } },
        { status: 404 }
      )
    }

    // For shared deployments, return basic info
    if (tenant.deploymentModel === 'shared') {
      return NextResponse.json({
        tenantId: tenant.id,
        deploymentModel: 'shared',
        configuration: null,
        message: 'Shared database deployment - no configuration needed',
      })
    }

    // For isolated deployments, get configuration
    const configuration = await DatabaseConfigurationService.getConfiguration(tenantId)

    // Don't return the password in the response
    const safeConfiguration = configuration ? {
      host: configuration.host,
      port: configuration.port,
      database: configuration.database,
      username: configuration.username,
      ssl: configuration.ssl,
      // password is intentionally omitted
    } : null

    return NextResponse.json({
      tenantId: tenant.id,
      deploymentModel: tenant.deploymentModel,
      configuration: safeConfiguration,
    })
  } catch (error) {
    console.error('Error fetching database configuration:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch database configuration' } },
      { status: 500 }
    )
  }
})

/**
 * PATCH /api/tenants/[id]/database
 * Update database configuration for a tenant
 */
export const PATCH = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id
    const body = await request.json()

    // Verify tenant exists and is isolated deployment
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        deploymentModel: true,
      },
    })

    if (!tenant) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Tenant not found' } },
        { status: 404 }
      )
    }

    if (tenant.deploymentModel !== 'isolated') {
      return NextResponse.json(
        { error: { code: 'INVALID_OPERATION', message: 'Database configuration is only available for isolated deployments' } },
        { status: 400 }
      )
    }

    // Validate required fields
    const requiredFields = ['host', 'port', 'database', 'username', 'password']
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: `Missing required field:${field}`, field } },
          { status: 400 }
        )
      }
    }

    // Validate connection before saving
    const connectionTest = await DatabaseConfigurationService.testConnection(body)
    if (!connectionTest.success) {
      return NextResponse.json(
        {
          error: {
            code: 'CONNECTION_FAILED',
            message: 'Database connection test failed',
            details: connectionTest.error || connectionTest.message
          }
        },
        { status: 400 }
      )
    }

    // Save configuration
    await DatabaseConfigurationService.saveConfiguration(
      tenantId,
      body,
      context.session.user.id
    )

    // Return success with connection test results
    return NextResponse.json({
      success: true,
      message: 'Database configuration updated successfully',
      connectionTest: {
        success: connectionTest.success,
        message: connectionTest.message,
        databaseVersion: connectionTest.databaseVersion,
        latency: connectionTest.latency,
      },
    })
  } catch (error) {
    console.error('Error updating database configuration:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to update database configuration' } },
      { status: 500 }
    )
  }
})