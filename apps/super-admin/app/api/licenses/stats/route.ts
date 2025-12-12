import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { LicenseManagementService } from '@/lib/services/license-management-service'

async function GET(request: NextRequest, context: any) {
  try {
    const stats = await LicenseManagementService.getLicenseUsageStats()
    return NextResponse.json({ stats })
  } catch (error: any) {
    console.error('Error fetching license stats:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: error.message } },
      { status: 500 }
    )
  }
}

const protectedGET = withSuperAdmin(GET)

export { protectedGET as GET }
