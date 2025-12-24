import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { DatabaseEncryptionService } from '@healthai/services'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ subdomain: string }> }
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

    const { subdomain } = await params
    const subdomainLower = subdomain.toLowerCase()

    // Get tenant by subdomain
    console.log(`[SuperAdmin API] Searching for tenant with subdomain: ${subdomainLower}`)
    const tenant = await prisma.tenant.findUnique({
      where: { subdomain: subdomainLower },
      select: {
        id: true,
        name: true,
        deploymentModel: true,
        subdomain: true,
        dedicatedDatabaseUrl: true
      }
    })

    if (!tenant) {
      console.log(`[SuperAdmin API] Tenant not found for subdomain: ${subdomainLower}`)
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
    }
    console.log(`[SuperAdmin API] Found tenant: ${tenant.id}`)

    let databaseUrl: string | undefined

    if (tenant.deploymentModel === 'isolated' && tenant.dedicatedDatabaseUrl) {
      console.log(`[SuperAdmin API] Decrypting database Config for tenant ${tenant.id}`)
      try {
        // Decrypt the database URL
        // const { DatabaseEncryptionService } = await import('@/lib/services/database-encryption-service')
        const encryptedData = DatabaseEncryptionService.deserialize(tenant.dedicatedDatabaseUrl)
        console.log(`[SuperAdmin API] Deserialized data:`, JSON.stringify(encryptedData))

        const config = DatabaseEncryptionService.decryptConfig(encryptedData)
        console.log(`[SuperAdmin API] Config decrypted successfully`)

        databaseUrl = DatabaseEncryptionService.buildConnectionString(config)
      } catch (decryptError) {
        console.error(`[SuperAdmin API] Decryption failed:`, decryptError)
        // Don't crash the whole request if decryption fails, just return without DB url? 
        // No, this is critical. But we need to see the error.
        throw decryptError;
      }
    }

    const response = {
      tenantId: tenant.id,
      tenantName: tenant.name,
      deploymentModel: tenant.deploymentModel,
      subdomain: tenant.subdomain,
      databaseUrl
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('[SuperAdmin API] Error fetching tenant by subdomain DETAIL:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: (error as Error).message },
      { status: 500 }
    )
  }
}