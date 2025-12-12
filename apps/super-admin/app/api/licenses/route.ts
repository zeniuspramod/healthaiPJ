import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { LicenseManagementService } from '@/lib/services/license-management-service'

async function GET(request: NextRequest, context: any) {
  try {
    const licenses = await LicenseManagementService.listLicenseTypes()
    return NextResponse.json({ licenses })
  } catch (error: any) {
    console.error('Error fetching licenses:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: error.message } },
      { status: 500 }
    )
  }
}

async function POST(request: NextRequest, context: any) {
  try {
    const body = await request.json()
    const adminId = context.session.user.id

    const license = await LicenseManagementService.createLicenseType(body, adminId)

    return NextResponse.json({ license }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating license:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: error.message } },
      { status: 500 }
    )
  }
}

const protectedGET = withSuperAdmin(GET)
const protectedPOST = withSuperAdmin(POST)

export { protectedGET as GET, protectedPOST as POST }
