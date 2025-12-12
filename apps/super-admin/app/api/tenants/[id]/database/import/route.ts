import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { DatabaseConfigurationService } from '@/lib/services/database-configuration-service'
import { prisma } from '@/lib/db'

/**
 * POST /api/tenants/[id]/database/import
 * Import database configuration from backup file
 */
export const POST = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id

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
        { error: { code: 'INVALID_OPERATION', message: 'Configuration import is only available for isolated deployments' } },
        { status: 400 }
      )
    }

    // Parse the import data from request body
    const importData = await request.json()

    // Validate import data structure
    if (!importData.encryptedConfig || !importData.tenantId) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid import data format. Missing required fields.' } },
        { status: 400 }
      )
    }

    // Import configuration
    await DatabaseConfigurationService.importConfiguration(
      tenantId,
      importData,
      context.session.user.id
    )

    return NextResponse.json({
      success: true,
      message: 'Database configuration imported successfully',
      importedFrom: {
        tenantId: importData.tenantId,
        tenantName: importData.tenantName,
        exportTimestamp: importData.exportTimestamp,
      },
    })
  } catch (error) {
    console.error('Error importing database configuration:', error)
    
    // Provide specific error messages for common issues
    let errorMessage = 'Failed to import database configuration'
    let errorCode = 'INTERNAL_ERROR'
    
    if (error instanceof Error) {
      const errMsg = error.message.toLowerCase()
      
      if (errMsg.includes('connection test failed')) {
        errorCode = 'CONNECTION_FAILED'
        errorMessage = 'Connection test failed with imported configuration'
      } else if (errMsg.includes('invalid export data')) {
        errorCode = 'VALIDATION_ERROR'
        errorMessage = 'Invalid import file format'
      } else if (errMsg.includes('decrypt')) {
        errorCode = 'DECRYPTION_ERROR'
        errorMessage = 'Failed to decrypt configuration data'
      }
    }

    return NextResponse.json(
      { error: { code: errorCode, message: errorMessage, details: error instanceof Error ? error.message : 'Unknown error' } },
      { status: 500 }
    )
  }
})