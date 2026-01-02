import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { managementDb } from '@healthai/database'
import { DatabaseConfigurationService } from '@healthai/services'
import { prisma } from '@/lib/db'

/**
 * POST /api/tenants/[id]/database/test
 * Test database connection with provided credentials
 * 
 * Requirements: 3.2, 3.3, 3.4
 */
export const POST = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id
    const body = await request.json()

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

    // Validate required fields for connection test
    const requiredFields = ['host', 'port', 'database', 'username', 'password']
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: `Missing required field: ${field}`, field } },
          { status: 400 }
        )
      }
    }

    // Validate field types
    if (typeof body.port !== 'number' || body.port <= 0 || body.port > 65535) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Port must be a valid number between 1 and 65535', field: 'port' } },
        { status: 400 }
      )
    }

    // Test the connection using DatabaseConfigurationService
    const connectionTest = await DatabaseConfigurationService.testConnection({
      host: body.host,
      port: body.port,
      database: body.database,
      username: body.username,
      password: body.password,
      ssl: body.ssl ?? true,
      connectionTimeout: body.connectionTimeout,
    })

    // Return the test results
    if (connectionTest.success) {
      return NextResponse.json({
        success: true,
        message: connectionTest.message,
        databaseVersion: connectionTest.databaseVersion,
        latency: connectionTest.latency,
      })
    } else {
      return NextResponse.json({
        success: false,
        message: connectionTest.message,
        error: connectionTest.error,
        latency: connectionTest.latency,
      })
    }
  } catch (error) {
    console.error('Error testing database connection:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to test database connection',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      },
      { status: 500 }
    )
  }
})