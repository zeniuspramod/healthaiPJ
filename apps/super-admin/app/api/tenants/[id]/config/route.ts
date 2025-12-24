import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { DatabaseEncryptionService } from '@healthai/services'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verify API key
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const apiKey = authHeader.substring(7)
    if (apiKey !== process.env.SUPER_ADMIN_API_KEY) {
      return NextResponse.json({ error: 'Invalid API key' }, { status: 401 })
    }

    const { id: tenantId } = await params

    // Get tenant with database configuration
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        deploymentModel: true,
        subdomain: true,
        dedicatedDatabaseUrl: true,
        type: true
      }
    })

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }

    let databaseUrl: string | undefined

    if (tenant.deploymentModel === 'isolated' && tenant.dedicatedDatabaseUrl) {
      // Decrypt the database URL
      // const { DatabaseEncryptionService } = await import('@/lib/services/database-encryption-service')
      const encryptedData = DatabaseEncryptionService.deserialize(tenant.dedicatedDatabaseUrl)
      const config = DatabaseEncryptionService.decryptConfig(encryptedData)
      databaseUrl = DatabaseEncryptionService.buildConnectionString(config)
    }

    const response = {
      tenantId: tenant.id,
      tenantName: tenant.name,
      deploymentModel: tenant.deploymentModel,
      subdomain: tenant.subdomain,
      databaseUrl,
      type: tenant.type
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error fetching tenant config:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}